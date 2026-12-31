// Tech Rescue — IndexedDB Persistence Engine (v1)
const TRDB = (() => {
  const DB_NAME = 'TechRescueDB';
  const DB_VERSION = 1;
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        const stores = [
          'kv',          // profile, branding, dashboard, shortcuts, prefs, github
          'folders',     // custom folders & nested folders
          'files',       // uploaded files (blobs/dataUrl + metadata)
          'notes',       // personal notepad notes
          'recycle',     // deleted items (files, folders, notes, cards, shortcuts, categories)
          'activity'     // recent activity audit log
        ];
        stores.forEach(name => {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: 'id' });
          }
        });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function tx(storeName, mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(storeName, mode);
      const store = t.objectStore(storeName);
      const res = fn(store);
      t.oncomplete = () => resolve(res._result !== undefined ? res._result : res);
      t.onerror = () => reject(t.error);
    });
  }

  async function get(storeName, id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(storeName, 'readonly');
      const r = t.objectStore(storeName).get(id);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => reject(r.error);
    });
  }

  async function put(storeName, value) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(storeName, 'readwrite');
      const r = t.objectStore(storeName).put(value);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }

  async function del(storeName, id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(storeName, 'readwrite');
      const r = t.objectStore(storeName).delete(id);
      r.onsuccess = () => resolve(true);
      r.onerror = () => reject(r.error);
    });
  }

  async function getAll(storeName) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(storeName, 'readonly');
      const r = t.objectStore(storeName).getAll();
      r.onsuccess = () => resolve(r.result || []);
      r.onerror = () => reject(r.error);
    });
  }

  async function clear(storeName) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const t = db.transaction(storeName, 'readwrite');
      const r = t.objectStore(storeName).clear();
      r.onsuccess = () => resolve(true);
      r.onerror = () => reject(r.error);
    });
  }

  async function getKV(key, fallback = null) {
    const rec = await get('kv', key);
    return rec ? rec.value : fallback;
  }

  async function setKV(key, value) {
    return put('kv', { id: key, value, updatedAt: Date.now() });
  }

  return { open, get, put, del, getAll, clear, getKV, setKV };
})();
