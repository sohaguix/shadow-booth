// Storage: IndexedDB for clips, files and takes; localStorage for preferences. Nothing is sent anywhere.
// The database name and version match the first release, so existing takes carry over.
const STORES = ['items', 'files', 'takes'];
const mem = Object.fromEntries(STORES.map(n => [n, new Map()]));
let dbp = null, ok = true;
function open() {
  dbp ||= new Promise(res => {
    try {
      const r = indexedDB.open('shadow-booth', 1);
      r.onupgradeneeded = () => { for (const n of STORES) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => { ok = false; res(null); };
    } catch { ok = false; res(null); }
  });
  return dbp;
}
const wrap = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function os(name, mode) { const db = await open(); return db ? db.transaction(name, mode).objectStore(name) : null; }
export const Store = {
  get persistent() { return ok; },
  async all(name) { const s = await os(name, 'readonly'); return s ? wrap(s.getAll()) : [...mem[name].values()]; },
  async put(name, v) { const s = await os(name, 'readwrite'); if (!s) { mem[name].set(v.id, v); return; } await wrap(s.put(v)); },
  async del(name, id) { const s = await os(name, 'readwrite'); if (!s) { mem[name].delete(id); return; } await wrap(s.delete(id)); },
  async clear(name) { const s = await os(name, 'readwrite'); if (!s) { mem[name].clear(); return; } await wrap(s.clear()); },
};
export const Prefs = {
  get(k, d) { try { const v = localStorage.getItem('sb:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sb:' + k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
