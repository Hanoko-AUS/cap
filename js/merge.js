// Fusion de deux états : champ par champ, la modification la plus récente gagne ;
// à égalité, b (le distant) gagne. Rien n'est jamais retiré d'une liste.
import { EPOCH, LISTS, normalize } from './state.js';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// Date de modification d'un champ de premier niveau (y compris « champ.sous-champ »).
function fieldTime(m, k) {
  let t = m[k] || EPOCH;
  for (const [key, v] of Object.entries(m)) if (key.startsWith(k + '.') && v > t) t = v;
  return t;
}

export function mergeObj(a, b) {
  if (!a) return structuredClone(b);
  if (!b) return structuredClone(a);
  const ma = a._m || {}, mb = b._m || {};
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (k === '_m') continue;
    if (!(k in b)) { out[k] = structuredClone(a[k]); continue; }
    if (!(k in a)) { out[k] = structuredClone(b[k]); continue; }
    out[k] = structuredClone(fieldTime(ma, k) > fieldTime(mb, k) ? a[k] : b[k]);
  }
  const m = {};
  for (const k of new Set([...Object.keys(ma), ...Object.keys(mb)])) m[k] = (ma[k] || EPOCH) > (mb[k] || EPOCH) ? ma[k] : mb[k];
  out._m = m;
  return out;
}

function mergeList(la, lb) {
  const byId = new Map();
  for (const x of la) byId.set(x.id, x);
  const out = [];
  const seen = new Set();
  for (const y of lb) { out.push(mergeObj(byId.get(y.id), y)); seen.add(y.id); }
  for (const x of la) if (!seen.has(x.id)) out.push(structuredClone(x));
  return out;
}

function mergeByKey(a, b, fn) {
  const out = {};
  for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) out[k] = fn(a?.[k], b?.[k]);
  return out;
}

const mergeCheck = (x, y) => (!x ? structuredClone(y) : !y ? structuredClone(x) : (x.m > y.m ? structuredClone(x) : structuredClone(y)));

export function mergeStates(aRaw, bRaw) {
  const a = normalize(aRaw), b = normalize(bRaw);
  const s = structuredClone(b);
  for (const k of Object.keys(a)) if (!(k in s)) s[k] = structuredClone(a[k]);
  for (const k of ['carotte', 'liens', 'jour', 'evenements', 'reglagesSante', 'finances']) s[k] = mergeObj(a[k], b[k]);
  for (const k of LISTS) s[k] = mergeList(a[k], b[k]);
  s.quotidienJours = mergeByKey(a.quotidienJours, b.quotidienJours, (x, y) => mergeByKey(x, y, mergeCheck));
  s.sante = mergeByKey(a.sante, b.sante, mergeObj);
  const { jours: ja, mots: wa, ...ra } = a.anglais;
  const { jours: jb, mots: wb, ...rb } = b.anglais;
  s.anglais = { ...mergeObj(ra, rb), jours: mergeByKey(ja, jb, mergeObj), mots: mergeList(wa, wb) };
  return s;
}
