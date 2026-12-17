// Actions de l'utilisateur : fonctions pures (state, …, {nowIso, today}) -> nouvel état.
import { setField, newId, POINTS, normalize } from './state.js';
import { addDays } from './dates.js';
import { epargneTotale } from './progress.js';

const clone = s => structuredClone(s);
const majListe = (l, id, fn) => l.map(x => (x.id === id ? fn(x) : x));
const setMany = (o, champs, n) => Object.entries(champs).reduce((acc, [k, v]) => setField(acc, k, v, n), o);

function donnerPoints(s, id, pts, { nowIso, today }) {
  const p = s.points.find(x => x.id === id);
  if (!p) s.points.push({ id, date: today, pts, annule: false, _m: { pts: nowIso } });
  else if (p.annule) s.points = majListe(s.points, id, x => setField(x, 'annule', false, nowIso));
  return s;
}
function retirerPoints(s, id, { nowIso }) {
  if (s.points.some(x => x.id === id && !x.annule)) s.points = majListe(s.points, id, x => setField(x, 'annule', true, nowIso));
  return s;
}

export function terminer(state, itemId, c) {
  let s = clone(state);
  if (itemId.startsWith('prep:')) {
    const id = itemId.slice(5);
    const r = s.rdv.find(x => x.id === id);
    if (!r?.preparation || r.preparation.fait) return s;
    s.rdv = majListe(s.rdv, id, x => setField(x, 'preparation.fait', true, c.nowIso));
    return donnerPoints(s, 'prep:' + id, POINTS.moyen, c);
  }
  const t = s.ponctuel.find(x => x.id === itemId);
  if (!t || t.statut === 'fait') return s;
  s.ponctuel = majListe(s.ponctuel, itemId, x => setField(x, 'statut', 'fait', c.nowIso));
  if (t.jalon) s.jalons = majListe(s.jalons, t.jalon, x => setField(x, 'fait', true, c.nowIso));
  return donnerPoints(s, 'tache:' + itemId, POINTS[t.difficulte] ?? POINTS.moyen, c);
}

export function reporter(state, itemId, c) {
  const s = clone(state);
  s.ponctuel = majListe(s.ponctuel, itemId, x => setField(x, 'reporteAu', addDays(c.today, 1), c.nowIso));
  return s;
}

export function reporterReste(state, ids, c) {
  return ids.reduce((s, id) => (s.ponctuel.some(t => t.id === id && t.statut === 'a_faire') ? reporter(s, id, c) : s), clone(state));
}

export function cocherQuotidien(state, qId, v, c) {
  let s = clone(state);
  s.quotidienJours[c.today] = { ...(s.quotidienJours[c.today] || {}), [qId]: { v, m: c.nowIso } };
  const pid = `quot:${qId}:${c.today}`;
  const q = s.quotidien.find(x => x.id === qId);
  return v ? donnerPoints(s, pid, POINTS[q?.difficulte] ?? POINTS.facile, c) : retirerPoints(s, pid, c);
}

export function minuteurFini(state, itemId, c) {
  return donnerPoints(clone(state), `min:${itemId}:${c.nowIso}`, POINTS.minuteur, c);
}

export function ajouterPonctuel(state, { titre, theme = 'Démarches', echeance = null, premierPas = '', difficulte = 'moyen', priorite = 2 }, c) {
  const s = clone(state);
  if (!titre || !titre.trim()) return s;
  const t = normalize({ ponctuel: [{ id: newId('t') }] }).ponctuel[0];
  s.ponctuel.push(setMany(t, { titre: titre.trim(), theme, echeance: echeance || null, premierPas, difficulte, priorite }, c.nowIso));
  return s;
}

export function majPonctuel(state, id, champs, c) {
  const s = clone(state);
  s.ponctuel = majListe(s.ponctuel, id, x => setMany(x, champs, c.nowIso));
  return s;
}

