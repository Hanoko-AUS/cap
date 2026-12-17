// Câblage : état, écrans, actions, synchro, minuteur.
import { createStore } from './store.js';
import { createSyncer } from './sync.js';
import { todayKey, minutesOfDay } from './dates.js';
import { normalize } from './state.js';
import * as A from './actions.js';
import { startTimer, remaining } from './timer.js';
import { nav } from './ui/commun.js';
import * as Auj from './ui/aujourdhui.js';
import * as Afaire from './ui/afaire.js';
import * as Sante from './ui/sante.js';
import * as Fin from './ui/finances.js';
import * as Ang from './ui/anglais.js';
import * as Menu from './ui/menu.js';

const store = createStore();
let { state } = store.load();
const prefs = { ecran: 'auj', tri: store.getPref('tri', 'date'), sections: store.getPref('sections', { dep: true }), ...store.getPref('ui', {}) };
let timer = store.getPref('timer', null);
const app = document.getElementById('app');

const syncer = createSyncer({ store, onChange: s => { state = s; render(); } });
const c = () => ({ nowIso: new Date().toISOString(), today: todayKey() });

function ctx() {
  const { config, meta } = store.load();
  return { state, today: todayKey(), nowMin: minutesOfDay(), nowMs: Date.now(), prefs, timer, config, meta };
}

const ECRANS = { auj: Auj.render, afaire: Afaire.render, sante: Sante.render, fin: Fin.render, anglais: Ang.render, menu: Menu.render, reglages: Menu.renderReglages };

function render() {
  const x = ctx();
  app.innerHTML = ECRANS[prefs.ecran](x) + nav(['auj', 'afaire', 'sante', 'fin'].includes(prefs.ecran) ? prefs.ecran : '');
}

function toast(msg) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
}

// Applique une action pure, enregistre, redessine, programme la synchro.
function faire(fn, ...args) {
  state = fn(state, ...args, c());
  store.saveState(state);
  render();
  syncer.schedule();
}

function setTimer(t) { timer = t; store.setPref('timer', t); }

let tic = null;
function boucleMinuteur() {
  clearInterval(tic);
  if (!timer) return;
  tic = setInterval(() => {
    const r = remaining(timer, Date.now());
    const h = document.getElementById('horloge');
    if (h) h.textContent = `${String(Math.floor(r / 60)).padStart(2, '0')}:${String(r % 60).padStart(2, '0')}`;
    if (r === 0) { clearInterval(tic); navigator.vibrate?.(200); if (prefs.ecran === 'auj') render(); }
  }, 1000);
}

const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };

