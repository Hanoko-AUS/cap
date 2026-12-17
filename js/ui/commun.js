// Outils d'affichage partagés.
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const JC = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MC = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };

export const jourLong = k => { const d = parse(k); const s = `${JOURS[d.getUTCDay()]} ${d.getUTCDate()} ${MOIS[d.getUTCMonth()]}`; return s[0].toUpperCase() + s.slice(1); };
export const jourCourt = k => { const d = parse(k); const s = `${JC[d.getUTCDay()]} ${d.getUTCDate()}`; return s[0].toUpperCase() + s.slice(1); };
export const jourMois = k => { const d = parse(k); return `${JC[d.getUTCDay()]} ${d.getUTCDate()} ${MC[d.getUTCMonth()]}`; };
export const moisAnnee = k => { const d = parse(k); const s = `${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; return s[0].toUpperCase() + s.slice(1); };
export const euros = n => (n == null ? '—' : `${Number(n).toLocaleString('fr-FR', Number.isInteger(Number(n)) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`);
export const heures = h => { if (h == null) return '—'; const a = Math.floor(h), b = Math.round((h - a) * 60); return `${a} h${b ? ' ' + String(b).padStart(2, '0') : ''}`; };
export const heure = hhmm => (hhmm ? hhmm.replace(':', ' h ').replace(' h 00', ' h') : '');

const svg = (d, w = 20, extra = '') => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const ICON = {
  auj: svg('<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"></path>'),
  faire: svg('<path d="M9 6h11M9 12h11M9 18h11"></path><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"></path>'),
  sante: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"></path><path d="M8 12h2l1-2 2 4 1-2h2"></path>'),
  fin: svg('<rect x="3" y="6" width="18" height="13" rx="3"></rect><path d="M3 10h18M16 14.5h2"></path>'),
  plus: svg('<path d="M12 5v14M5 12h14"></path>', 22, 'stroke-width="2.4"'),
  cal: svg('<rect x="3" y="5" width="18" height="16" rx="3"></rect><path d="M3 10h18M8 3v4M16 3v4"></path>', 16),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"></path>', 18),
  plane: svg('<path d="M2 16l20-8-6 12-3-5-5-1z"></path>', 16),
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0b0b12" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"></path></svg>',
  close: svg('<path d="M6 6l12 12M18 6L6 18"></path>', 16, 'stroke-width="2"'),
  lang: svg('<path d="M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c-1 4-4 7-6 8"></path><path d="M13 21l4-9 4 9M14.5 18h5"></path>'),
  sport: svg('<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"></path>'),
  gear: svg('<circle cx="12" cy="12" r="3"></circle><path d="M12 3v3M12 18v3M3 12h3M18 12h3"></path>'),
};

export function nav(ecran) {
  const b = (id, label, icon) => `<button data-a="aller" data-ecran="${id}" class="${ecran === id ? 'on' : ''}" ${ecran === id ? 'aria-current="page"' : ''}>${icon}${label}</button>`;
  return `<nav class="bar5" aria-label="Navigation">${b('auj', "Aujourd'hui", ICON.auj)}${b('afaire', 'À faire', ICON.faire)}<button class="plus" data-a="ajouter" aria-label="Ajouter">${ICON.plus}</button>${b('sante', 'Santé', ICON.sante)}${b('fin', 'Finances', ICON.fin)}</nav>`;
}

export function statutSynchro(meta) {
  const m = { ok: ['ok', 'À jour'], attente: ['warn', 'En attente d’envoi'], hors_ligne: ['', 'Hors ligne · gardé sur le téléphone'], cle: ['warn', 'Clé à vérifier'], erreur: ['warn', 'Synchro à réessayer'], sans_cle: ['', 'Pas encore branché au Cerveau'] }[meta.statut] || ['', ''];
  return `<p class="status"><span class="dot ${m[0]}"></span>${m[1]}</p>`;
}

export const check = (on, extra = '') => `<span class="check ${on ? 'on' : ''} ${extra}">${on ? ICON.check : ''}</span>`;
