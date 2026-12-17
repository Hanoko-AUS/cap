import { esc, jourCourt } from './commun.js';
import { minutesAnglaisSemaine } from '../progress.js';
import { daysBetween } from '../dates.js';

// Expressions australiennes courantes (une par jour).
export const EXPRESSIONS = [
  ['See you this arvo', 'À cet après-midi. Arvo = afternoon.'], ['No worries', 'Pas de souci, avec plaisir.'], ['How ya going?', 'Comment ça va ?'],
  ['Fair dinkum', 'Vrai, authentique, sérieux.'], ['She’ll be right', 'Ça va aller, t’inquiète.'], ['Grab a brekkie', 'Prendre un petit-déj.'],
  ['Smoko', 'La pause (clope ou café) au travail.'], ['Tradie', 'Artisan du bâtiment.'], ['Hard yakka', 'Du travail dur, physique.'],
  ['Servo', 'La station-service.'], ['Bottle-o', 'Le magasin d’alcool.'], ['Ute', 'Le pick-up.'],
  ['Thongs', 'Des tongs (pas un string !).'], ['Sunnies', 'Des lunettes de soleil.'], ['Heaps', 'Beaucoup. « Heaps of work. »'],
  ['Reckon', 'Penser, croire. « I reckon it’s fine. »'], ['Stoked', 'Super content.'], ['Knackered', 'Crevé, épuisé.'],
  ['Mate', 'Pote, collègue (on le dit à tout le monde).'], ['Cheers', 'Merci, ou santé.'], ['Ta', 'Merci (très court).'],
  ['Arvo shift', 'Le poste de l’après-midi.'], ['Rostered on', 'Être planifié au travail. « I’m rostered on tomorrow. »'], ['Labour hire', 'L’agence d’intérim.'],
  ['Induction', 'L’accueil sécurité sur un chantier.'], ['PPE', 'Les EPI : casque, gilet, chaussures.'], ['Hi-vis', 'Le gilet haute visibilité.'],
  ['Bond', 'La caution du logement.'], ['Share house', 'La colocation.'], ['Pay slip', 'La fiche de paie.'],
  ['Super', 'La retraite complémentaire (superannuation).'], ['Tax file number', 'Le numéro fiscal (TFN).'], ['Chuck a sickie', 'Se faire porter pâle.'],
  ['Good on ya', 'Bravo, bien joué.'], ['Too easy', 'Facile, pas de problème.'], ['Arvo tea', 'Le goûter.'],
  ['Mozzie', 'Un moustique.'], ['Barbie', 'Le barbecue.'], ['Esky', 'La glacière.'],
  ['Maccas', 'McDonald’s.'], ['Woolies', 'Le supermarché Woolworths.'], ['Brekky shift', 'Le poste du matin.'],
  ['Yeah, nah', 'Non (poliment).'], ['Nah, yeah', 'Oui (finalement).'], ['Flat out', 'Débordé, à fond.'],
  ['Have a go', 'Essaie, lance-toi.'], ['Pull your head in', 'Calme-toi, mêle-toi de tes affaires.'], ['Dunny', 'Les toilettes.'],
  ['Footy', 'Le foot australien (ou le rugby).'], ['Rellies', 'La famille.'], ['Spit the dummy', 'Piquer une crise.'],
  ['Defo', 'Carrément, sûr.'], ['Devo', 'Dévasté, très déçu.'], ['Avo', 'Un avocat (le fruit).'],
  ['Straya', 'L’Australie.'], ['Bloke', 'Un mec.'], ['Sheila', 'Une femme (vieilli).'],
  ['Ripper', 'Génial.'], ['Daggy', 'Ringard, pas stylé.'], ['Dodgy', 'Louche, pas fiable.'],
];

const THEMES = [
  ['Entretien sur un chantier', 'Joue un chef de chantier australien qui me fait passer un court entretien d’embauche. Parle simplement, corrige mes erreurs à la fin.'],
  ['Appeler une agence (labour hire)', 'Joue une agence d’intérim en Australie que j’appelle pour trouver du travail dans le bâtiment. Parle simplement et corrige-moi gentiment.'],
  ['Trouver une coloc', 'Joue quelqu’un qui loue une chambre en colocation en Australie. Je t’appelle pour la visiter. Corrige mes erreurs à la fin.'],
  ['Consignes de sécurité', 'Explique-moi en anglais simple une induction sécurité sur un chantier australien, puis pose-moi 5 questions pour vérifier.'],
];

