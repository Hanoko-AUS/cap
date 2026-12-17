// Synchronisation regroupée : au plus une écriture toutes les 5 minutes.
import { mergeStates } from './merge.js';
import { normalize } from './state.js';
import { readRemote, writeRemote, AuthError, ConflictError, NetworkError } from './github.js';

export const INTERVALLE = 5 * 60000;

// JSON aux clés triées : compare deux états sans dépendre de l'ordre des clés.
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(c => [c, x[c]])) : x));

export function createSyncer({ store, fetchFn = (...a) => fetch(...a), nowFn = Date.now, setTimeoutFn = setTimeout, onChange = () => {} }) {
  let enCours = null, prevu = null;

  async function passe() {
    const { state: local, config, meta } = store.load();
    if (!config.token || !config.owner || !config.repo) { store.saveMeta({ statut: 'sans_cle' }); return; }
    try {
      for (let essai = 0; essai < 2; essai++) {
        const { state: distant, sha } = await readRemote(config, fetchFn);
        const fusion = distant ? mergeStates(local, distant) : normalize(local);
        store.saveState(fusion, { dirty: false });
        onChange(fusion);
        const aEcrire = !distant || canon(normalize(distant)) !== canon(fusion);
        if (!aEcrire) { store.saveMeta({ dirty: false, statut: 'ok', lastSync: nowFn() }); return; }
        const now = nowFn();
        if (meta.lastPush != null && now - meta.lastPush < INTERVALLE) {
          const at = meta.lastPush + INTERVALLE;
          store.saveMeta({ dirty: true, statut: 'attente', lastSync: now });
          if (prevu !== at) { prevu = at; setTimeoutFn(() => { prevu = null; return syncNow(); }, at - now); }
          return;
        }
        try {
          await writeRemote(config, fusion, sha, fetchFn);
          store.saveMeta({ dirty: false, statut: 'ok', lastPush: now, lastSync: now });
          return;
        } catch (e) {
          if (!(e instanceof ConflictError) || essai === 1) throw e;
        }
      }
    } catch (e) {
      if (e instanceof AuthError) store.saveMeta({ statut: 'cle' });
      else if (e instanceof NetworkError) store.saveMeta({ statut: 'hors_ligne', dirty: true });
      else store.saveMeta({ statut: 'erreur', dirty: true });
    }
  }

  function syncNow() {
    if (!enCours) enCours = passe().finally(() => { enCours = null; });
    return enCours;
  }

  return { syncNow, schedule: () => syncNow() };
}
