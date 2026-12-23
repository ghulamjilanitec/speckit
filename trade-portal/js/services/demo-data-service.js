import { APP_CONFIG } from '../config/app.config.js';
import { uid } from '../utils/id.js';

/**
 * Local demo persistence adapter. Implements the DataService contract with
 * fictional seeded data stored in browser localStorage (or in-memory in Node).
 * Never mix demo data with live Firestore data.
 */
function browserStorage() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function' && typeof localStorage.setItem === 'function') {
      return localStorage;
    }
  } catch (_) { /* Node without --localstorage-file */ }
  return null;
}
const nativeStorage = browserStorage();
export const demoStorage = nativeStorage || (() => {
  const map = new Map();
  return { getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k) };
})();
const storage = demoStorage;

let seedPromise = null;
let state = null;

export function currentActorId() {
  try { return JSON.parse(storage.getItem(APP_CONFIG.demoSessionKey) || 'null')?.userId || 'system'; }
  catch (_) { return 'system'; }
}

function now() { return new Date().toISOString(); }

function readState() {
  if (state) return state;
  const raw = storage.getItem(APP_CONFIG.demoStorageKey);
  if (raw) {
    try { state = JSON.parse(raw); return state; }
    catch (_) { /* corrupt state: re-seed */ }
  }
  state = emptyState();
  return state;
}
function emptyState() {
  const s = {};
  for (const c of APP_CONFIG.firestoreCollections) s[c] = [];
  return s;
}
function persist() {
  if (nativeStorage) {
    storage.setItem(APP_CONFIG.demoStorageKey, JSON.stringify(state));
  }
}

export async function loadDemoSeed() {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const url = new URL('../../firebase/seed/demo-seed.json', import.meta.url);
        const res = await fetch(url);
        if (res.ok) return await res.json();
      } catch (_) { /* fallback below (e.g. Node test environment) */ }
      const { _notice, ...collections } = emptyState();
      return collections;
    })();
  }
  return seedPromise;
}

export function hasDemoState() { return Boolean(state); }
export async function ensureDemoData() {
  if (state || storage.getItem(APP_CONFIG.demoStorageKey)) { readState(); return; }
  const seed = await loadDemoSeed();
  setDemoSeed(seed);
}

export function setDemoSeed(seed) {
  const next = emptyState();
  for (const c of APP_CONFIG.firestoreCollections) {
    next[c] = Array.isArray(seed[c]) ? seed[c].map(r => ({ ...r })) : [];
  }
  state = next;
  persist();
}

export function resetDemoData() { storage.removeItem(APP_CONFIG.demoStorageKey); state = null; }

function matches(record, query = {}) {
  const filters = query.filters || [];
  for (const f of filters) {
    const v = record[f.field];
    switch (f.op || '==') {
      case '==': if (v != f.value) return false; break;
      case '!=': if (v == f.value) return false; break;
      case '>': if (!(v > f.value)) return false; break;
      case '>=': if (!(v >= f.value)) return false; break;
      case '<': if (!(v < f.value)) return false; break;
      case '<=': if (!(v <= f.value)) return false; break;
      case 'in': if (!Array.isArray(f.value) || !f.value.includes(v)) return false; break;
      case 'contains': if (!String(v ?? '').toLowerCase().includes(String(f.value ?? '').toLowerCase())) return false; break;
      case 'startsWith': if (!String(v ?? '').toLowerCase().startsWith(String(f.value ?? '').toLowerCase())) return false; break;
      default: return false;
    }
  }
  return true;
}

export const DemoDataService = {
  async create(collection, data, options = {}) {
    const db = readState();
    if (!db[collection]) db[collection] = [];
    const ts = now();
    const actor = options.actorId || currentActorId();
    const record = {
      ...data,
      id: data.id || uid(collection.slice(0, 3)),
      createdAt: data.createdAt || ts,
      createdBy: data.createdBy || actor,
      updatedAt: data.updatedAt || ts,
      updatedBy: data.updatedBy || actor
    };
    db[collection].push(record);
    persist();
    return { ...record };
  },
  async getById(collection, id) {
    const record = readState()[collection]?.find(r => r.id === id);
    return record ? { ...record } : null;
  },
  async update(collection, id, patch, options = {}) {
    const db = readState();
    const index = db[collection]?.findIndex(r => r.id === id) ?? -1;
    if (index < 0) { const err = new Error('Record not found'); err.code = 'NOT_FOUND'; throw err; }
    const updated = {
      ...db[collection][index], ...patch, id,
      updatedAt: now(),
      updatedBy: options.actorId || currentActorId()
    };
    db[collection][index] = updated;
    persist();
    return { ...updated };
  },
  async delete(collection, id) {
    const db = readState();
    db[collection] = (db[collection] || []).filter(r => r.id !== id);
    persist();
  },
  async list(collection, query = {}) {
    let items = (readState()[collection] || []).filter(r => matches(r, query));
    if (query.sort && query.sort.length) {
      for (const s of [...query.sort].reverse()) {
        items.sort((a, b) => {
          const av = a[s.field] ?? '', bv = b[s.field] ?? '';
          const cmp = av < bv ? -1 : av > bv ? 1 : 0;
          return s.dir === 'desc' ? -cmp : cmp;
        });
      }
    }
    const total = items.length;
    const offset = Number(query.cursor || 0);
    const limit = Number(query.limit || total || 50);
    const sliced = items.slice(offset, offset + limit);
    return { items: sliced.map(r => ({ ...r })), total, nextCursor: offset + limit < total ? offset + limit : null };
  },
  async queryAll(collection, filters = []) {
    return ((readState()[collection] || []).filter(r => matches(r, { filters }))).map(r => ({ ...r }));
  },
  async count(collection, filters = []) {
    return this.queryAll(collection, filters).length;
  }
};
