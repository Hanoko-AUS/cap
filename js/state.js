// Schéma de etat.json (v1), état vide, normalisation, horodatage des champs.
export const POINTS = { facile: 10, moyen: 20, gros: 40, minuteur: 10 };
export const MOMENTS = ['matin', 'journee', 'soir'];
export const THEMES = ['Démarches', 'Santé', 'Ventes', 'Départ', 'Apprentis-sage'];
export const EPOCH = '1970-01-01T00:00:00.000Z';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// Valeurs par défaut des éléments de chaque liste.
const ITEM_DEFAULTS = {
  ponctuel: { titre: '', premierPas: '', theme: 'Démarches', difficulte: 'moyen', priorite: 2, echeance: null, reporteAu: null, statut: 'a_faire', jalon: null, lien: null },
  rdv: { titre: '', date: null, heure: null, preparation: null, statut: 'actif' },
  jalons: { titre: '', fait: false, statut: 'actif' },
  quotidien: { titre: '', moment: 'journee', difficulte: 'facile', statut: 'actif' },
  points: { date: null, pts: 0, annule: false },
  comptes: { nom: '', banque: '', type: 'courant', solde: null, date: null, lien: null, statut: 'actif' },
  depenses: { date: null, montant: 0, categorie: 'Autres', note: '', compteId: null, reprise: false, statut: 'actif' },
  ventes: { objet: '', ou: '', prix: '', statut: 'en ligne', encaisse: 0 },
  budgetDepart: { poste: '', prevu: 0, reel: null, statut: 'actif' },
  mots: { en: '', fr: '', statut: 'actif' },
};
export const LISTS = Object.keys(ITEM_DEFAULTS).filter(k => k !== 'mots');

export function emptyState() {
  return {
    version: 1,
    carotte: { titre: 'Mon objectif', date: null, epargne: null, epargneObjectif: null, epargneHistorique: [], _m: {} },
    liens: { agenda: 'https://calendar.notion.so', mate: null, _m: {} },
    ponctuel: [], rdv: [], jalons: [], quotidien: [], points: [],
    quotidienJours: {},
    jour: { date: null, ordre: [], _m: {} },
    evenements: { date: null, items: [], _m: {} },
    sante: {},
    reglagesSante: { objectifKcal: null, objectifSommeil: 8, objectifSport: 3, _m: {} },
    anglais: { jours: {}, prochainCours: null, lecture: null, mots: [], _m: {} },
    comptes: [],
    finances: { mois: null, revenus: null, reste: null, categories: [], listeCategories: [], _m: {} },
    depenses: [], ventes: [], budgetDepart: [],
  };
}

function normItem(kind, raw) {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null;
  const out = { ...structuredClone(raw), id: raw.id }; // les champs inconnus sont gardés
  for (const [k, def] of Object.entries(ITEM_DEFAULTS[kind])) out[k] = k in raw ? raw[k] : def;
  out._m = isObj(raw._m) ? { ...raw._m } : {};
  return out;
}

function normObj(def, raw) {
  const out = isObj(raw) ? { ...structuredClone(raw), ...def } : { ...def };
  if (isObj(raw)) for (const k of Object.keys(def)) if (k in raw) out[k] = raw[k];
  out._m = isObj(raw) && isObj(raw._m) ? { ...raw._m } : {};
  return out;
}

export function normalize(raw) {
  const s = emptyState();
  if (!isObj(raw)) return s;
  // Les clés inconnues (ajoutées par Claude ou une version future) sont gardées telles quelles.
  for (const [k, v] of Object.entries(raw)) if (!(k in s)) s[k] = structuredClone(v);
  for (const k of ['carotte', 'liens', 'jour', 'evenements', 'reglagesSante', 'finances']) s[k] = normObj(s[k], raw[k]);
  if (!Array.isArray(s.carotte.epargneHistorique)) s.carotte.epargneHistorique = [];
  if (!Array.isArray(s.jour.ordre)) s.jour.ordre = [];
  if (!Array.isArray(s.evenements.items)) s.evenements.items = [];
  if (!Array.isArray(s.finances.categories)) s.finances.categories = [];
  if (!Array.isArray(s.finances.listeCategories)) s.finances.listeCategories = [];
  for (const k of LISTS) s[k] = Array.isArray(raw[k]) ? raw[k].map(x => normItem(k, x)).filter(Boolean) : [];
  if (isObj(raw.quotidienJours)) s.quotidienJours = structuredClone(raw.quotidienJours);
  if (isObj(raw.sante)) for (const [d, v] of Object.entries(raw.sante)) if (isObj(v)) s.sante[d] = { ...structuredClone(v), _m: isObj(v._m) ? { ...v._m } : {} };
  const a = isObj(raw.anglais) ? raw.anglais : {};
  s.anglais = normObj({ jours: {}, prochainCours: null, lecture: null, mots: [] }, a);
  s.anglais.jours = isObj(a.jours) ? structuredClone(a.jours) : {};
  s.anglais.mots = Array.isArray(a.mots) ? a.mots.map(x => normItem('mots', x)).filter(Boolean) : [];
  return s;
}

// Copie de obj avec obj[field] = value et _m[field] = nowIso ; field peut être « a.b ».
export function setField(obj, field, value, nowIso) {
  const out = structuredClone(obj);
  const parts = field.split('.');
  let cur = out;
  for (const p of parts.slice(0, -1)) { if (!isObj(cur[p])) cur[p] = {}; cur = cur[p]; }
  cur[parts.at(-1)] = value;
  out._m = { ...(out._m || {}), [field]: nowIso };
  return out;
}

let seq = 0;
export function newId(prefix) {
  seq += 1;
  return `${prefix}${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
