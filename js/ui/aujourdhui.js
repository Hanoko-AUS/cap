import { esc, ICON, jourLong, jourCourt, jourMois, heure, euros, statutSynchro } from './commun.js';
import { deduceDay } from '../plan.js';
import { carrot, totalPoints, level } from '../progress.js';
import { remaining } from '../timer.js';
import { MOMENTS } from '../state.js';

const MOMENT_LABEL = { matin: 'Matin', journee: 'Journée', soir: 'Soir' };
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function ligne(it, warm) {
  if (it.kind === 'rdv') return `<div class="item"><span class="date">${esc(heure(it.heure) || 'Aujourd’hui')}</span><div class="txt"><span class="t">${esc(it.titre)}</span><span class="s">Rendez-vous</span></div></div>`;
  const s = it.kind === 'prep' ? `Pour : ${esc(it.rdv)} · ${esc(jourCourt(it.date))}` : [it.premierPas && `1er pas : ${esc(it.premierPas)}`, esc(it.theme)].filter(Boolean).join(' · ');
  return `<div class="item"><button class="check ${warm ? 'warm' : ''}" data-a="terminer" data-id="${esc(it.id)}" aria-label="Fait : ${esc(it.titre)}"></button><div class="txt"><span class="t">${esc(it.titre)}</span><span class="s">${s}</span></div><button class="link" data-a="reporter" data-id="${esc(it.id)}" aria-label="Reporter à demain" ${it.kind === 'prep' ? 'hidden' : ''}>demain</button></div>`;
}

function blocMaintenant(j, ctx) {
  const t = ctx.timer;
  if (j.auTravail) return `<section class="now"><p class="k">Maintenant</p><p class="t">Au travail jusqu’à ${esc(heure(j.auTravail.fin))}.</p><p class="sub">Rien d’autre à faire. Bon service.</p></section>`;
  const it = j.maintenant;
  if (!it) return `<section class="now"><p class="k">Maintenant</p><p class="t">Rien d’urgent.</p><p class="sub">Souffle, ou avance une chose de la liste « À faire ».</p></section>`;
  let corps;
  if (t && t.itemId === it.id) {
    const r = remaining(t, ctx.nowMs);
    corps = r > 0
      ? `<p class="clock" id="horloge">${mmss(r)}</p><div class="grid2"><button class="btn teal" data-a="terminer" data-id="${esc(it.id)}">C’est fait</button><button class="btn ghost" data-a="stopMinuteur">Je m’arrête là</button></div>`
      : `<p class="t">10 minutes faites. +10 pts</p><div class="grid2"><button class="btn" data-a="minuteur" data-id="${esc(it.id)}">Continuer</button><button class="btn ghost" data-a="finMinuteur" data-id="${esc(it.id)}">Je m’arrête là, c’est gagné</button></div>`;
  } else {
    corps = `<button class="btn" data-a="minuteur" data-id="${esc(it.id)}">${ICON.play} Juste 10 minutes</button>`;
  }
  return `<section class="now"><p class="k">Maintenant</p><p class="t">${esc(it.titre)}</p>${it.premierPas ? `<p class="sub">1er pas : ${esc(it.premierPas)}</p>` : ''}${it.kind === 'prep' ? `<p class="sub">Pour : ${esc(it.rdv)}</p>` : ''}${corps}
  <div class="row" style="justify-content:flex-start;gap:20px"><button class="link go" data-a="terminer" data-id="${esc(it.id)}">Fait</button>${it.kind === 'tache' ? `<button class="link" data-a="reporter" data-id="${esc(it.id)}">Reporter à demain</button>` : ''}</div></section>`;
}

function blocQuotidien(ctx) {
  const { state, today, prefs } = ctx;
  const edition = prefs.editQuotidien;
  const coches = state.quotidienJours[today] || {};
  const actifs = state.quotidien.filter(q => q.statut !== 'supprime');
  const groupes = MOMENTS.map(m => {
    const items = actifs.filter(q => q.moment === m);
    if (!items.length) return '';
    const lignes = items.map(q => edition
      ? `<form data-form="majQuotidien" data-id="${esc(q.id)}" class="row" style="gap:6px;flex-direction:row;padding:4px 0"><input name="titre" value="${esc(q.titre)}" aria-label="Nom" style="flex:1"><select name="moment" aria-label="Moment" style="width:110px">${MOMENTS.map(x => `<option value="${x}" ${x === q.moment ? 'selected' : ''}>${MOMENT_LABEL[x]}</option>`).join('')}</select><button class="round" type="button" data-a="supprimerQuotidien" data-id="${esc(q.id)}" aria-label="Supprimer">${ICON.close}</button></form>`
      : `<button class="qrow ${coches[q.id]?.v ? 'done' : ''}" data-a="cocher" data-id="${esc(q.id)}" aria-pressed="${!!coches[q.id]?.v}"><span class="check box ${coches[q.id]?.v ? 'on' : ''}">${coches[q.id]?.v ? ICON.check : ''}</span><span class="t">${esc(q.titre)}</span></button>`).join('');
    return `<p class="moment">${MOMENT_LABEL[m]}</p>${lignes}`;
  }).join('');
  const ajout = edition ? `<form data-form="ajouterQuotidien" class="row" style="flex-direction:row;gap:6px;margin-top:8px"><input name="titre" placeholder="Nouvelle habitude" aria-label="Nouvelle habitude" style="flex:1"><select name="moment" aria-label="Moment" style="width:110px">${MOMENTS.map(x => `<option value="${x}">${MOMENT_LABEL[x]}</option>`).join('')}</select><button class="round" aria-label="Ajouter">${ICON.plus}</button></form><p class="small">Les changements de nom et de moment sont enregistrés quand tu touches « Terminé ».</p>` : '';
  return `<section style="display:flex;flex-direction:column;gap:8px"><div class="row" style="margin:0 4px"><h2 class="label quot" style="margin:0">Quotidien</h2><button class="link" style="color:var(--acc2)" data-a="editQuotidien">${edition ? 'Terminé' : 'Modifier'}</button></div>
  <div class="card" style="gap:2px;padding:8px 16px 12px">${groupes || '<p class="sub">Aucune habitude. Touche « Modifier » pour en ajouter.</p>'}${ajout}</div></section>`;
}

