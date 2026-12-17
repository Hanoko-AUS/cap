import { esc, ICON, statutSynchro } from './commun.js';

const item = (a, ecran, ic, titre, sous, dis = false) => `<button class="menuitem" data-a="${a}" data-ecran="${ecran}" ${dis ? 'disabled' : ''}><span class="ic">${ic}</span><span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:500">${titre}</span><span class="small" style="color:var(--mute)">${sous}</span></span><span style="color:var(--mute2)">›</span></button>`;

export function render(ctx) {
  const { state } = ctx;
  return `<header class="row"><h1>Menu</h1><button class="round" data-a="aller" data-ecran="auj" aria-label="Fermer">${ICON.close}</button></header>
  <p class="label" style="margin-top:8px">Espaces</p>
  ${item('aller', 'anglais', ICON.lang, 'Anglais', `${state.liens.mate ? 'Mate · ' : ''}20 min par jour · carnet de mots`)}
  ${item('aller', 'menu', ICON.sport, 'Sport détaillé', 'Bientôt', true)}
  <p class="label" style="margin-top:16px">Réglages</p>
  ${item('aller', 'reglages', ICON.gear, 'Branchement et réglages', 'Cerveau, objectif, santé, liens')}
  <a class="menuitem" href="${esc(state.liens.agenda || 'https://calendar.notion.so')}" target="_blank" rel="noopener"><span class="ic">${ICON.cal}</span><span style="flex:1;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:500">Agenda Notion</span><span class="small" style="color:var(--mute)">Ouvrir Notion Calendar</span></span><span style="color:var(--mute2)">›</span></a>`;
}

export function renderReglages(ctx) {
  const { state, config, meta } = ctx;
  const c = state.carotte, r = state.reglagesSante, l = state.liens;
  return `<header style="display:flex;flex-direction:column;gap:4px"><button class="link" style="align-self:flex-start;padding:0;min-height:32px" data-a="aller" data-ecran="menu">‹ Menu</button><h1>Réglages</h1>${statutSynchro(meta)}</header>
  <section class="card"><h2>Branchement au Cerveau</h2><p class="small">La clé reste seulement sur ce téléphone. Comment la créer : voir le mode d’emploi (lien en bas).</p>
    <form data-form="config"><div class="grid2"><label>Propriétaire<input name="owner" value="${esc(config.owner)}" autocapitalize="off" autocomplete="off"></label><label>Dépôt<input name="repo" value="${esc(config.repo)}" autocapitalize="off" autocomplete="off"></label></div>
    <div class="grid2"><label>Fichier<input name="path" value="${esc(config.path)}" autocapitalize="off"></label><label>Branche<input name="branch" value="${esc(config.branch)}" autocapitalize="off"></label></div>
    <label>Clé GitHub<input name="token" type="password" value="${esc(config.token)}" autocomplete="off" placeholder="github_pat_…"></label>
    <button class="btn">Enregistrer et tester</button></form></section>
  <section class="card"><h2>Objectif et carotte</h2><form data-form="carotte"><label>Titre<input name="titre" value="${esc(c.titre)}"></label><div class="grid2"><label>Date du départ<input type="date" name="date" value="${esc(c.date)}"></label><label>Épargne visée (€)<input name="epargneObjectif" inputmode="numeric" value="${esc(c.epargneObjectif)}"></label></div><button class="btn ghost">Enregistrer</button></form></section>
  <section class="card"><h2>Objectifs santé</h2><form data-form="objSante"><div class="grid3"><label>Calories<input name="objectifKcal" inputmode="numeric" value="${esc(r.objectifKcal ?? '')}"></label><label>Sommeil (h)<input name="objectifSommeil" inputmode="decimal" value="${esc(r.objectifSommeil)}"></label><label>Sport / sem.<input name="objectifSport" inputmode="numeric" value="${esc(r.objectifSport)}"></label></div><button class="btn ghost">Enregistrer</button></form></section>
  <section class="card"><h2>Liens</h2><form data-form="liens"><label>Agenda<input name="agenda" value="${esc(l.agenda || '')}" inputmode="url"></label><label>Mate (coach d’anglais)<input name="mate" value="${esc(l.mate || '')}" inputmode="url"></label><button class="btn ghost">Enregistrer</button></form></section>
  <section class="card"><h2>Données</h2><button class="btn ghost" data-a="synchro">Synchroniser maintenant</button>${!state.ponctuel.length ? '<button class="btn ghost" data-a="exemple">Charger l’exemple</button>' : ''}<a class="small" href="https://github.com/Hanoko-AUS/cap#readme" target="_blank" rel="noopener">Mode d’emploi</a></section>`;
}