const ACTIONS = {
  aller: d => { prefs.ecran = d.ecran; render(); window.scrollTo(0, 0); },
  ajouter: () => { prefs.ecran = 'afaire'; prefs.ajoutOuvert = true; render(); window.scrollTo(0, 0); app.querySelector('input[name=titre]')?.focus(); },
  fermerAjout: () => { prefs.ajoutOuvert = false; render(); },
  ajoutType: d => { prefs.ajoutType = d.v; render(); },
  tri: d => { prefs.tri = d.v; store.setPref('tri', d.v); render(); },
  terminer: d => {
    if (timer?.itemId === d.id) setTimer(null);
    faire(A.terminer, d.id); toast('Bien joué.');
  },
  reporter: d => { faire(A.reporter, d.id); toast('Reporté à demain, sans souci.'); },
  reporterReste: () => {
    const ids = state.ponctuel.filter(t => t.statut === 'a_faire').map(t => t.id);
    faire(A.reporterReste, ids.filter(id => app.querySelector(`[data-a="terminer"][data-id="${CSS.escape(id)}"]`)));
  },
  supprimerTache: d => { if (confirm('Supprimer cette tâche ?')) faire(A.majPonctuel, d.id, { statut: 'supprime' }); },
  cocher: d => faire(A.cocherQuotidien, d.id, !state.quotidienJours[todayKey()]?.[d.id]?.v),
  editQuotidien: () => {
    if (prefs.editQuotidien) for (const f of app.querySelectorAll('form[data-form="majQuotidien"]')) {
      const q = state.quotidien.find(x => x.id === f.dataset.id); const titre = f.titre.value.trim(), moment = f.moment.value;
      if (q && titre && (titre !== q.titre || moment !== q.moment)) state = A.majQuotidien(state, q.id, { titre, moment }, c());
    }
    prefs.editQuotidien = !prefs.editQuotidien; store.saveState(state); render(); syncer.schedule();
  },
  supprimerQuotidien: d => faire(A.majQuotidien, d.id, { statut: 'supprime' }),
  minuteur: d => { setTimer({ ...startTimer(Date.now(), 10), itemId: d.id }); render(); boucleMinuteur(); },
  stopMinuteur: () => { setTimer(null); render(); },
  finMinuteur: d => { setTimer(null); faire(A.minuteurFini, d.id); toast('+10 pts. C’est gagné.'); },
  sante: d => faire(A.majSante, d.champ, Number(d.v)),
  heure: d => {
    const j = state.sante[todayKey()] || {}; const base = j[d.champ] || d.def;
    const [h, m] = base.split(':').map(Number); const t = ((h * 60 + m + Number(d.v)) % 1440 + 1440) % 1440;
    faire(A.majSante, d.champ, `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  },
  sport: d => { state = A.majSante(state, 'sport', !state.sante[d.d]?.sport, { ...c(), today: d.d }); store.saveState(state); render(); syncer.schedule(); },
  eau: () => faire(A.majSante, 'eau', (state.sante[todayKey()]?.eau || 0) + 1),
  repas: d => faire(A.majSante, `repas.${d.k}`, !state.sante[todayKey()]?.repas?.[d.k]),
  kcal: d => faire(A.majSante, 'kcal', (state.sante[todayKey()]?.kcal || 0) + Number(d.v)),
  kcalZero: () => faire(A.majSante, 'kcal', 0),
  section: d => { prefs.sections = { ...prefs.sections, [d.id]: !prefs.sections[d.id] }; store.setPref('sections', prefs.sections); render(); },
  cat: d => { prefs.cat = prefs.cat === d.v ? null : d.v; render(); },
  formSoldes: () => { prefs.formSoldes = true; render(); },
  formDepense: () => { prefs.formDepense = true; render(); app.querySelector('input[name=montant]')?.focus(); },
  anglaisMin: d => faire(A.ajouterMinutesAnglais, Number(d.v)),
  formCours: () => { prefs.formCours = true; render(); },
  supprimerMot: d => { const s = structuredClone(state); const i = s.anglais.mots.findIndex(m => m.id === d.id); if (i >= 0) { s.anglais.mots[i] = { ...s.anglais.mots[i], statut: 'supprime', _m: { ...s.anglais.mots[i]._m, statut: c().nowIso } }; state = s; store.saveState(state); render(); syncer.schedule(); } },
  synchro: async () => { await syncer.syncNow(); render(); toast('Synchronisation faite.'); },
  exemple: async () => { const r = await fetch('exemple/etat.json'); state = normalize(await r.json()); store.saveState(state, { dirty: false }); render(); },
};

const FORMS = {
  ajouterPonctuel: f => { faire(A.ajouterPonctuel, { titre: f.titre.value, premierPas: f.premierPas.value.trim(), theme: f.theme.value, echeance: f.echeance.value || null, difficulte: f.difficulte.value, priorite: Number(f.priorite.value) }); toast('Ajouté.'); },
  ajouterQuotidien: f => faire(A.ajouterQuotidien, { titre: f.titre.value, moment: f.moment.value }),
  majQuotidien: () => {},
  kcal: f => { const n = num(f.v.value); if (n) faire(A.majSante, 'kcal', (state.sante[todayKey()]?.kcal || 0) + n); },
  poids: f => { const n = num(f.v.value); if (n && n > 20 && n < 400) faire(A.majSante, 'poids', n); },
  depense: f => { prefs.formDepense = false; faire(A.noterDepense, { montant: f.montant.value, note: f.note.value.trim(), categorie: f.categorie.value, compteId: f.compteId.value || null }); toast('Dépense notée.'); },
  soldes: f => {
    for (const x of state.comptes) { const v = f.elements[x.id]?.value; const n = v === '' || v == null ? null : num(v); if (n != null && n !== x.solde) state = A.majSolde(state, x.id, n, c()); }
    prefs.formSoldes = false; store.saveState(state); render(); syncer.schedule(); toast('Soldes enregistrés.');
  },
  cours: f => { prefs.formCours = false; faire(A.majAnglais, { prochainCours: f.prochainCours.value || null, lecture: f.lecture.value.trim() || null }); },
  mot: f => faire(A.ajouterMot, { en: f.en.value, fr: f.fr.value }),
  config: async f => { store.saveConfig({ owner: f.owner.value.trim(), repo: f.repo.value.trim(), path: f.path.value.trim(), branch: f.branch.value.trim() || 'main', token: f.token.value.trim() }); await syncer.syncNow(); state = store.load().state; render(); const s = store.load().meta.statut; toast(s === 'ok' ? 'Branché au Cerveau.' : s === 'cle' ? 'Clé refusée : à vérifier.' : s === 'hors_ligne' ? 'Hors ligne : on réessaiera.' : 'Enregistré.'); },
  carotte: f => faire(A.majCarotte, { titre: f.titre.value.trim() || 'Objectif', date: f.date.value || state.carotte.date, epargneObjectif: num(f.epargneObjectif.value) ?? state.carotte.epargneObjectif }),
  objSante: f => { state = structuredClone(state); const n = c().nowIso; for (const k of ['objectifKcal', 'objectifSommeil', 'objectifSport']) { const v = num(f[k].value); state.reglagesSante[k] = v; state.reglagesSante._m[k] = n; } store.saveState(state); render(); syncer.schedule(); toast('Enregistré.'); },
  liens: f => faire(A.majLiens, { agenda: f.agenda.value.trim() || null, mate: f.mate.value.trim() || null }),
};

app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  e.preventDefault();
  ACTIONS[b.dataset.a]?.(b.dataset);
});
app.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  FORMS[f.dataset.form]?.(f);
});

let jourAffiche = todayKey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { if (todayKey() !== jourAffiche) jourAffiche = todayKey(); render(); boucleMinuteur(); syncer.syncNow(); }
  else syncer.syncNow();
});
window.addEventListener('online', () => syncer.syncNow());
setInterval(() => { if (todayKey() !== jourAffiche) { jourAffiche = todayKey(); render(); } }, 60000);

render();
boucleMinuteur();
syncer.syncNow();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js');
