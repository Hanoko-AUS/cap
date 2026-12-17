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

async function call(fetchFn, u, opts) {
  let r;
  try { r = await fetchFn(u, opts); } catch (e) { throw new NetworkError(e?.message || 'réseau'); }
  if (r.status === 401 || r.status === 403) throw new AuthError(String(r.status));
  return r;
}

export async function readRemote(cfg, fetchFn = fetch) {
  const r = await call(fetchFn, `${url(cfg)}?ref=${encodeURIComponent(cfg.branch)}`, { headers: headers(cfg), cache: 'no-store' });
  if (r.status === 404) return { state: null, sha: null };
  if (!r.ok) throw new HttpError(String(r.status));
  const body = await r.json();
  return { state: normalize(JSON.parse(decodeB64(body.content))), sha: body.sha };
}

export async function writeRemote(cfg, state, sha, fetchFn = fetch) {
  const body = { message: 'Cap : mise à jour depuis le téléphone', content: encodeB64(JSON.stringify(state, null, 2) + '\n'), branch: cfg.branch };
  if (sha) body.sha = sha;
  const r = await call(fetchFn, url(cfg), { method: 'PUT', headers: { ...headers(cfg), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) throw new ConflictError(String(r.status));
  if (!r.ok) throw new HttpError(String(r.status));
  return (await r.json()).content.sha;
}
