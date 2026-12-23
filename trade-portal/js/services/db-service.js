import { DemoDataService, ensureDemoData } from './demo-data-service.js';
import { toIso } from '../utils/formatters.js';

const CDN = 'https://www.gstatic.com/firebasejs/11.6.0';
let live = null;

// Optional local config: gitignored firebase.config.js overrides the placeholder example.
const runtimeConfig = await (async () => {
  try { return await import('../config/firebase.config.js'); }
  catch (_) { return import('../config/firebase.config.example.js'); }
})();
const FIREBASE_CONFIG = runtimeConfig.FIREBASE_CONFIG;
const FIREBASE_READY = runtimeConfig.FIREBASE_READY;

export function isDemoMode() {
  try {
    return !FIREBASE_READY || !FIREBASE_CONFIG || !FIREBASE_CONFIG.apiKey ||
      String(FIREBASE_CONFIG.apiKey).startsWith('YOUR_');
  } catch (_) {
    return true;
  }
}

export async function getLiveFirebase() {
  if (live) return live;
  if (isDemoMode()) return null;
  const [{ initializeApp }, auth, firestore, storage] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-auth.js`),
    import(`${CDN}/firebase-firestore.js`),
    import(`${CDN}/firebase-storage.js`)
  ]);
  const app = initializeApp(FIREBASE_CONFIG);
  live = {
    app,
    auth: auth.getAuth(app),
    db: firestore.getFirestore(app),
    storage: storage.getStorage(app),
    firestore: firestore,
    storageSdk: storage
  };
  return live;
}

function firestoreDoc(data) {
  const out = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (v === undefined) continue;
    out[k] = (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) ? toIso(v) : v;
  }
  return out;
}
function toRecord(snap) {
  const data = snap.data() || {};
  const out = { id: snap.id };
  for (const [k, v] of Object.entries(data)) {
    out[k] = v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v;
  }
  return out;
}
function applyFilters(ref, filters = [], firestore) {
  for (const f of filters) {
    if (['contains', 'startsWith'].includes(f.op || '==')) continue; // filter in memory for text search
    const op = f.op || '==';
    if (!['==', '!=', '>', '>=', '<', '<='].includes(op)) continue;
    ref = firestore.query(ref, firestore.where(f.field, op, f.value));
  }
  return ref;
}

/** DataService adapter: local demo data or Firestore */
export const DataService = {
  async ready() {
    if (isDemoMode()) await ensureDemoData();
    else await getLiveFirebase();
    return this;
  },
  async create(collection, data, options) {
    if (isDemoMode()) return DemoDataService.create(collection, data, options);
    const { db, firestore } = await getLiveFirebase();
    const ts = firestore.serverTimestamp();
    const { id, ...rest } = data || {};
    const record = { ...firestoreDoc(rest), createdAt: ts, updatedAt: ts };
    let ref;
    if (id) {
      ref = firestore.doc(db, collection, id);
      await firestore.setDoc(ref, record);
    } else {
      ref = await firestore.addDoc(firestore.collection(db, collection), record);
    }
    return { ...data, id: ref.id };
  },
  async getById(collection, id) {
    if (isDemoMode()) return DemoDataService.getById(collection, id);
    const { db, firestore } = await getLiveFirebase();
    const snap = await firestore.getDoc(firestore.doc(db, collection, id));
    return snap.exists() ? toRecord(snap) : null;
  },
  async update(collection, id, patch, options) {
    if (isDemoMode()) return DemoDataService.update(collection, id, patch, options);
    const { db, firestore } = await getLiveFirebase();
    await firestore.updateDoc(firestore.doc(db, collection, id), { ...firestoreDoc(patch), updatedAt: firestore.serverTimestamp() });
    return this.getById(collection, id);
  },
  async delete(collection, id) {
    if (isDemoMode()) return DemoDataService.delete(collection, id);
    const { db, firestore } = await getLiveFirebase();
    await firestore.deleteDoc(firestore.doc(db, collection, id));
  },
  async queryAll(collection, filters = []) {
    if (isDemoMode()) return DemoDataService.queryAll(collection, filters);
    const { db, firestore } = await getLiveFirebase();
    const ref = applyFilters(firestore.collection(db, collection), filters, firestore);
    const snap = await firestore.getDocs(ref);
    let items = snap.docs.map(toRecord);
    for (const f of filters) {
      if (f.op === 'contains') items = items.filter(r => String(r[f.field] ?? '').toLowerCase().includes(String(f.value ?? '').toLowerCase()));
      if (f.op === 'startsWith') items = items.filter(r => String(r[f.field] ?? '').toLowerCase().startsWith(String(f.value ?? '').toLowerCase()));
    }
    return items;
  },
  async list(collection, query = {}) {
    if (isDemoMode()) return DemoDataService.list(collection, query);
    const items = await this.queryAll(collection, query.filters || []);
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
    const limit = Number(query.limit || 50);
    return { items: items.slice(offset, offset + limit), total, nextCursor: offset + limit < total ? offset + limit : null };
  },
  async count(collection, filters = []) {
    if (isDemoMode()) return DemoDataService.count(collection, filters);
    return (await this.queryAll(collection, filters)).length;
  }
};
