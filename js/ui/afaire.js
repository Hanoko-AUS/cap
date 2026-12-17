import { esc, jourMois, check } from './commun.js';
import { THEMES, MOMENTS, POINTS } from '../state.js';

const MOMENT_LABEL = { matin: 'Matin', journee: 'Journée', soir: 'Soir' };
const DIFF = { facile: 'Facile', moyen: 'Moyen', gros: 'Gros morceau' };

function ligne(t, avecTheme, sep) {
  const info = [t.echeance ? jourMois(t.echeance) : 'Sans date', t.premierPas && `1er pas : ${t.premierPas}`, avecTheme && t.theme].filter(Boolean).map(esc).join(' · ');
  return `<div class="item"><button class="check" data-a="terminer" data-id="${esc(t.id)}" aria-label="Fait : ${esc(t.titre)}"></button><div class="txt"><span class="t">${esc(t.titre)}</span><span class="s">${info}</span></div><span class="chip">+${POINTS[t.difficulte] ?? 20}</span><button class="link" data-a="supprimerTache" data-id="${esc(t.id)}" aria-label="Supprimer ${esc(t.titre)}">✕</button></div>`;
}

function formulaire(ctx) {
  const type = ctx.prefs.ajoutType || 'ponctuel';
  return `<section class="card"><div class="seg" role="group" aria-label="Type"><button type="button" data-a="ajoutType" data-v="ponctuel" class="${type === 'ponctuel' ? 'on' : ''}">À faire une fois</button><button type="button" data-a="ajoutType" data-v="quotidien" class="${type === 'quotidien' ? 'on' : ''}">Quotidien</button></div>
  ${type === 'ponctuel' ? `<form data-form="ajouterPonctuel">
    <label>Quoi ?<input name="titre" required placeholder="ex. Appeler le dentiste" autocomplete="off"></label>
    <label>Premier pas (2 min)<input name="premierPas" placeholder="ex. Trouver le numéro" autocomplete="off"></label>
    <div class="grid2"><label>Thème<select name="theme">${THEMES.map(x => `<option>${esc(x)}</option>`).join('')}</select></label><label>Pour quand ?<input type="date" name="echeance"></label></div>
    <div class="grid2"><label>Difficulté<select name="difficulte">${Object.entries(DIFF).map(([k, v]) => `<option value="${k}" ${k === 'moyen' ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label>Priorité<select name="priorite"><option value="1">Haute</option><option value="2" selected>Normale</option></select></label></div>
    <button class="btn">Ajouter</button></form>`
  : `<form data-form="ajouterQuotidien"><label>Habitude<input name="titre" required placeholder="ex. Boire assez d’eau" autocomplete="off"></label><label>Moment<select name="moment">${MOMENTS.map(m => `<option value="${m}">${MOMENT_LABEL[m]}</option>`).join('')}</select></label><button class="btn">Ajouter</button></form>`}
  <button class="link" data-a="fermerAjout">Fermer</button></section>`;
}

export function render(ctx) {
  const { state, prefs } = ctx;
  const tri = prefs.tri || 'date';
  const ouverts = state.ponctuel.filter(t => t.statut === 'a_faire');
  let groupes;
  if (tri === 'date') {
    const avec = ouverts.filter(t => t.echeance).sort((a, b) => a.echeance.localeCompare(b.echeance));
    const sans = ouverts.filter(t => !t.echeance).sort((a, b) => a.priorite - b.priorite || a.titre.localeCompare(b.titre));
    groupes = [['Avec une date', avec, true], ['Sans date', sans, true]];
  } else {
    const themes = [...THEMES, ...new Set(ouverts.map(t => t.theme).filter(x => !THEMES.includes(x)))];
    groupes = themes.map(th => [th, ouverts.filter(t => t.theme === th).sort((a, b) => (a.echeance || '9999').localeCompare(b.echeance || '9999')), false]);
  }
  const faits = state.ponctuel.filter(t => t.statut === 'fait').length;
  return `<header style="display:flex;flex-direction:column;gap:4px"><p class="sub">${ouverts.length} chose${ouverts.length > 1 ? 's' : ''} à faire${faits ? ` · ${faits} faite${faits > 1 ? 's' : ''}` : ''}</p><h1>À faire</h1></header>
  ${prefs.ajoutOuvert ? formulaire(ctx) : `<button class="btn dash" data-a="ajouter">+ Ajouter une chose à faire</button>`}
  <div class="seg" role="group" aria-label="Trier"><button data-a="tri" data-v="date" class="${tri === 'date' ? 'on' : ''}" aria-pressed="${tri === 'date'}">Par date</button><button data-a="tri" data-v="theme" class="${tri === 'theme' ? 'on' : ''}" aria-pressed="${tri === 'theme'}">Par thème</button></div>
  ${groupes.filter(g => g[1].length).map(([nom, l, th]) => `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="label">${esc(nom)}</h2><div class="list">${l.map(t => ligne(t, th)).join('')}</div></section>`).join('') || '<p class="sub">Rien à faire pour l’instant. Bien joué.</p>'}`;
}
