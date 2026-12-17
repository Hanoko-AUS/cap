// Stockage local (localStorage) : état, réglages de connexion, méta de synchro.
import { normalize } from './state.js';

const K = { state: 'cap.etat', config: 'cap.config', meta: 'cap.meta' };
const DEF_CONFIG = { token: '', owner: '', repo: '', path: 'appli/donnees/etat.json', branch: 'main' };
const DEF_META = { dirty: false, lastPush: null, lastSync: null, statut: 'sans_cle' };

function read(storage, k) {
  try { const v = storage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; }
}

export function createStore(storage = globalThis.localStorage) {
  return {
    load() {
      return {
        state: normalize(read(storage, K.state)),
        config: { ...DEF_CONFIG, ...(read(storage, K.config) || {}) },
        meta: { ...DEF_META, ...(read(storage, K.meta) || {}) },
      };
    },
    // dirty : vrai pour un changement fait sur le téléphone (par défaut).
    saveState(state, { dirty = true } = {}) {
      storage.setItem(K.state, JSON.stringify(state));
      if (dirty) this.saveMeta({ dirty: true });
    },
    saveConfig(cfg) { storage.setItem(K.config, JSON.stringify({ ...this.load().config, ...cfg })); },
    saveMeta(patch) { storage.setItem(K.meta, JSON.stringify({ ...this.load().meta, ...patch })); },
    getPref(k, def) { const v = read(storage, 'cap.pref.' + k); return v ?? def; },
    setPref(k, v) { storage.setItem('cap.pref.' + k, JSON.stringify(v)); },
  };
}
