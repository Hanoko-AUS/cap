import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptyState, normalize, setField, newId, POINTS, MOMENTS, THEMES } from '../js/state.js';

test('normalize(undefined) donne un état vide valide', () => {
  const s = normalize(undefined);
  assert.equal(s.version, 1);
  assert.deepEqual(s.ponctuel, []);
  assert.deepEqual(s.comptes, []);
  assert.deepEqual(s.sante, {});
});
test('normalize(null) et une chaîne donnent un état vide', () => {
  assert.deepEqual(normalize(null), emptyState());
  assert.deepEqual(normalize('n’importe quoi'), emptyState());
});
test('normalize garde les données et complète', () => {
  const s = normalize({ ponctuel: [{ id: 't1', titre: 'A' }] });
  assert.equal(s.ponctuel[0].statut, 'a_faire');
  assert.equal(s.ponctuel[0].difficulte, 'moyen');
  assert.deepEqual(s.ponctuel[0]._m, {});
});
test('normalize ignore les éléments de liste sans id', () => {
  const s = normalize({ ponctuel: [{ titre: 'sans id' }, null, { id: 't2', titre: 'B' }] });
  assert.deepEqual(s.ponctuel.map(t => t.id), ['t2']);
});
test('normalize garde les clés inconnues (ajoutées par Claude)', () => {
  const s = normalize({ pirate: 1, jalons: [{ id: 'j1', note: 'x' }] });
  assert.equal(s.pirate, 1);
  assert.equal(s.jalons[0].note, 'x');
});
test('ventes et budget peuvent être supprimés', () => {
  const s = normalize({ ventes: [{ id: 'v' }], budgetDepart: [{ id: 'b' }] });
  assert.equal(s.ventes[0].statut, 'en ligne');
  assert.equal(s.budgetDepart[0].statut, 'actif');
});
test('aucune donnée perso par défaut (dépôt public)', () => {
  const c = emptyState().carotte;
  assert.equal(c.titre, 'Mon objectif');
  assert.equal(c.date, null);
  assert.equal(c.epargneObjectif, null);
});
test('setField horodate le champ', () => {
  const t = setField({ id: 't1', _m: {} }, 'statut', 'fait', '2026-12-17T10:00:00.000Z');
  assert.equal(t.statut, 'fait');
  assert.equal(t._m.statut, '2026-12-17T10:00:00.000Z');
});
test('setField ne modifie pas l’objet d’origine', () => {
  const o = { id: 't1', statut: 'a_faire', _m: {} };
  setField(o, 'statut', 'fait', 'T');
  assert.equal(o.statut, 'a_faire');
});
test('setField sur preparation.fait', () => {
  const r = setField({ id: 'r1', preparation: { texte: 'x', joursAvant: 3, fait: false }, _m: {} }, 'preparation.fait', true, 'T');
  assert.equal(r.preparation.fait, true);
  assert.equal(r._m['preparation.fait'], 'T');
});
test('newId est unique et préfixé', () => {
  const a = newId('t'), b = newId('t');
  assert.ok(a.startsWith('t') && a !== b);
});
test('constantes', () => {
  assert.deepEqual(POINTS, { facile: 10, moyen: 20, gros: 40, minuteur: 10 });
  assert.deepEqual(MOMENTS, ['matin', 'journee', 'soir']);
  assert.deepEqual(THEMES, ['Démarches', 'Santé', 'Ventes', 'Départ', 'Apprentis-sage']);
});
test('l’exemple fictif se normalise', () => {
  const s = normalize(JSON.parse(readFileSync(new URL('../exemple/etat.json', import.meta.url), 'utf8')));
  assert.ok(s.ponctuel.length > 0 && s.quotidien.length > 0 && s.rdv.length > 0);
});
test('finances : liste des catégories et revenus par défaut', () => {
  const f = normalize({}).finances;
  assert.deepEqual(f.listeCategories, []);
  assert.equal(f.revenus, null);
  assert.deepEqual(normalize({ finances: { listeCategories: ['Alimentation'] } }).finances.listeCategories, ['Alimentation']);
});
