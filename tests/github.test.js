import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readRemote, writeRemote, encodeB64, decodeB64, AuthError, ConflictError, NetworkError } from '../js/github.js';
import { normalize } from '../js/state.js';

const cfg = { token: 'x', owner: 'o', repo: 'r', path: 'appli/donnees/etat.json', branch: 'main' };
const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test('aller-retour UTF-8 : « Démarches ☀️ »', () => assert.equal(decodeB64(encodeB64('« Démarches ☀️ »')), '« Démarches ☀️ »'));
test('decodeB64 tolère les retours à la ligne de GitHub', () => {
  const b = encodeB64('Démarches'); assert.equal(decodeB64(b.slice(0, 4) + '\n' + b.slice(4)), 'Démarches');
});
test('readRemote lit le fichier et son sha', async () => {
  const etat = normalize({ ponctuel: [{ id: 't1', titre: 'Santé ☀️' }] });
  let url;
  const r = await readRemote(cfg, async (u, o) => { url = u; return res(200, { sha: 'abc', content: encodeB64(JSON.stringify(etat)) }); });
  assert.equal(r.sha, 'abc');
  assert.equal(r.state.ponctuel[0].titre, 'Santé ☀️');
  assert.match(url, /repos\/o\/r\/contents\/appli\/donnees\/etat\.json\?ref=main/);
});
test('fichier absent mais dépôt visible → state null, sha null', async () => {
  assert.deepEqual(await readRemote(cfg, async u => res(u.includes('/contents/') ? 404 : 200, {})), { state: null, sha: null });
});
test('fichier et dépôt invisibles (clé sans accès) → AuthError', async () => {
  await assert.rejects(readRemote(cfg, async () => res(404, {})), AuthError);
});
test('401 → AuthError', async () => {
  await assert.rejects(readRemote(cfg, async () => res(401, {})), AuthError);
});
test('fetch qui échoue → NetworkError', async () => {
  await assert.rejects(readRemote(cfg, async () => { throw new TypeError('Failed to fetch'); }), NetworkError);
});
test('writeRemote sans sha (création) puis avec sha', async () => {
  const bodies = [];
  const f = async (u, o) => { bodies.push(JSON.parse(o.body)); return res(201, { content: { sha: 'new' } }); };
  assert.equal(await writeRemote(cfg, normalize({}), null, f), 'new');
  await writeRemote(cfg, normalize({}), 'old', f);
  assert.equal('sha' in bodies[0], false);
  assert.equal(bodies[1].sha, 'old');
  assert.equal(bodies[1].branch, 'main');
  assert.equal(bodies[1].message, 'Cap : mise à jour depuis le téléphone');
});
test('409 et 422 → ConflictError', async () => {
  await assert.rejects(writeRemote(cfg, normalize({}), 's', async () => res(409, {})), ConflictError);
  await assert.rejects(writeRemote(cfg, normalize({}), 's', async () => res(422, {})), ConflictError);
});
