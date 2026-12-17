// Déduction de la journée : urgent, aujourd'hui, à venir, maintenant.
import { addDays } from './dates.js';

const LIMITE = 5;
const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

function tri(a, b) {
  return (a.date || '9999').localeCompare(b.date || '9999') || (a.priorite ?? 9) - (b.priorite ?? 9) || (a.titre || '').localeCompare(b.titre || '');
}

const itemTache = t => ({ kind: 'tache', id: t.id, titre: t.titre, premierPas: t.premierPas, date: t.echeance, theme: t.theme, difficulte: t.difficulte, priorite: t.priorite });

export function deduceDay(state, today, nowMin) {
  const demain = addDays(today, 1), horizon = addDays(today, 14), apresDemain = addDays(today, 2);
  const urgent = [], aujourdhui = [], rdvJour = [], aVenir = [], reste = [];

  for (const t of state.ponctuel) {
    if (t.statut !== 'a_faire') continue;
    if (t.reporteAu && t.reporteAu > today) continue;
    if (t.echeance && t.echeance <= demain) urgent.push(itemTache(t));
    else if (t.reporteAu === today) aujourdhui.push(itemTache(t));
    else if (t.echeance && t.echeance >= apresDemain && t.echeance <= horizon) aVenir.push(itemTache(t));
    else if (t.priorite === 1) reste.push(itemTache(t));
  }

  for (const r of state.rdv) {
    if (r.statut === 'supprime' || !r.date) continue;
    const p = r.preparation;
    if (p && !p.fait && r.date >= today) {
      const debut = addDays(r.date, -(p.joursAvant || 0));
      const it = { kind: 'prep', id: 'prep:' + r.id, titre: p.texte, premierPas: '', date: r.date, theme: 'Préparation', difficulte: 'moyen', rdv: r.titre };
      if (r.date <= demain) urgent.push(it);
      else if (today >= debut) aujourdhui.push(it);
    }
    if (r.date === today) rdvJour.push({ kind: 'rdv', id: r.id, titre: r.titre, date: r.date, heure: r.heure, difficulte: 'facile' });
    else if (r.date >= apresDemain && r.date <= horizon) {
      aVenir.push({ kind: 'rdv', id: r.id, titre: r.titre, date: r.date, heure: r.heure, difficulte: 'facile', preparation: p?.texte || null, depuis: p && !p.fait ? addDays(r.date, -(p.joursAvant || 0)) : null });
    }
  }

  urgent.sort(tri); aujourdhui.sort(tri); reste.sort(tri); aVenir.sort(tri);
  for (const it of reste) { if (urgent.length + aujourdhui.length >= LIMITE) break; aujourdhui.push(it); }
  while (urgent.length + aujourdhui.length > LIMITE && aujourdhui.length) aujourdhui.pop();

  // Ordre ajusté à la main pour ce jour.
  if (state.jour?.date === today && state.jour.ordre?.length) {
    const rang = id => { const i = state.jour.ordre.indexOf(id); return i < 0 ? Infinity : i; };
    const stable = (l) => l.map((x, i) => [x, i]).sort((p, q) => rang(p[0].id) - rang(q[0].id) || p[1] - q[1]).map(p => p[0]);
    urgent.splice(0, urgent.length, ...stable(urgent));
    aujourdhui.splice(0, aujourdhui.length, ...stable(aujourdhui));
  }

  let auTravail = null;
  if (state.evenements?.date === today) {
    const e = state.evenements.items.find(e => e.travail && e.debut && e.fin && hm(e.debut) <= nowMin && nowMin < hm(e.fin));
    if (e) auTravail = { titre: e.titre, fin: e.fin };
  }
  const maintenant = auTravail ? null : (urgent[0] || aujourdhui[0] || null);
  return { urgent, aujourdhui: [...rdvJour, ...aujourdhui], aVenir, maintenant, auTravail };
}
