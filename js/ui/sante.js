import { esc, jourLong, jourCourt, heures, heure } from './commun.js';
import { addDays } from '../dates.js';
import { dureeSommeil, moyenneSommeil, poidsTendance, lundi } from '../progress.js';

const TEXTES = { 1: 'Journée douce : une seule chose, par blocs de 10 min.', 2: 'Doucement : une ou deux choses, pas plus.', 3: 'Énergie moyenne : deux choses et un peu de marche.', 4: 'Bonne énergie : un gros morceau aujourd’hui.', 5: 'Pleine forme : attaque le plus dur en premier.' };
const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const NOMS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

function courbe(points) {
  if (points.length < 2) return '<p class="small">La courbe apparaîtra après deux pesées.</p>';
  const v = points.map(p => p.poids), min = Math.min(...v), max = Math.max(...v), r = max - min || 1;
  const pts = points.map((p, i) => `${Math.round(i / (points.length - 1) * 320)},${Math.round(52 - (p.poids - min) / r * 44)}`).join(' ');
  return `<svg viewBox="0 0 320 60" style="width:100%;height:60px" role="img" aria-label="Courbe du poids sur 30 jours"><polyline points="${pts}" fill="none" stroke="#8b7cf6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></polyline></svg>`;
}

export function render(ctx) {
  const { state, today } = ctx;
  const j = state.sante[today] || {};
  const rs = state.reglagesSante;
  const duree = dureeSommeil(j.coucher, j.lever);
  const nuits = Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i - 6); const s = state.sante[d]; return { d, h: s ? dureeSommeil(s.coucher, s.lever) : null }; });
  const lu = lundi(today);
  const semaine = Array.from({ length: 7 }, (_, i) => { const d = addDays(lu, i); return { d, on: !!state.sante[d]?.sport, futur: d > today }; });
  const nbSport = semaine.filter(x => x.on).length;
  const kcal = j.kcal || 0;
  const p = poidsTendance(state, today);
  const repas = j.repas || {};
  const rdvs = state.rdv.filter(r => r.statut !== 'supprime' && r.date && r.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const suivis = state.ponctuel.filter(t => t.statut === 'a_faire' && t.theme === 'Santé');
  return `<header style="display:flex;flex-direction:column;gap:4px"><p class="sub">${esc(jourLong(today))}</p><h1>Santé</h1></header>
  <section class="card"><h2>Énergie du jour</h2><div class="grid5" role="group" aria-label="Énergie de 1 à 5">${[1, 2, 3, 4, 5].map(n => `<button class="opt ${j.energie === n ? 'on' : ''}" style="min-height:48px;font-size:17px;font-weight:600" data-a="sante" data-champ="energie" data-v="${n}" aria-pressed="${j.energie === n}">${n}</button>`).join('')}</div><p class="small" style="font-size:13px;color:var(--mute)">${j.energie ? TEXTES[j.energie] : 'Comment tu te sens ce matin ?'}</p></section>
  <section class="card" style="gap:14px"><div class="row"><h2>Sommeil</h2><span class="small">Objectif ${rs.objectifSommeil} h</span></div>
    <div class="grid2">${[['coucher', 'Couché à', '23:00'], ['lever', 'Levé à', '07:00']].map(([k, l, def]) => `<div style="border:1px solid var(--line2);border-radius:16px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:6px"><span class="small" style="color:var(--mute)">${l}</span><div class="row" style="gap:4px"><button class="round" style="background:var(--line);border:none" data-a="heure" data-champ="${k}" data-v="-15" data-def="${def}" aria-label="${l} : 15 min plus tôt">−</button><span style="font-size:20px;font-weight:700;min-width:58px;text-align:center;font-variant-numeric:tabular-nums">${j[k] ? esc(j[k]) : '—'}</span><button class="round" style="background:var(--line);border:none" data-a="heure" data-champ="${k}" data-v="15" data-def="${def}" aria-label="${l} : 15 min plus tard">+</button></div></div>`).join('')}</div>
    <div class="row" style="align-items:baseline"><span style="font-size:34px;font-weight:700;color:var(--acc2)">${heures(duree)}</span><span class="small" style="font-size:13px;color:var(--txt2)">Moyenne 7 nuits : ${heures(moyenneSommeil(state, today))}</span></div>
    <div class="grid7" style="align-items:end;height:70px">${nuits.map((n, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><span style="font-size:10px;color:var(--txt2)">${n.h != null ? heures(n.h).replace(' h ', 'h').replace(' h', 'h') : ''}</span><div style="width:100%;border-radius:6px;height:${Math.max(4, Math.round((n.h || 0) / 10 * 44))}px;background:${i === 6 ? 'var(--acc)' : n.h ? '#3a3360' : 'var(--line2)'}"></div><span style="font-size:10px;color:var(--mute2)">${LETTRES[(new Date(n.d + 'T12:00:00').getDay() + 6) % 7]}</span></div>`).join('')}</div></section>
  <section class="card"><div class="row"><h2>Sport cette semaine</h2><span style="font-size:13px;color:var(--teal);font-weight:600">${nbSport} / ${rs.objectifSport}</span></div>
    <div class="grid7">${semaine.map((s, i) => `<button class="opt teal ${s.on ? 'on' : ''}" style="font-size:12px;font-weight:600" data-a="sport" data-d="${s.d}" aria-pressed="${s.on}" aria-label="${NOMS[i]}" ${s.futur ? 'disabled' : ''}>${LETTRES[i]}</button>`).join('')}</div>
    <button class="opt" disabled style="display:flex;justify-content:space-between;align-items:center;padding:0 14px;color:var(--mute)">Suivi du sport détaillé <span class="badge">bientôt</span></button></section>
  <section class="card" style="gap:14px"><h2>Alimentation</h2>
    <div class="row"><span style="font-size:14px;color:var(--txt2)">Verres d’eau</span><div class="row" style="gap:12px"><span style="font-size:18px;font-weight:600;color:var(--teal)">${j.eau || 0} / 8</span><button class="round" style="background:var(--tealbg);border:none;color:var(--teal);font-size:20px" data-a="eau" aria-label="Un verre de plus">+</button></div></div>
    <div class="grid3">${[['matin', 'Matin'], ['midi', 'Midi'], ['soir', 'Soir']].map(([k, l]) => `<button class="opt teal ${repas[k] ? 'on' : ''}" style="min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center" data-a="repas" data-k="${k}" aria-pressed="${!!repas[k]}"><span style="font-weight:600">${l}</span><span style="font-size:11px">${repas[k] ? 'bien mangé' : '—'}</span></button>`).join('')}</div></section>
  <section class="card"><div class="row"><h2>Calories aujourd’hui</h2><span class="small">${rs.objectifKcal ? `Objectif ${rs.objectifKcal.toLocaleString('fr-FR')} kcal` : 'Objectif à régler'}</span></div>
    <p style="margin:0;font-size:34px;font-weight:700;color:var(--teal)">${kcal.toLocaleString('fr-FR')} <span style="font-size:15px;font-weight:500;color:var(--mute)">kcal</span></p>
    ${rs.objectifKcal ? `<div class="bar thin"><div class="fill flat" style="width:${Math.min(100, Math.round(kcal / rs.objectifKcal * 100))}%"></div></div>` : ''}
    <div class="grid3">${[100, 300, 600].map(n => `<button class="opt" data-a="kcal" data-v="${n}">+ ${n}</button>`).join('')}</div>
    <form data-form="kcal" class="row" style="flex-direction:row;gap:8px"><input name="v" inputmode="numeric" placeholder="Autre montant" aria-label="Calories à ajouter" style="flex:1"><button class="btn ghost">Ajouter</button></form>
    ${kcal ? '<button class="link" data-a="kcalZero">Remettre à zéro</button>' : ''}</section>
  <section class="card"><div class="row"><h2>Poids</h2><span class="small">${p.date ? (p.date === today ? 'Pesée aujourd’hui' : `Pesée le ${esc(jourCourt(p.date).toLowerCase())}`) : 'Pas encore de pesée'}</span></div>
    <div class="row" style="align-items:baseline"><p style="margin:0;font-size:34px;font-weight:700;color:var(--acc2)">${p.dernier != null ? p.dernier.toLocaleString('fr-FR') : '—'} <span style="font-size:15px;font-weight:500;color:var(--mute)">kg</span></p>${p.variation30j != null ? `<span style="font-size:13px;color:var(--txt2)">${p.variation30j > 0 ? '+' : ''}${p.variation30j.toLocaleString('fr-FR')} kg sur 30 jours</span>` : ''}</div>
    ${courbe(p.points)}
    <form data-form="poids" class="row" style="flex-direction:row;gap:8px"><input name="v" inputmode="decimal" placeholder="Mon poids (kg)" aria-label="Poids en kg" style="flex:1"><button class="btn ghost">Noter</button></form></section>
  <section style="display:flex;flex-direction:column;gap:8px"><h2 class="label">Rendez-vous et suivis</h2><div class="list">${[...rdvs.map(r => `<div class="item"><span class="date">${esc(jourCourt(r.date))}</span><div class="txt"><span class="t">${esc(r.titre)}${r.heure ? ` · ${esc(heure(r.heure))}` : ''}</span><span class="s">${esc(r.preparation?.texte || '')}</span></div></div>`), ...suivis.map(t => `<div class="item"><span class="date" style="color:var(--mute)">À faire</span><div class="txt"><span class="t">${esc(t.titre)}</span><span class="s">${esc(t.premierPas || '')}</span></div></div>`)].join('') || '<p class="sub" style="padding:12px 0">Rien de prévu.</p>'}</div></section>`;
}
