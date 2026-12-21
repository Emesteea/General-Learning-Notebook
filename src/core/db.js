const NAME = 'general-learning-notebook-local';
const VERSION = 1;
const STORES = ['challenges', 'entries', 'sessions', 'assets', 'settings', 'imports'];
let dbPromise;
function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: name === 'settings' ? 'key' : 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open local storage.'));
    request.onblocked = () => reject(new Error('Close other General Learning App tabs and retry.'));
  });
  return dbPromise;
}
function done(tx) { return new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(tx.error || new Error('Storage operation failed.')); }); }
export async function getAll(name) { const db = await openDb(); const tx = db.transaction(name, 'readonly'); const result = await new Promise((resolve, reject) => { const req = tx.objectStore(name).getAll(); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); return result; }
export async function put(name, value) { const db = await openDb(); const tx = db.transaction(name, 'readwrite'); const completion = done(tx); tx.objectStore(name).put(value); await completion; }
export async function putMany(map) { const db = await openDb(); const tx = db.transaction(Object.keys(map), 'readwrite'); const completion = done(tx); for (const [name, rows] of Object.entries(map)) for (const row of rows) tx.objectStore(name).put(row); await completion; }
export async function remove(name, id) { const db = await openDb(); const tx = db.transaction(name, 'readwrite'); const completion = done(tx); tx.objectStore(name).delete(id); await completion; }
export async function replaceAll(data) { const db = await openDb(); const tx = db.transaction(STORES, 'readwrite'); const completion = done(tx); for (const name of STORES) { const store = tx.objectStore(name); store.clear(); for (const row of (data[name] || [])) store.put(row); } await completion; }
export async function getSetting(key) { const db = await openDb(); const tx = db.transaction('settings', 'readonly'); const req = tx.objectStore('settings').get(key); return new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result?.value); req.onerror = () => reject(req.error); }); }
export const STORE_NAMES = STORES;
