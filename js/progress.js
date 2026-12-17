// Carotte, points, niveaux, et calculs de santé et d'anglais.
import { addDays, daysBetween, todayKey } from './dates.js';

const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);

export function epargneTotale(state) {
  const l = state.comptes.filter(c => c.statut !== 'supprime' && c.type === 'epargne' && typeof c.solde === 'number');
  return l.length ? Math.round(l.reduce((s, c) => s + c.solde, 0) * 100) / 100 : null;
}

export function carrot(state, today) {
  const c = state.carotte;
  const jalons = state.jalons.filter(j => j.statut !== 'supprime');
  const faits = jalons.filter(j => j.fait).length;
  const depuis = addDays(today, -7);
  const gainSemaine = jalons.filter(j => j.fait && j._m.fait && todayKey(new Date(j._m.fait)) > depuis).length;
  const auto = epargneTotale(state);
  const montant = auto ?? (typeof c.epargne === 'number' ? c.epargne : null);
  const debutMois = today.slice(0, 8) + '01';
  const avant = c.epargneHistorique.filter(h => h.date < debutMois).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return {
    titre: c.titre,
    date: c.date,
    joursRestants: c.date ? Math.max(0, daysBetween(today, c.date)) : null,
    preparation: { faits, total: jalons.length, pct: pct(faits, jalons.length), gainSemaine },
    epargne: { montant, objectif: c.epargneObjectif, pct: montant == null || !c.epargneObjectif ? 0 : pct(montant, c.epargneObjectif), gainMois: montant != null && avant ? Math.round((montant - avant.montant) * 100) / 100 : null },
  };
}

export function totalPoints(state) {
  return state.points.filter(p => !p.annule).reduce((s, p) => s + (p.pts || 0), 0);
}

// Seuil du niveau n vers n+1 : 100 × n points.
export function level(total) {
  let niveau = 1, base = 0;
  while (total >= base + 100 * niveau) { base += 100 * niveau; niveau += 1; }
  return { niveau, dansNiveau: total - base, pourSuivant: 100 * niveau };
}

const minutes = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

export function dureeSommeil(coucher, lever) {
  if (!coucher || !lever) return null;
  return (((minutes(lever) - minutes(coucher)) % 1440) + 1440) % 1440 / 60;
}

export function moyenneSommeil(state, today) {
  const vals = [];
  for (let i = 0; i < 7; i++) {
    const d = state.sante[addDays(today, -i)];
    const h = d && dureeSommeil(d.coucher, d.lever);
    if (h != null) vals.push(h);
  }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export function poidsTendance(state, today) {
  const pesees = Object.entries(state.sante).filter(([, v]) => typeof v.poids === 'number' && v.poids > 0).sort(([a], [b]) => a.localeCompare(b));
  if (!pesees.length) return { dernier: null, date: null, variation30j: null, points: [] };
  const [date, last] = pesees.at(-1);
  const depuis = addDays(today, -30);
  const recent = pesees.filter(([d]) => d >= depuis);
  const ref = recent[0] || pesees.at(-1);
  return { dernier: last.poids, date, variation30j: Math.round((last.poids - ref[1].poids) * 10) / 10, points: recent.map(([d, v]) => ({ date: d, poids: v.poids })) };
}

export function lundi(today) {
  const [y, m, d] = today.split('-').map(Number);
  const jour = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // 0 = lundi
  return addDays(today, -jour);
}

export function minutesAnglaisSemaine(state, today) {
  const l = lundi(today);
  const jours = Array.from({ length: 7 }, (_, i) => state.anglais.jours[addDays(l, i)]?.minutes || 0);
  return { jours, total: jours.reduce((a, b) => a + b, 0), lundi: l };
}
