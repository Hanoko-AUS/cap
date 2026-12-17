import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../js/state.js';
import { deduceDay } from '../js/plan.js';

const ids = l => l.map(i => i.id);
const T = '2026-12-17';

test('tâche à échéance demain → urgent', () => {
  const s = normalize({ ponctuel: [{ id: 't1', titre: 'A', echeance: '2026-12-18' }] });
  assert.deepEqual(ids(deduceDay(s, T, 600).urgent), ['t1']);
});
test('tâche en retard → urgent', () => {
  const s = normalize({ ponctuel: [{ id: 't1', titre: 'A', echeance: '2026-12-10' }] });
  assert.deepEqual(ids(deduceDay(s, T, 600).urgent), ['t1']);
});
test('tâche faite ou supprimée ignorée', () => {
  const s = normalize({ ponctuel: [{ id: 't1', echeance: T, statut: 'fait' }, { id: 't2', echeance: T, statut: 'supprime' }] });
  const d = deduceDay(s, T, 600);
  assert.deepEqual([...d.urgent, ...d.aujourdhui, ...d.aVenir], []);
});
const rdv22 = { rdv: [{ id: 'r1', titre: 'Bilan', date: '2026-12-22', heure: '07:45', preparation: { texte: 'Ordonnance', joursAvant: 3, fait: false } }] };
test('préparation du rdv du 22 (3 jours avant) remonte le 19 dans aujourdhui', () => {
  const d = deduceDay(normalize(rdv22), '2026-12-19', 600);
  assert.deepEqual(ids(d.aujourdhui), ['prep:r1']);
  assert.equal(d.aujourdhui[0].titre, 'Ordonnance');
});
test('la préparation n’apparaît pas avant sa fenêtre', () => {
  const d = deduceDay(normalize(rdv22), '2026-12-18', 600);
  assert.deepEqual([...ids(d.urgent), ...ids(d.aujourdhui)], []);
});
test('la préparation devient urgente la veille du rdv', () => {
  assert.deepEqual(ids(deduceDay(normalize(rdv22), '2026-12-21', 600).urgent), ['prep:r1']);
});
test('préparation faite : plus affichée', () => {
  const s = normalize({ rdv: [{ ...rdv22.rdv[0], preparation: { texte: 'x', joursAvant: 3, fait: true } }] });
  assert.deepEqual(ids(deduceDay(s, '2026-12-21', 600).urgent), []);
});
test('rdv du 29 apparaît dans aVenir avec depuis', () => {
  const s = normalize({ rdv: [{ id: 'r2', titre: 'Abonnements', date: '2026-12-29', preparation: { texte: 'Liste', joursAvant: 2, fait: false } }] });
  const d = deduceDay(s, T, 600);
  assert.deepEqual(ids(d.aVenir), ['r2']);
  assert.equal(d.aVenir[0].depuis, '2026-12-27');
});
test('rdv du jour dans aujourdhui, hors limite, jamais « maintenant »', () => {
  const s = normalize({ rdv: [{ id: 'r1', titre: 'Médecin', date: T }] });
  const d = deduceDay(s, T, 600);
  assert.deepEqual(ids(d.aujourdhui), ['r1']);
  assert.equal(d.maintenant, null);
});
test('tâche reportée à demain invisible aujourd’hui, visible demain', () => {
  const s = normalize({ ponctuel: [{ id: 't1', priorite: 1, reporteAu: '2026-12-18' }] });
  assert.deepEqual(ids(deduceDay(s, T, 600).aujourdhui), []);
  assert.deepEqual(ids(deduceDay(s, '2026-12-18', 600).aujourdhui), ['t1']);
});
test('urgent + aujourd’hui plafonné à 5 items', () => {
  const ponctuel = Array.from({ length: 8 }, (_, i) => ({ id: 't' + i, titre: 'T' + i, priorite: 1 }));
  const d = deduceDay(normalize({ ponctuel }), T, 600);
  assert.equal(d.urgent.length + d.aujourdhui.length, 5);
});
test('priorité 2 sans date ne remplit pas la journée', () => {
  const d = deduceDay(normalize({ ponctuel: [{ id: 't1', priorite: 2 }] }), T, 600);
  assert.deepEqual(ids(d.aujourdhui), []);
});
test('tâche datée dans 5 jours : à venir', () => {
  const d = deduceDay(normalize({ ponctuel: [{ id: 't1', echeance: '2026-12-22' }] }), T, 600);
  assert.deepEqual(ids(d.aVenir), ['t1']);
});
test('ordre manuel du jour appliqué en tête', () => {
  const s = normalize({ ponctuel: [{ id: 'a', priorite: 1, titre: 'A' }, { id: 'b', priorite: 1, titre: 'B' }], jour: { date: T, ordre: ['b', 'inconnu'] } });
  const d = deduceDay(s, T, 600);
  assert.deepEqual(ids(d.aujourdhui), ['b', 'a']);
  assert.equal(d.maintenant.id, 'b');
});
test('maintenant = premier urgent', () => {
  const s = normalize({ ponctuel: [{ id: 'a', priorite: 1 }, { id: 'u', echeance: T }] });
  assert.equal(deduceDay(s, T, 600).maintenant.id, 'u');
});
test('au travail : maintenant null et auTravail rempli', () => {
  const s = normalize({ ponctuel: [{ id: 'a', priorite: 1 }], evenements: { date: T, items: [{ titre: 'Resto', debut: '11:00', fin: '15:00', travail: true }] } });
  const d = deduceDay(s, T, 12 * 60);
  assert.equal(d.maintenant, null);
  assert.deepEqual(d.auTravail, { titre: 'Resto', fin: '15:00' });
  assert.equal(deduceDay(s, T, 16 * 60).maintenant.id, 'a');
});
test('événements d’un autre jour ignorés', () => {
  const s = normalize({ evenements: { date: '2026-12-16', items: [{ titre: 'Resto', debut: '00:00', fin: '23:59', travail: true }] } });
  assert.equal(deduceDay(s, T, 600).auTravail, null);
});
test('le lendemain, la déduction change (passage de minuit)', () => {
  const s = normalize({ ponctuel: [{ id: 't1', echeance: '2026-12-20' }] });
  assert.deepEqual(ids(deduceDay(s, T, 600).urgent), []);
  assert.deepEqual(ids(deduceDay(s, '2026-12-19', 600).urgent), ['t1']);
});
