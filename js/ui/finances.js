import { esc, euros, jourMois, moisAnnee } from './commun.js';
import { carrot, epargneTotale } from '../progress.js';
import { daysBetween } from '../dates.js';

const BADGE = { 'en ligne': 'ligne', 'à préparer': 'prep', 'en discussion': 'disc', vendu: 'vendu' };
const fl = o => (o ? '▾' : '▸');

function section(id, ouvert, entete, detail) {
  return `<section class="acc"><button data-a="section" data-id="${id}" aria-expanded="${ouvert}">${entete}</button>${ouvert ? `<div class="in">${detail}</div>` : ''}</section>`;
}

export function render(ctx) {
  const { state, today, prefs } = ctx;
  const o = prefs.sections || { dep: true };
  const c = carrot(state, today);
  const mois = today.slice(0, 7);
  const comptes = state.comptes.filter(x => x.statut !== 'supprime');
  const eco = comptes.filter(x => x.type === 'epargne'), cour = comptes.filter(x => x.type !== 'epargne');
  const somme = l => { const v = l.filter(x => typeof x.solde === 'number'); return v.length ? v.reduce((s, x) => s + x.solde, 0) : null; };
  const dateSoldes = comptes.map(x => x.date).filter(Boolean).sort().at(-1);
  const deps = state.depenses.filter(d => d.statut !== 'supprime' && d.date?.startsWith(mois));
  const fin = state.finances.mois === mois ? state.finances : { categories: [], reste: null, revenus: null };
  const nomsCat = [...new Set([...fin.categories.map(x => x.nom), ...deps.map(d => d.categorie)])];
  const cats = nomsCat.map(nom => {
    const base = fin.categories.find(x => x.nom === nom);
    const lignes = deps.filter(d => d.categorie === nom && !d.reprise);
    return { nom, total: (base?.montant || 0) + lignes.reduce((s, d) => s + d.montant, 0), budget: base?.budget || null, lignes: deps.filter(d => d.categorie === nom) };
  });
  const totalMois = cats.reduce((s, x) => s + x.total, 0);
  const budgetMois = fin.categories.reduce((s, x) => s + (x.budget || 0), 0);
  const ventes = state.ventes;
  const enLigne = ventes.filter(v => v.statut === 'en ligne').length, vendues = ventes.filter(v => v.statut === 'vendu');
  const encaisse = vendues.reduce((s, v) => s + (v.encaisse || 0), 0);
  const prevu = state.budgetDepart.reduce((s, b) => s + (b.prevu || 0), 0);
  const semaines = state.carotte.date ? Math.max(0, Math.ceil(daysBetween(today, state.carotte.date) / 7)) : null;
  const nomCompte = id => comptes.find(x => x.id === id)?.banque || 'compte non précisé';
  // Liens vers les banques : pris dans les données privées (champ « lien » des comptes).
  const banques = [...new Map(comptes.filter(x => /^https:\/\//.test(x.lien || '')).map(x => [x.banque, x.lien])).entries()];

  const ecoDetail = (eco.map(x => `<div class="line"><span>${esc(x.nom)} <span style="color:var(--mute2)">· ${esc(x.banque)}</span></span><span style="font-weight:600">${euros(x.solde)}</span></div>`).join('') || '<p class="small">Aucun compte épargne. Ils arrivent au point finances du lundi.</p>') + `${c.epargne.objectif ? `<p class="small" style="margin-top:6px">Objectif : ${euros(c.epargne.objectif)}${semaines != null ? ` au départ, dans ${semaines} semaine${semaines > 1 ? 's' : ''}` : ''}.</p>` : ''}`;
  const formSoldes = `<form data-form="soldes" style="margin-top:8px">${comptes.map(x => `<label>${esc(x.nom)} · ${esc(x.banque)}<input name="${esc(x.id)}" inputmode="decimal" value="${esc(x.solde ?? '')}" placeholder="Solde en €"></label>`).join('')}<button class="btn">Enregistrer les soldes</button></form>`;
  const coursDetail = cour.map(x => `<div class="line"><span>${esc(x.banque)} <span style="color:var(--mute2)">· ${esc(x.nom)}</span></span><span style="font-weight:600">${euros(x.solde)}</span></div>`).join('')
    + (banques.length ? `<div class="grid2" style="margin-top:8px">${banques.map(([nom, lien]) => `<a class="opt" style="display:flex;align-items:center;justify-content:center;text-decoration:none;color:var(--txt)" href="${esc(lien)}" target="_blank" rel="noopener">Ouvrir ${esc(nom)}</a>`).join('')}</div>` : '')
    + (prefs.formSoldes ? formSoldes : `<button class="btn dash" style="margin-top:8px" data-a="formSoldes">Mettre à jour les soldes</button>`);
  const depDetail = (cats.map(k => {
    const ouvert = prefs.cat === k.nom;
    return `<button data-a="cat" data-v="${esc(k.nom)}" aria-expanded="${ouvert}" style="width:100%;background:none;border:none;border-top:1px solid var(--line);padding:10px 0;display:flex;justify-content:space-between;font-size:14px;text-align:left"><span>${esc(k.nom)} <span style="color:var(--mute2)">${fl(ouvert)}</span></span><span style="font-weight:600">${euros(k.total)}</span></button>`
      + (ouvert ? `<div class="sub2">${k.lignes.length ? k.lignes.map(d => `<div class="row" style="padding:8px 0;font-size:13px"><span style="display:flex;flex-direction:column;gap:2px"><span>${esc(d.note || d.categorie)}</span><span style="font-size:11px;color:var(--mute2)">${esc(jourMois(d.date))} · sorti de ${esc(nomCompte(d.compteId))}${d.reprise ? '' : ' · noté sur le téléphone'}</span></span><span style="font-weight:600">${euros(d.montant)}</span></div>`).join('') : '<p class="small" style="padding:8px 0">Le détail arrive au point finances du lundi.</p>'}</div>` : '');
  }).join('') || '<p class="small" style="padding:8px 0">Pas encore de chiffres ce mois-ci : ils arrivent au point finances du lundi.</p>')
    + (prefs.formDepense ? `<form data-form="depense" style="margin-top:8px;border:1px solid #3a3360;border-radius:16px;padding:14px"><label>Montant<input name="montant" inputmode="decimal" required placeholder="0,00 €"></label><label>Note (facultatif)<input name="note" placeholder="ex. supermarché"></label><div class="grid2"><label>Catégorie<select name="categorie">${(state.finances.listeCategories.length ? state.finances.listeCategories : ['Alimentation', 'Essence', 'Autres']).map(n => `<option>${esc(n)}</option>`).join('')}</select></label><label>Compte<select name="compteId"><option value="">—</option>${cour.map(x => `<option value="${esc(x.id)}">${esc(x.banque)}</option>`).join('')}</select></label></div><button class="btn">Enregistrer</button></form>` : `<button class="btn dash" style="margin-top:8px" data-a="formDepense">+ Noter une dépense</button>`);
  const venDetail = ventes.map(v => `<div class="line" style="align-items:center"><span style="display:flex;flex-direction:column;gap:2px"><span>${esc(v.objet)}</span><span class="small" style="color:var(--mute)">${esc(v.ou)}</span></span><span style="display:flex;flex-direction:column;align-items:flex-end;gap:3px"><span style="font-weight:600">${esc(v.prix)}</span><span class="badge ${BADGE[v.statut] || ''}">${esc(v.statut)}</span></span></div>`).join('') || '<p class="small">Aucune vente suivie.</p>';
  const budDetail = state.budgetDepart.map(b => `<div class="line"><span style="color:var(--txt2)">${esc(b.poste)}</span><span>${euros(b.prevu)}${b.reel != null ? ` · payé ${euros(b.reel)}` : ''}</span></div>`).join('') || '<p class="small">Pas encore de budget.</p>';

  return `<header style="display:flex;flex-direction:column;gap:4px"><p class="sub">${esc(moisAnnee(today))}${dateSoldes ? ` · soldes du ${esc(jourMois(dateSoldes))}` : ''}</p><h1>Finances</h1></header>
  <section class="carrot" style="padding:0;gap:0"><button data-a="section" data-id="eco" aria-expanded="${!!o.eco}" style="width:100%;background:none;border:none;text-align:left;padding:20px;display:flex;flex-direction:column;gap:10px">
    <span class="row" style="width:100%"><span class="goal" style="margin:0;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--acc2)">Économies</span><span style="color:var(--mute)">${fl(o.eco)}</span></span>
    <span class="row" style="width:100%;align-items:baseline"><span style="font-size:32px;font-weight:700">${euros(c.epargne.montant ?? epargneTotale(state))}</span><span style="font-size:13px;color:var(--txt2)">${c.epargne.objectif ? `sur ${euros(c.epargne.objectif)}` : ''}</span></span>
    <span class="bar" style="display:block;width:100%;height:14px"><span class="fill violet" style="display:block;width:${c.epargne.pct}%"></span></span>
    <span class="row small" style="width:100%;color:var(--mute)"><span>${esc(eco.map(x => x.nom).join(' · ') || 'Comptes épargne')}</span><span style="color:var(--acc2)">${c.epargne.gainMois ? `${c.epargne.gainMois > 0 ? '+' : ''}${euros(c.epargne.gainMois)} ce mois-ci` : ''}</span></span></button>
    ${o.eco ? `<div class="acc" style="border:none;background:none"><div class="in" style="padding:0 20px 18px">${ecoDetail}</div></div>` : ''}</section>
  ${section('cpt', !!o.cpt, `<span class="row" style="width:100%"><span style="display:flex;flex-direction:column;gap:3px"><span style="font-size:15px;font-weight:600">Comptes courants</span><span class="small" style="color:var(--mute)">${esc(cour.map(x => x.banque).join(' · ') || '—')}</span></span><span class="row" style="gap:10px"><span style="font-size:17px;font-weight:600">${euros(somme(cour))}</span><span style="color:var(--mute2)">${fl(o.cpt)}</span></span></span>`, coursDetail)}
  ${section('dep', !!o.dep, `<span class="row" style="width:100%"><span style="display:flex;flex-direction:column;gap:3px"><span style="font-size:15px;font-weight:600">Dépenses du mois</span><span class="small" style="color:var(--mute)">${fin.reste != null ? `Reste ${euros(fin.reste)}${fin.revenus != null ? ` sur ${euros(fin.revenus)} de revenus` : ''}` : 'Reste : au point finances du lundi'}</span></span><span class="row" style="gap:10px"><span style="font-size:17px;font-weight:600">${euros(totalMois)}</span><span style="color:var(--mute2)">${fl(o.dep)}</span></span></span>${budgetMois ? `<span class="bar thin" style="display:block;width:100%"><span class="fill flat" style="display:block;width:${Math.min(100, Math.round(totalMois / budgetMois * 100))}%"></span></span>` : ''}`, depDetail)}
  ${section('ven', !!o.ven, `<span class="row" style="width:100%"><span style="display:flex;flex-direction:column;gap:3px"><span style="font-size:15px;font-weight:600">Ventes</span><span class="small" style="color:var(--mute)">${enLigne} en ligne · ${ventes.length - enLigne - vendues.length} à venir · ${euros(encaisse)} encaissé</span></span><span style="color:var(--mute2)">${fl(o.ven)}</span></span>`, venDetail)}
  ${section('bud', !!o.bud, `<span class="row" style="width:100%"><span style="display:flex;flex-direction:column;gap:3px"><span style="font-size:15px;font-weight:600">Budget du départ</span><span class="small" style="color:var(--mute)">Prévu</span></span><span class="row" style="gap:10px"><span style="font-size:17px;font-weight:600">${euros(prevu)}</span><span style="color:var(--mute2)">${fl(o.bud)}</span></span></span>`, budDetail)}
  <p class="small" style="text-align:center">Pas de lien direct avec les banques : les soldes viennent de toi ou du point finances du lundi.</p>`;
}
