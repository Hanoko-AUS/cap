// Synchronisation regroupée : au plus une écriture toutes les 5 minutes (sauf à la fermeture).
import { mergeStates } from './merge.js';
import { normalize } from './state.js';
import { readRemote, writeRemote, AuthError, ConflictError, NetworkError, DELAI } from './github.js';

export const INTERVALLE = 5 * 60000;

// JSON aux clés triées : compare deux états sans dépendre de l'ordre des clés.
export const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(c => [c, x[c]])) : x));

export function createSyncer({ store, fetchFn = (...a) => fetch(...a), nowFn = Date.now, setTimeoutFn = setTimeout, onChange = () => {}, delai = DELAI }) {
  let enCours = null, prevu = null, encore = false, forceSuivante = false;

  async function passe(force) {
    const { config, meta } = store.load();
    if (!config.token || !config.owner || !config.repo) { store.saveMeta({ statut: 'sans_cle' }); return; }
    try {
      for (let essai = 0; essai < 2; essai++) {
        const { state: distant, sha } = await readRemote(config, fetchFn, delai);
        // Relire le local APRÈS la lecture distante : rien de ce qui a été fait entre-temps n'est perdu.
        const avant = store.load().state;
        const fusion = distant ? mergeStates(avant, distant) : normalize(avant);
        if (canon(fusion) !== canon(avant)) { store.saveState(fusion, { dirty: false }); onChange(fusion); }
        const aEcrire = !distant || canon(normalize(distant)) !== canon(fusion);
        if (!aEcrire) { store.saveMeta({ dirty: false, statut: 'ok', lastSync: nowFn() }); return; }
        const now = nowFn();
        if (!force && meta.lastPush != null && now - meta.lastPush < INTERVALLE) {
          const at = meta.lastPush + INTERVALLE;
          store.saveMeta({ dirty: true, statut: 'attente', lastSync: now });
          if (prevu !== at) { prevu = at; setTimeoutFn(() => { prevu = null; return syncNow(); }, at - now); }
          return;
        }
        try {
          await writeRemote(config, fusion, sha, fetchFn, delai);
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

  // Une seule passe à la fois ; une demande pendant une passe en relance une autre juste après.
  function syncNow({ force = false } = {}) {
    if (enCours) { encore = true; forceSuivante ||= force; return enCours; }
    enCours = (async () => {
      let f = force;
      do { encore = false; await passe(f); f = forceSuivante; forceSuivante = false; } while (encore);
    })().finally(() => { enCours = null; });
    return enCours;
  }

  return { syncNow, schedule: () => { syncNow(); } };
}