export function ajouterQuotidien(state, { titre, moment = 'journee' }, c) {
  const s = clone(state);
  if (!titre || !titre.trim()) return s;
  const q = normalize({ quotidien: [{ id: newId('q') }] }).quotidien[0];
  s.quotidien.push(setMany(q, { titre: titre.trim(), moment }, c.nowIso));
  return s;
}

export function majQuotidien(state, id, champs, c) {
  const s = clone(state);
  s.quotidien = majListe(s.quotidien, id, x => setMany(x, champs, c.nowIso));
  return s;
}

export function ordonnerJour(state, ids, c) {
  const s = clone(state);
  s.jour = setMany(s.jour, { date: c.today, ordre: [...ids] }, c.nowIso);
  return s;
}

export function majCarotte(state, champs, c) {
  const s = clone(state);
  s.carotte = setMany(s.carotte, champs, c.nowIso);
  return s;
}

export function majLiens(state, champs, c) {
  const s = clone(state);
  s.liens = setMany(s.liens, champs, c.nowIso);
  return s;
}

const borne = (v, a, b) => Math.min(b, Math.max(a, v));
const quart = hhmm => { const [h, m] = hhmm.split(':').map(Number); const t = Math.round((h * 60 + m) / 15) * 15 % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

export function majSante(state, champ, valeur, c) {
  const s = clone(state);
  let v = valeur;
  if (champ === 'energie') v = borne(Math.round(v), 1, 5);
  else if (champ === 'kcal') v = Math.max(0, Math.round(v));
  else if (champ === 'eau') v = borne(Math.round(v), 0, 12);
  else if (champ === 'poids') v = v == null ? null : Math.round(v * 10) / 10;
  else if (champ === 'coucher' || champ === 'lever') v = v ? quart(v) : null;
  const jour = s.sante[c.today] || { _m: {} };
  s.sante[c.today] = setField(jour, champ, v, c.nowIso);
  return s;
}

export function noterDepense(state, { montant, categorie = 'Autres', note = '', compteId = null }, c) {
  const s = clone(state);
  const m = typeof montant === 'number' ? montant : parseFloat(String(montant).replace(',', '.').replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(m) || m <= 0) return s;
  const d = normalize({ depenses: [{ id: newId('d') }] }).depenses[0];
  s.depenses.push(setMany(d, { date: c.today, montant: Math.round(m * 100) / 100, categorie, note, compteId }, c.nowIso));
  return s;
}

export function majSolde(state, compteId, solde, c) {
  const s = clone(state);
  s.comptes = majListe(s.comptes, compteId, x => setMany(x, { solde, date: c.today }, c.nowIso));
  const compte = s.comptes.find(x => x.id === compteId);
  if (compte?.type === 'epargne') {
    const total = epargneTotale(s);
    const h = s.carotte.epargneHistorique.filter(p => p.date !== c.today);
    s.carotte = setField(s.carotte, 'epargneHistorique', [...h, { date: c.today, montant: total }], c.nowIso);
  }
  return s;
}

export function ajouterMinutesAnglais(state, minutes, c) {
  let s = clone(state);
  const j = s.anglais.jours[c.today] || { minutes: 0, _m: {} };
  const total = Math.max(0, (j.minutes || 0) + minutes);
  s.anglais.jours[c.today] = setField(j, 'minutes', total, c.nowIso);
  const q = s.quotidien.find(x => x.statut !== 'supprime' && /anglais/i.test(x.titre));
  if (q && total >= 20 && !s.quotidienJours[c.today]?.[q.id]?.v) s = cocherQuotidien(s, q.id, true, c);
  return s;
}

export function ajouterMot(state, { en, fr }, c) {
  const s = clone(state);
  if (!en || !en.trim()) return s;
  const w = normalize({ anglais: { mots: [{ id: newId('w') }] } }).anglais.mots[0];
  s.anglais.mots.push(setMany(w, { en: en.trim(), fr: (fr || '').trim() }, c.nowIso));
  return s;
}

export function majAnglais(state, champs, c) {
  const s = clone(state);
  const { jours, mots, ...rest } = s.anglais;
  s.anglais = { ...setMany(rest, champs, c.nowIso), jours, mots };
  return s;
}
