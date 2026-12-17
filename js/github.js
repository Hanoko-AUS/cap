// Lecture et écriture de etat.json via l'API GitHub « contents ».
import { normalize } from './state.js';

export class AuthError extends Error {}
export class ConflictError extends Error {}
export class NetworkError extends Error {}
export class HttpError extends Error {}

export function encodeB64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function decodeB64(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

const url = c => `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path.split('/').map(encodeURIComponent).join('/')}`;
const headers = c => ({ Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });

export const DELAI = 15000;

async function call(fetchFn, u, opts, delai = DELAI) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), delai);
  let r;
  try { r = await fetchFn(u, { ...opts, signal: ctrl.signal }); } catch (e) { throw new NetworkError(e?.message || 'réseau'); } finally { clearTimeout(t); }
  if (r.status === 401 || r.status === 403) throw new AuthError(String(r.status));
  return r;
}

export async function readRemote(cfg, fetchFn = fetch, delai = DELAI) {
  const r = await call(fetchFn, `${url(cfg)}?ref=${encodeURIComponent(cfg.branch)}`, { headers: headers(cfg), cache: 'no-store' }, delai);
  if (r.status === 404) {
    // 404 aussi quand la clé ne voit pas le dépôt : on vérifie le dépôt avant de créer quoi que ce soit.
    const d = await call(fetchFn, `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`, { headers: headers(cfg), cache: 'no-store' }, delai);
    if (!d.ok) throw new AuthError('dépôt introuvable');
    return { state: null, sha: null };
  }
  if (!r.ok) throw new HttpError(String(r.status));
  const body = await r.json();
  return { state: normalize(JSON.parse(decodeB64(body.content))), sha: body.sha };
}

export async function writeRemote(cfg, state, sha, fetchFn = fetch, delai = DELAI) {
  const body = { message: 'Cap : mise à jour depuis le téléphone', content: encodeB64(JSON.stringify(state, null, 1) + '\n'), branch: cfg.branch };
  if (sha) body.sha = sha;
  const texte = JSON.stringify(body);
  // keepalive : l'envoi continue si l'appli se ferme (limité à 64 Ko par le navigateur).
  const r = await call(fetchFn, url(cfg), { method: 'PUT', headers: { ...headers(cfg), 'Content-Type': 'application/json' }, body: texte, keepalive: texte.length < 60000 }, delai);
  if (r.status === 409 || r.status === 422) throw new ConflictError(String(r.status));
  if (!r.ok) throw new HttpError(String(r.status));
  return (await r.json()).content.sha;
}
