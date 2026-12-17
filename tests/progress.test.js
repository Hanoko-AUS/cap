import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../js/state.js';
import { carrot, totalPoints, level, epargneTotale, dureeSommeil, moyenneSommeil, poidsTendance, minutesAnglaisSemaine } from '../js/progress.js';
import { startTimer, remaining } from '../js/timer.js';

test('J-78 le 17 déc.', () => assert.equal(carrot(normalize({ carotte: { date: '2027-03-05' } }), '2026-12-17').joursRestants, 78));
test('sans date : joursRestants null', () => assert.equal(carrot(normalize({}), '2026-12-17').joursRestants, null));
test('après la date : 0, pas négatif', () => assert.equal(carrot(normalize({ carotte: { date: '2027-03-05' } }), '2027-04-01').joursRestants, 0));
test('préparation 3/7 → 43 %, supprimés exclus', () => {
  const jalons = [1, 2, 3, 4, 5, 6, 7].map(i => ({ id: 'j' + i, fait: i <= 3 })).concat([{ id: 'x', fait: true, statut: 'supprime' }]);
  const p = carrot(normalize({ jalons }), '2026-12-17').preparation;
  assert.deepEqual([p.faits, p.total, p.pct], [3, 7, 43]);
});
test('sans jalon : 0 %', () => assert.equal(carrot(normalize({}), '2026-12-17').preparation.pct, 0));
test('épargne 3100/8000 → 39 %, plafonnée à 100', () => {
  assert.equal(carrot(normalize({ carotte: { epargne: 3100, epargneObjectif: 8000 } }), '2026-12-17').epargne.pct, 39);
  assert.equal(carrot(normalize({ carotte: { epargne: 9000, epargneObjectif: 8000 } }), '2026-12-17').epargne.pct, 100);
});
test('épargne inconnue : montant null, 0 %', () => {
  const e = carrot(normalize({}), '2026-12-17').epargne;
  assert.equal(e.montant, null); assert.equal(e.pct, 0);
});
test('l’épargne vient des comptes épargne quand un solde est connu', () => {
  const s = normalize({ carotte: { epargne: 1 }, comptes: [{ id: 'a', type: 'epargne', solde: 1000 }, { id: 'b', type: 'epargne', solde: 500 }, { id: 'c', type: 'courant', solde: 300 }] });
  assert.equal(epargneTotale(s), 1500);
  assert.equal(carrot(s, '2026-12-17').epargne.montant, 1500);
});
test('epargneTotale null si aucun solde épargne connu', () => assert.equal(epargneTotale(normalize({ comptes: [{ id: 'a', type: 'epargne', solde: null }] })), null));
test('gainSemaine compte les jalons faits depuis 7 jours', () => {
  const s = normalize({ jalons: [
    { id: 'a', fait: true, _m: { fait: '2026-12-15T10:00:00.000Z' } },
    { id: 'b', fait: true, _m: { fait: '2026-12-01T10:00:00.000Z' } },
    { id: 'c', fait: false, _m: { fait: '2026-12-16T10:00:00.000Z' } }] });
  assert.equal(carrot(s, '2026-12-17').preparation.gainSemaine, 1);
});
test('gainMois depuis le dernier montant avant le 1er du mois', () => {
  const s = normalize({ carotte: { epargne: 3000, epargneHistorique: [{ date: '2026-11-20', montant: 2500 }, { date: '2026-11-28', montant: 2600 }, { date: '2026-12-05', montant: 2900 }] } });
  assert.equal(carrot(s, '2026-12-17').epargne.gainMois, 400);
});
test('gainMois null sans historique', () => assert.equal(carrot(normalize({ carotte: { epargne: 10 } }), '2026-12-17').epargne.gainMois, null));
test('points annulés non comptés', () => {
  assert.equal(totalPoints(normalize({ points: [{ id: 'a', pts: 20 }, { id: 'b', pts: 10, annule: true }] })), 20);
});
test('niveaux', () => {
  assert.deepEqual(level(0), { niveau: 1, dansNiveau: 0, pourSuivant: 100 });
  assert.deepEqual(level(100), { niveau: 2, dansNiveau: 0, pourSuivant: 200 });
  assert.deepEqual(level(350), { niveau: 3, dansNiveau: 50, pourSuivant: 300 });
});
test('dureeSommeil 23:30 → 06:00 = 6,5 h', () => assert.equal(dureeSommeil('23:30', '06:00'), 6.5));
test('dureeSommeil 01:00 → 08:15 = 7,25 h', () => assert.equal(dureeSommeil('01:00', '08:15'), 7.25));
test('dureeSommeil sans heure : null', () => assert.equal(dureeSommeil(null, '06:00'), null));
test('moyenneSommeil ignore les nuits non renseignées', () => {
  const s = normalize({ sante: { '2026-12-16': { coucher: '23:00', lever: '06:00' }, '2026-12-17': { coucher: '22:00', lever: '06:00' }, '2026-12-15': { eau: 3 }, '2026-12-01': { coucher: '20:00', lever: '08:00' } } });
  assert.equal(moyenneSommeil(s, '2026-12-17'), 7.5);
});
test('moyenneSommeil null sans nuit', () => assert.equal(moyenneSommeil(normalize({}), '2026-12-17'), null));
test('poidsTendance : variation sur 30 jours', () => {
  const s = normalize({ sante: { '2026-11-10': { poids: 70 }, '2026-11-20': { poids: 69 }, '2026-12-10': { poids: 68.4 }, '2026-12-14': { poids: 68 } } });
  const p = poidsTendance(s, '2026-12-17');
  assert.equal(p.dernier, 68);
  assert.equal(p.date, '2026-12-14');
  assert.equal(p.variation30j, -1);
  assert.equal(p.points.length, 3);
});
test('poidsTendance sans pesée', () => assert.equal(poidsTendance(normalize({}), '2026-12-17').dernier, null));
test('minutes d’anglais de la semaine (lundi → dimanche)', () => {
  const s = normalize({ anglais: { jours: { '2026-12-14': { minutes: 20 }, '2026-12-17': { minutes: 10 }, '2026-12-13': { minutes: 30 } } } });
  const w = minutesAnglaisSemaine(s, '2026-12-17');
  assert.deepEqual(w.jours, [20, 0, 0, 10, 0, 0, 0]);
  assert.equal(w.total, 30);
});
test('remaining après 4 min → 360 s, après 11 min → 0', () => {
  const t = startTimer(0, 10);
  assert.equal(remaining(t, 4 * 60000), 360);
  assert.equal(remaining(t, 11 * 60000), 0);
});
