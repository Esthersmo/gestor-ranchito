// Almacén sobre IndexedDB: todos los datos viven en el dispositivo, así que la app funciona sin conexión.
// Cada colección (recursos, animales, cultivos, tareas, movimientos) guarda objetos con un campo `id`.
const DB_NAME = 'ranchito';
const VERSION = 1;
export const COLLECTIONS = ['recursos', 'movimientos', 'animales', 'cultivos', 'tareas'];

let db = null;
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export async function openStore() {
  const r = indexedDB.open(DB_NAME, VERSION);
  r.onupgradeneeded = () => {
    const d = r.result;
    for (const c of COLLECTIONS) if (!d.objectStoreNames.contains(c)) d.createObjectStore(c, { keyPath: 'id' });
    if (!d.objectStoreNames.contains('ajustes')) d.createObjectStore('ajustes');
  };
  db = await req(r);
  // Pide al navegador que no borre los datos aunque falte espacio
  navigator.storage?.persist?.().catch(() => {});
  return db;
}

const os = (name, mode = 'readonly') => db.transaction(name, mode).objectStore(name);
const done = tx => new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error); });

export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export const all = name => req(os(name).getAll());
export const get = (name, id) => req(os(name).get(id));
export async function put(name, item) {
  const now = new Date().toISOString();
  const obj = { ...item, id: item.id || newId(), creado: item.creado || now, actualizado: now };
  const s = os(name, 'readwrite');
  s.put(obj);
  await done(s.transaction);
  return obj;
}
export async function remove(name, id) {
  const s = os(name, 'readwrite');
  s.delete(id);
  await done(s.transaction);
}
export const count = name => req(os(name).count());

export const getSetting = key => req(os('ajustes').get(key));
export async function setSetting(key, value) {
  const s = os('ajustes', 'readwrite');
  s.put(value, key);
  await done(s.transaction);
}