export function render(ctx) {
  const { state, today, prefs } = ctx;
  const w = minutesAnglaisSemaine(state, today);
  const auj = state.anglais.jours[today]?.minutes || 0;
  const max = Math.max(40, ...w.jours);
  const [expr, sens] = EXPRESSIONS[((daysBetween('2026-01-01', today) % EXPRESSIONS.length) + EXPRESSIONS.length) % EXPRESSIONS.length];
  const mots = state.anglais.mots.filter(m => m.statut !== 'supprime');
  const a = state.anglais;
  return `<header style="display:flex;flex-direction:column;gap:4px"><button class="link" style="align-self:flex-start;padding:0;min-height:32px" data-a="aller" data-ecran="menu">‹ Menu</button><h1>Anglais</h1><p class="sub">Objectif : 20 minutes par jour</p></header>
  <section class="card" style="background:radial-gradient(120% 90% at 100% 0%,#1f3b3a 0%,var(--card) 60%);border-color:#2a5552;border-radius:24px;gap:14px">
    <div class="row" style="align-items:baseline"><h2>Cette semaine</h2><span style="font-size:24px;font-weight:700;color:var(--teal)">${w.total} min</span></div>
    <div class="grid7" style="align-items:end;height:64px">${w.jours.map((m, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div style="width:100%;border-radius:6px;height:${Math.max(4, Math.round(m / max * 50))}px;background:${m ? (i === (new Date(today + 'T12:00:00').getDay() + 6) % 7 ? 'var(--teal)' : '#2a5552') : 'var(--line2)'}"></div><span style="font-size:10px;color:var(--mute2)">${'LMMJVSD'[i]}</span></div>`).join('')}</div>
    <p class="small" style="font-size:13px;color:var(--txt2)">Aujourd’hui : ${auj} / 20 min${auj >= 20 ? ' · bravo' : ''}</p>
    <div class="grid2"><button class="btn teal" data-a="anglaisMin" data-v="10">+ 10 min</button><button class="btn ghost" style="border-color:#2a5552;color:var(--teal)" data-a="anglaisMin" data-v="20">+ 20 min</button></div></section>
  <section class="card"><h2>Pratiquer maintenant</h2>
    ${state.liens.mate ? `<a class="btn" style="min-height:60px;flex-direction:column;gap:0" href="${esc(state.liens.mate)}" target="_blank" rel="noopener"><span style="font-size:16px;font-weight:700">Ouvrir Mate</span><span style="font-size:12px">mon coach d’anglais</span></a>` : '<p class="small">Ajoute le lien de Mate dans Réglages › Liens.</p>'}
    <a class="btn ghost" style="font-weight:500;font-size:14px" href="https://claude.ai/new" target="_blank" rel="noopener">Ou parler anglais avec Claude</a>
    <div style="display:flex;flex-wrap:wrap;gap:8px">${THEMES.map(([t, p]) => `<a class="pill" style="min-height:40px;font-size:13px;color:var(--txt2)" href="https://claude.ai/new?q=${encodeURIComponent(p)}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</div>
    <p class="small">Un thème ouvre une conversation déjà lancée sur ce sujet.</p></section>
  <section class="card"><div class="row"><h2>Expression du jour</h2><span class="small">australien</span></div><p style="margin:0;font-size:22px;font-weight:700;color:var(--acc2)">“${esc(expr)}”</p><p class="sub" style="color:var(--txt2)">${esc(sens)}</p></section>
  <section class="card"><h2>Cours et lecture</h2>
    ${prefs.formCours ? `<form data-form="cours"><label>Prochain cours<input type="date" name="prochainCours" value="${esc(a.prochainCours || '')}"></label><label>Lecture en cours<input name="lecture" value="${esc(a.lecture || '')}" placeholder="Titre, page…"></label><button class="btn">Enregistrer</button></form>`
    : `<div class="row" style="font-size:14px;padding:4px 0"><span style="display:flex;flex-direction:column;gap:2px"><span>Prochain cours</span><span class="small">Cercle des langues</span></span><span style="color:var(--acc2);font-weight:600">${a.prochainCours ? esc(jourCourt(a.prochainCours)) : '—'}</span></div><div class="row" style="font-size:14px;padding:4px 0;border-top:1px solid var(--line)"><span>Lecture en cours</span><span style="color:var(--txt2)">${esc(a.lecture || '—')}</span></div><button class="link" style="align-self:flex-start;color:var(--acc2)" data-a="formCours">Modifier</button>`}</section>
  <section class="card"><div class="row"><h2>Mon carnet de mots</h2><span class="small">${mots.length} à revoir</span></div>
    ${mots.map(m => `<div class="row" style="font-size:14px;padding:6px 0;border-top:1px solid var(--line)"><span>${esc(m.en)}</span><span class="row" style="gap:6px"><span style="color:var(--mute)">${esc(m.fr)}</span><button class="link" data-a="supprimerMot" data-id="${esc(m.id)}" aria-label="Retirer ${esc(m.en)}">✕</button></span></div>`).join('')}
    <form data-form="mot" class="grid2"><input name="en" placeholder="Mot anglais" aria-label="Mot anglais" required><input name="fr" placeholder="Traduction" aria-label="Traduction"><button class="btn dash" style="grid-column:1/-1">+ Ajouter un mot</button></form></section>`;
}