export function render(ctx) {
  const { state, today, nowMin, meta } = ctx;
  const j = deduceDay(state, today, nowMin);
  const c = carrot(state, today);
  const lv = level(totalPoints(state));
  const restants = [...j.urgent, ...j.aujourdhui].filter(i => i.kind === 'tache');
  const ev = state.evenements.date === today ? state.evenements.items : [];
  return `
  <header class="top"><div style="display:flex;flex-direction:column;gap:4px"><p class="sub">${esc(jourLong(today))}</p><h1>Aujourd'hui</h1>${statutSynchro(meta)}</div>
    <div style="display:flex;gap:8px"><a class="pill" href="${esc(state.liens.agenda || 'https://calendar.notion.so')}" target="_blank" rel="noopener">${ICON.cal} Agenda</a><button class="round" data-a="aller" data-ecran="menu" aria-label="Menu et réglages">${ICON.menu}</button></div></header>
  ${meta.statut === 'sans_cle' && !state.ponctuel.length ? `<section class="card"><h2>Bienvenue</h2><p class="sub">Branche l’appli à ton Cerveau pour retrouver tes tâches.</p><button class="btn" data-a="aller" data-ecran="reglages">Brancher le Cerveau</button><button class="btn ghost" data-a="exemple">Voir avec un exemple</button></section>` : ''}
  <section class="carrot">
    <div class="row" style="align-items:flex-end"><div style="display:flex;flex-direction:column;gap:6px"><p class="goal">${ICON.plane} ${esc(c.titre)}</p><p class="sub" style="color:var(--txt2)">${c.date ? `Départ ${esc(jourMois(c.date))}` : 'Date à régler dans Réglages'}</p></div><p class="j">${c.joursRestants != null ? `J-${c.joursRestants}` : ''}</p></div>
    <div style="display:flex;flex-direction:column;gap:10px"><div class="row" style="align-items:baseline"><span style="font-size:15px;font-weight:500">Préparation du départ</span><span class="big" style="color:var(--teal)">${c.preparation.pct} %</span></div>
      <div class="bar"><div class="fill" style="width:${c.preparation.pct}%"></div></div>
      <div class="row small" style="color:var(--mute)"><span>${c.preparation.faits} étape${c.preparation.faits > 1 ? 's' : ''} sur ${c.preparation.total}</span><span style="color:var(--teal)">${c.preparation.gainSemaine ? `+${c.preparation.gainSemaine} cette semaine` : ''}</span></div></div>
    <div style="display:flex;flex-direction:column;gap:10px"><div class="row" style="align-items:baseline"><span style="font-size:15px;font-weight:500">Épargne</span><span class="big" style="color:var(--acc2)">${euros(c.epargne.montant)}</span></div>
      <div class="bar"><div class="fill violet" style="width:${c.epargne.pct}%"></div></div>
      <div class="row small" style="color:var(--mute)"><span>${c.epargne.objectif ? `sur ${euros(c.epargne.objectif)}` : 'Objectif à régler'}</span><span style="color:var(--acc2)">${c.epargne.gainMois ? `${c.epargne.gainMois > 0 ? '+' : ''}${euros(c.epargne.gainMois)} ce mois-ci` : ''}</span></div></div>
  </section>
  ${blocMaintenant(j, ctx)}
  ${j.urgent.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="label urgent">Urgent</h2><div class="list">${j.urgent.map(i => ligne(i, true)).join('')}</div></section>` : ''}
  ${j.aujourdhui.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="label auj">Aujourd'hui</h2><div class="list">${j.aujourdhui.map(i => ligne(i)).join('')}</div></section>` : ''}
  ${nowMin >= 18 * 60 && restants.length ? `<button class="btn dash" data-a="reporterReste">Reporter le reste à demain (${restants.length})</button>` : ''}
  ${blocQuotidien(ctx)}
  ${ev.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="label">Dans l’agenda aujourd’hui</h2><div class="list">${ev.map(e => `<div class="item"><span class="date">${esc(heure(e.debut))}</span><div class="txt"><span class="t">${esc(e.titre)}</span><span class="s">${e.travail ? 'Travail' : ''}${e.fin ? ` · jusqu’à ${esc(heure(e.fin))}` : ''}</span></div></div>`).join('')}</div></section>` : ''}
  ${j.aVenir.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="label">À venir</h2><div class="list">${j.aVenir.map(i => `<div class="item"><span class="date">${esc(jourCourt(i.date))}</span><div class="txt"><span class="t">${esc(i.titre)}${i.heure ? ` · ${esc(heure(i.heure))}` : ''}</span><span class="s">${i.depuis ? `${esc(i.preparation)} · à préparer à partir du ${esc(jourCourt(i.depuis).toLowerCase())}` : esc(i.theme || '')}</span></div></div>`).join('')}</div></section>` : ''}
  <p class="small" style="text-align:center">Niveau ${lv.niveau} · ${lv.dansNiveau} / ${lv.pourSuivant} pts</p>`;
}
