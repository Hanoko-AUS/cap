import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../js/state.js';
import { totalPoints } from '../js/progress.js';
import * as A from '../js/actions.js';

const N = '2026-12-17T10:00:00.000Z', T = '2026-12-17';
const ctx = { nowIso: N, today: T };

test('terminer une tâche moyenne donne 20 points', () => {
  const s = A.terminer(normalize({ ponctuel: [{ id: 't1', difficulte: 'moyen' }] }), 't1', ctx);
  assert.equal(s.ponctuel[0].statut, 'fait');
  assert.equal(s.ponctuel[0]._m.statut, N);
  assert.equal(totalPoints(s), 20);
});
test('terminer deux fois ne donne pas deux fois les points', () => {
  let s = normalize({ ponctuel: [{ id: 't1', difficulte: 'gros' }] });
  s = A.terminer(A.terminer(s, 't1', ctx), 't1', ctx);
  assert.equal(totalPoints(s), 40);
});
test('terminer la tâche liée coche le jalon', () => {
  const s = A.terminer(normalize({ ponctuel: [{ id: 't1', jalon: 'j1' }], jalons: [{ id: 'j1' }] }), 't1', ctx);
  assert.equal(s.jalons[0].fait, true);
  assert.equal(s.jalons[0]._m.fait, N);
});
test('terminer une préparation', () => {
  const s = A.terminer(normalize({ rdv: [{ id: 'r1', date: '2026-12-22', preparation: { texte: 'x', joursAvant: 3, fait: false } }] }), 'prep:r1', ctx);
  assert.equal(s.rdv[0].preparation.fait, true);
  assert.equal(totalPoints(s), 20);
});
test('reporter → reporteAu demain', () => {
  const s = A.reporter(normalize({ ponctuel: [{ id: 't1' }] }), 't1', ctx);
  assert.equal(s.ponctuel[0].reporteAu, '2026-12-18');
});
test('reporterReste reporte toutes les tâches non faites d’aujourd’hui', () => {
  const s = A.reporterReste(normalize({ ponctuel: [{ id: 'a' }, { id: 'b' }, { id: 'c', statut: 'fait' }] }), ['a', 'b', 'c', 'prep:x'], ctx);
  assert.deepEqual(s.ponctuel.map(t => t.reporteAu), ['2026-12-18', '2026-12-18', null]);
});
test('cocher puis décocher le même jour annule le point', () => {
  let s = A.cocherQuotidien(normalize({ quotidien: [{ id: 'q1' }] }), 'q1', true, ctx);
  assert.equal(s.quotidienJours[T].q1.v, true);
  assert.equal(totalPoints(s), 10);
  s = A.cocherQuotidien(s, 'q1', false, ctx);
  assert.equal(totalPoints(s), 0);
  s = A.cocherQuotidien(s, 'q1', true, ctx);
  assert.equal(totalPoints(s), 10);
});
test('minuteurFini donne 10 points', () => {
  assert.equal(totalPoints(A.minuteurFini(normalize({}), 't1', ctx)), 10);
});
test('ajouterPonctuel crée un id et horodate', () => {
  const s = A.ajouterPonctuel(normalize({}), { titre: 'Appeler', theme: 'Santé' }, ctx);
  assert.equal(s.ponctuel.length, 1);
  assert.ok(s.ponctuel[0].id);
  assert.equal(s.ponctuel[0].difficulte, 'moyen');
  assert.equal(s.ponctuel[0]._m.titre, N);
});
test('ajouterPonctuel refuse un titre vide', () => {
  assert.equal(A.ajouterPonctuel(normalize({}), { titre: '  ' }, ctx).ponctuel.length, 0);
});
test('quotidien : ajouter, renommer, déplacer, supprimer', () => {
  let s = A.ajouterQuotidien(normalize({}), { titre: 'Eau', moment: 'matin' }, ctx);
  const id = s.quotidien[0].id;
  s = A.majQuotidien(s, id, { titre: 'Boire', moment: 'soir' }, ctx);
  assert.deepEqual([s.quotidien[0].titre, s.quotidien[0].moment], ['Boire', 'soir']);
  s = A.majQuotidien(s, id, { statut: 'supprime' }, ctx);
  assert.equal(s.quotidien[0].statut, 'supprime');
});
test('ordonnerJour', () => {
  const s = A.ordonnerJour(normalize({}), ['b', 'a'], ctx);
  assert.deepEqual([s.jour.date, s.jour.ordre], [T, ['b', 'a']]);
});
test('majSante borne et horodate', () => {
  let s = A.majSante(normalize({}), 'energie', 9, ctx);
  assert.equal(s.sante[T].energie, 5);
  s = A.majSante(s, 'kcal', -50, ctx);
  assert.equal(s.sante[T].kcal, 0);
  s = A.majSante(s, 'eau', 20, ctx);
  assert.equal(s.sante[T].eau, 12);
  s = A.majSante(s, 'poids', 68.44, ctx);
  assert.equal(s.sante[T].poids, 68.4);
  s = A.majSante(s, 'repas.midi', true, ctx);
  assert.equal(s.sante[T].repas.midi, true);
  assert.equal(s.sante[T]._m['repas.midi'], N);
});
test('majSante coucher/lever arrondis au quart d’heure', () => {
  const s = A.majSante(normalize({}), 'coucher', '23:37', ctx);
  assert.equal(s.sante[T].coucher, '23:30');
});
test('noterDepense crée une dépense non reprise', () => {
  const s = A.noterDepense(normalize({}), { montant: '12,50', categorie: 'Courses', note: 'Marché', compteId: 'c2' }, ctx);
  assert.equal(s.depenses[0].montant, 12.5);
  assert.equal(s.depenses[0].reprise, false);
  assert.equal(s.depenses[0].date, T);
});
test('noterDepense refuse un montant invalide', () => {
  assert.equal(A.noterDepense(normalize({}), { montant: 'abc' }, ctx).depenses.length, 0);
});
test('majSolde d’un compte épargne alimente l’historique de l’épargne', () => {
  let s = normalize({ comptes: [{ id: 'a', type: 'epargne', solde: 100 }, { id: 'b', type: 'epargne', solde: 200 }] });
  s = A.majSolde(s, 'a', 150, ctx);
  assert.equal(s.comptes[0].solde, 150);
  assert.equal(s.comptes[0].date, T);
  assert.deepEqual(s.carotte.epargneHistorique.at(-1), { date: T, montant: 350 });
});
test('majSolde le même jour remplace le point du jour', () => {
  let s = normalize({ comptes: [{ id: 'a', type: 'epargne', solde: 100 }] });
  s = A.majSolde(A.majSolde(s, 'a', 150, ctx), 'a', 170, ctx);
  assert.equal(s.carotte.epargneHistorique.length, 1);
  assert.equal(s.carotte.epargneHistorique[0].montant, 170);
});
test('anglais : ajouter des minutes coche « Anglais » à 20 min', () => {
  let s = normalize({ quotidien: [{ id: 'q9', titre: 'Anglais 20 min' }] });
  s = A.ajouterMinutesAnglais(s, 10, ctx);
  assert.equal(s.anglais.jours[T].minutes, 10);
  assert.equal(s.quotidienJours[T]?.q9?.v ?? false, false);
  s = A.ajouterMinutesAnglais(s, 10, ctx);
  assert.equal(s.quotidienJours[T].q9.v, true);
});
test('anglais : ajouter un mot', () => {
  const s = A.ajouterMot(normalize({}), { en: 'arvo', fr: 'après-midi' }, ctx);
  assert.equal(s.anglais.mots[0].en, 'arvo');
});
test('majCarotte', () => {
  const s = A.majCarotte(normalize({}), { titre: 'Objectif Adélaïde', epargneObjectif: 9000 }, ctx);
  assert.equal(s.carotte.titre, 'Objectif Adélaïde');
  assert.equal(s.carotte._m.epargneObjectif, N);
});
