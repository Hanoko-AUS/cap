import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../js/state.js';
import { mergeStates } from '../js/merge.js';

const T1 = '2026-12-17T10:00:00.000Z', T2 = '2026-12-17T11:00:00.000Z';
const st = o => normalize(o);

test('le champ le plus récent gagne', () => {
  const a = st({ ponctuel: [{ id: 't1', statut: 'fait', _m: { statut: T2 } }] });
  const b = st({ ponctuel: [{ id: 't1', statut: 'a_faire', _m: { statut: T1 } }] });
  assert.equal(mergeStates(a, b).ponctuel[0].statut, 'fait');
  assert.equal(mergeStates(b, a).ponctuel[0].statut, 'fait');
});
test('champs différents modifiés des deux côtés : les deux gardés', () => {
  const a = st({ ponctuel: [{ id: 't1', titre: 'Nouveau', echeance: null, _m: { titre: T2 } }] });
  const b = st({ ponctuel: [{ id: 't1', titre: 'Ancien', echeance: '2026-12-20', _m: { echeance: T2 } }] });
  const m = mergeStates(a, b).ponctuel[0];
  assert.equal(m.titre, 'Nouveau');
  assert.equal(m.echeance, '2026-12-20');
  assert.deepEqual(m._m, { titre: T2, echeance: T2 });
});
test('item présent d’un seul côté : gardé', () => {
  const a = st({ ponctuel: [{ id: 't1', titre: 'A' }] });
  const b = st({ ponctuel: [{ id: 't2', titre: 'B' }] });
  assert.deepEqual(mergeStates(a, b).ponctuel.map(t => t.id).sort(), ['t1', 't2']);
});
test('supprime gagne s’il est plus récent', () => {
  const a = st({ ponctuel: [{ id: 't1', statut: 'supprime', _m: { statut: T2 } }] });
  const b = st({ ponctuel: [{ id: 't1', statut: 'a_faire', _m: { statut: T1 } }] });
  assert.equal(mergeStates(a, b).ponctuel[0].statut, 'supprime');
});
test('quotidienJours fusionne par item', () => {
  const a = st({ quotidienJours: { '2026-12-17': { q1: { v: true, m: T1 } } } });
  const b = st({ quotidienJours: { '2026-12-17': { q2: { v: true, m: T1 } } } });
  assert.deepEqual(Object.keys(mergeStates(a, b).quotidienJours['2026-12-17']).sort(), ['q1', 'q2']);
});
test('quotidienJours : la coche la plus récente gagne', () => {
  const a = st({ quotidienJours: { d: { q1: { v: false, m: T2 } } } });
  const b = st({ quotidienJours: { d: { q1: { v: true, m: T1 } } } });
  assert.equal(mergeStates(a, b).quotidienJours.d.q1.v, false);
});
test('objet unique champ par champ (carotte)', () => {
  const a = st({ carotte: { epargne: 3000, _m: { epargne: T2 } } });
  const b = st({ carotte: { titre: 'Autre', epargne: 1000, _m: { titre: T2, epargne: T1 } } });
  const c = mergeStates(a, b).carotte;
  assert.equal(c.epargne, 3000);
  assert.equal(c.titre, 'Autre');
});
test('santé par jour champ par champ', () => {
  const a = st({ sante: { d: { eau: 4, _m: { eau: T2 } } } });
  const b = st({ sante: { d: { kcal: 900, eau: 1, _m: { kcal: T1, eau: T1 } } } });
  const d = mergeStates(a, b).sante.d;
  assert.equal(d.eau, 4);
  assert.equal(d.kcal, 900);
});
test('anglais : minutes par jour et mots', () => {
  const a = st({ anglais: { jours: { d: { minutes: 20, _m: { minutes: T2 } } }, mots: [{ id: 'w1', en: 'bond' }] } });
  const b = st({ anglais: { jours: { d: { minutes: 10, _m: { minutes: T1 } } }, mots: [{ id: 'w2', en: 'arvo' }] } });
  const m = mergeStates(a, b).anglais;
  assert.equal(m.jours.d.minutes, 20);
  assert.equal(m.mots.length, 2);
});
test('égalité : le distant gagne', () => {
  const a = st({ ponctuel: [{ id: 't1', titre: 'local', _m: { titre: T1 } }] });
  const b = st({ ponctuel: [{ id: 't1', titre: 'distant', _m: { titre: T1 } }] });
  assert.equal(mergeStates(a, b).ponctuel[0].titre, 'distant');
});
test('fusion idempotente : merge(x, x) égale x', () => {
  const x = st({ ponctuel: [{ id: 't1', titre: 'A', _m: { titre: T1 } }], quotidienJours: { d: { q1: { v: true, m: T1 } } } });
  assert.deepEqual(mergeStates(x, x), x);
});

test('une clé inconnue d’un seul côté est gardée', () => {
  assert.equal(mergeStates(normalize({ extra: { a: 1 } }), normalize({})).extra.a, 1);
});
