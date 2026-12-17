import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';
import { createSyncer } from '../js/sync.js';
import { encodeB64 } from '../js/github.js';
import { normalize, setField } from '../js/state.js';

function memStorage() { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

function fakeGitHub(initial) {
  const gh = { state: initial, sha: initial ? 's0' : null, puts: 0, n: 0, fail: null };
  gh.fetch = async (url, o = {}) => {
    if (gh.fail) { const f = gh.fail; if (f === 'net') throw new TypeError('offline'); return res(f, {}); }
    if ((!o.method || o.method === 'GET') && !url.includes('/contents/')) return res(200, {}); // le dépôt existe
    if (!o.method || o.method === 'GET') return gh.state ? res(200, { sha: gh.sha, content: encodeB64(JSON.stringify(gh.state)) }) : res(404, {});
    const body = JSON.parse(o.body);
    if ((body.sha || null) !== gh.sha) return res(409, {});
    gh.puts += 1; gh.n += 1; gh.sha = 's' + gh.n;
    gh.state = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.content), c => c.charCodeAt(0))));
    return res(200, { content: { sha: gh.sha } });
  };
  return gh;
}

function setup(gh, now = 0) {
  const store = createStore(memStorage());
  store.saveConfig({ token: 't', owner: 'o', repo: 'r', path: 'p.json', branch: 'main' });
  const clock = { now, timers: [] };
  const syncer = createSyncer({ store, fetchFn: gh.fetch, nowFn: () => clock.now, setTimeoutFn: (fn, ms) => clock.timers.push({ fn, at: clock.now + ms }) });
  return { store, syncer, clock };
}

test('404 → première synchro crée le fichier', async () => {
  const gh = fakeGitHub(null);
  const { store, syncer } = setup(gh);
  store.saveState(normalize({ ponctuel: [{ id: 't1', titre: 'Démarches ☀️' }] }));
  await syncer.syncNow();
  assert.equal(gh.puts, 1);
  assert.equal(gh.state.ponctuel[0].titre, 'Démarches ☀️');
  assert.equal(store.load().meta.statut, 'ok');
});
test('fusion : le distant et le local se rejoignent', async () => {
  const gh = fakeGitHub(normalize({ ponctuel: [{ id: 'r', titre: 'distant' }] }));
  const { store, syncer } = setup(gh);
  store.saveState(normalize({ ponctuel: [{ id: 'l', titre: 'local' }] }));
  await syncer.syncNow();
  assert.deepEqual(store.load().state.ponctuel.map(t => t.id).sort(), ['l', 'r']);
  assert.deepEqual(gh.state.ponctuel.map(t => t.id).sort(), ['l', 'r']);
});
test('rien de changé → aucun PUT', async () => {
  const etat = normalize({ ponctuel: [{ id: 't1' }] });
  const gh = fakeGitHub(etat);
  const { store, syncer } = setup(gh);
  store.saveState(etat);
  await syncer.syncNow();
  assert.equal(gh.puts, 0);
});
test('401 → statut cle, données locales intactes, pas de réessai', async () => {
  const gh = fakeGitHub(null); gh.fail = 401;
  const { store, syncer, clock } = setup(gh);
  store.saveState(normalize({ ponctuel: [{ id: 't1' }] }));
  await syncer.syncNow();
  assert.equal(store.load().meta.statut, 'cle');
  assert.equal(store.load().state.ponctuel.length, 1);
  assert.equal(clock.timers.length, 0);
});
test('hors ligne → dirty reste vrai, statut hors_ligne', async () => {
  const gh = fakeGitHub(null); gh.fail = 'net';
  const { store, syncer } = setup(gh);
  store.saveState(normalize({ ponctuel: [{ id: 't1' }] }));
  await syncer.syncNow();
  assert.equal(store.load().meta.statut, 'hors_ligne');
  assert.equal(store.load().meta.dirty, true);
});
test('409 → relit, refusionne, réécrit une fois', async () => {
  const gh = fakeGitHub(normalize({ ponctuel: [{ id: 'a' }] }));
  const { store, syncer } = setup(gh);
  store.saveState(normalize({ ponctuel: [{ id: 'b' }] }));
  const orig = gh.fetch; let first = true;
  gh.fetch = async (u, o = {}) => {
    if (o.method === 'PUT' && first) { first = false; gh.state = normalize({ ponctuel: [{ id: 'a' }, { id: 'c' }] }); gh.sha = 'moved'; }
    return orig(u, o);
  };
  const s2 = createSyncer({ store, fetchFn: (u, o) => gh.fetch(u, o), nowFn: () => 0, setTimeoutFn: () => {} });
  await s2.syncNow();
  assert.deepEqual(gh.state.ponctuel.map(t => t.id).sort(), ['a', 'b', 'c']);
  assert.equal(store.load().meta.statut, 'ok');
});
test('deux changements en 2 minutes → un seul PUT, différé à 5 min', async () => {
  const gh = fakeGitHub(null);
  const { store, syncer, clock } = setup(gh);
  store.saveState(normalize({ ponctuel: [{ id: 't1' }] }));
  await syncer.syncNow();
  assert.equal(gh.puts, 1);
  clock.now = 60000;
  let s = store.load().state; s.ponctuel[0] = setField(s.ponctuel[0], 'titre', 'A', 'T1'); store.saveState(s);
  await syncer.syncNow();
  clock.now = 120000;
  s = store.load().state; s.ponctuel[0] = setField(s.ponctuel[0], 'titre', 'B', 'T2'); store.saveState(s);
  await syncer.syncNow();
  assert.equal(gh.puts, 1);
  assert.equal(store.load().meta.statut, 'attente');
  assert.ok(clock.timers.length >= 1 && clock.timers.every(t => t.at === 300000));
  clock.now = 300000;
  await clock.timers.at(-1).fn();
  assert.equal(gh.puts, 2);
  assert.equal(gh.state.ponctuel[0].titre, 'B');
});
test('sans clé : rien n’est envoyé, statut sans_cle', async () => {
  const gh = fakeGitHub(null);
  const store = createStore(memStorage());
  store.saveState(normalize({}));
  const s = createSyncer({ store, fetchFn: gh.fetch, nowFn: () => 0, setTimeoutFn: () => {} });
  await s.syncNow();
  assert.equal(gh.puts, 0);
  assert.equal(store.load().meta.statut, 'sans_cle');
});

test('une modification faite pendant la synchro n’est pas perdue', async () => {
  const gh = fakeGitHub(normalize({ quotidien: [{ id: 'q1' }, { id: 'q2' }] }));
  const store = createStore(memStorage());
  store.saveConfig({ token: 't', owner: 'o', repo: 'r', path: 'p.json', branch: 'main' });
  store.saveState(normalize({ quotidien: [{ id: 'q1' }, { id: 'q2' }], quotidienJours: { d: { q1: { v: true, m: 'T1' } } } }));
  let lacher; const attente = new Promise(r => { lacher = r; });
  const lent = async (u, o = {}) => { if (!o.method || o.method === 'GET') await attente; return gh.fetch(u, o); };
  const s = createSyncer({ store, fetchFn: lent, nowFn: () => 0, setTimeoutFn: () => {} });
  const p = s.syncNow();
  const st = store.load().state; st.quotidienJours.d.q2 = { v: true, m: 'T2' }; store.saveState(st);
  s.schedule();
  lacher(); await p; await s.syncNow();
  assert.equal(store.load().state.quotidienJours.d.q2?.v, true);
  assert.equal(gh.state.quotidienJours.d.q2?.v, true);
});
test('force ignore l’attente de 5 minutes (fermeture de l’appli)', async () => {
  const gh = fakeGitHub(null);
  const { store, syncer, clock } = setup(gh);
  store.saveState(normalize({ ponctuel: [{ id: 't1' }] }));
  await syncer.syncNow();
  clock.now = 60000;
  let s = store.load().state; s.ponctuel[0] = setField(s.ponctuel[0], 'titre', 'A', 'T1'); store.saveState(s);
  await syncer.syncNow({ force: true });
  assert.equal(gh.puts, 2);
});
test('dépôt introuvable (404 sur le dépôt) → statut cle, rien n’est créé', async () => {
  const store = createStore(memStorage());
  store.saveConfig({ token: 't', owner: 'o', repo: 'r', path: 'p.json', branch: 'main' });
  store.saveState(normalize({}));
  let puts = 0;
  const f = async (u, o = {}) => { if (o.method === 'PUT') puts++; return res(404, {}); }; // fichier ET dépôt introuvables
  await createSyncer({ store, fetchFn: f, nowFn: () => 0, setTimeoutFn: () => {} }).syncNow();
  assert.equal(puts, 0);
  assert.equal(store.load().meta.statut, 'cle');
});
test('réseau trop lent → hors ligne après le délai', async () => {
  const store = createStore(memStorage());
  store.saveConfig({ token: 't', owner: 'o', repo: 'r', path: 'p.json', branch: 'main' });
  store.saveState(normalize({}));
  const f = (u, o = {}) => new Promise((_, rej) => o.signal?.addEventListener('abort', () => rej(new DOMException('abort', 'AbortError'))));
  await createSyncer({ store, fetchFn: f, nowFn: () => 0, setTimeoutFn: () => {}, delai: 20 }).syncNow();
  assert.equal(store.load().meta.statut, 'hors_ligne');
});
