// Almacén sobre IndexedDB: todos los datos viven en el dispositivo, así que la app funciona sin conexión.
// Cada colección (recursos, animales, cultivos, tareas, movimientos) guarda objetos con un campo `id`.
const DB_NAME = 'ranchito';
const VERSION = 2; // 2: colección «comidas»
export const COLLECTIONS = ['recursos', 'movimientos', 'animales', 'comidas', 'cultivos', 'tareas'];

let db = null;
// Si el navegador no deja usar IndexedDB (modo privado, vista incrustada), los datos viven solo en memoria
let mem = null;
export const isMemoryOnly = () => !!mem;
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export async function openStore() {
  try {
    return await openIDB();
  } catch (e) {
    mem = Object.fromEntries([...COLLECTIONS, 'ajustes'].map(c => [c, new Map()]));
    return null;
  }
}

async function openIDB() {
  const r = indexedDB.open(DB_NAME, VERSION);
  r.onupgradeneeded = () => {
    const d = r.result;
    for (const c of COLLECTIONS) if (!d.objectStoreNames.contains(c)) d.createObjectStore(c, { keyPath: 'id' });
    if (!d.objectStoreNames.contains('ajustes')) d.createObjectStore('ajustes');
  };
  r.onblocked = () => console.warn('Ranchito está abierto en otra pestaña con una versión anterior');
  db = await req(r);
  // Si otra pestaña abre una versión nueva, esta suelta la base de datos y se recarga
  db.onversionchange = () => { db.close(); location.reload(); };
  // Pide al navegador que no borre los datos aunque falte espacio
  navigator.storage?.persist?.().catch(() => {});
  return db;
}

const os = (name, mode = 'readonly') => db.transaction(name, mode).objectStore(name);
const done = tx => new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error); });

export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export const all = async name => mem ? [...mem[name].values()].map(clone) : req(os(name).getAll());
export const get = async (name, id) => mem ? clone(mem[name].get(id)) : req(os(name).get(id));
const clone = o => o === undefined ? undefined : structuredClone(o);
export async function put(name, item) {
  const now = new Date().toISOString();
  const obj = { ...item, id: item.id || newId(), creado: item.creado || now, actualizado: now };
  if (mem) { mem[name].set(obj.id, clone(obj)); return obj; }
  const s = os(name, 'readwrite');
  s.put(obj);
  await done(s.transaction);
  return obj;
}
export async function remove(name, id) {
  if (mem) { mem[name].delete(id); return; }
  const s = os(name, 'readwrite');
  s.delete(id);
  await done(s.transaction);
}
export const count = async name => mem ? mem[name].size : req(os(name).count());

export const getSetting = async key => mem ? mem.ajustes.get(key) : req(os('ajustes').get(key));
export async function setSetting(key, value) {
  if (mem) { mem.ajustes.set(key, value); return; }
  const s = os('ajustes', 'readwrite');
  s.put(value, key);
  await done(s.transaction);
}

// Vacía una colección entera
export async function clear(name) {
  if (mem) { mem[name].clear(); return; }
  const s = os(name, 'readwrite');
  s.clear();
  await done(s.transaction);
}

// Copia de todo (o de unas colecciones), tal cual está guardado
export async function volcar(cols = COLLECTIONS) {
  return Object.fromEntries(await Promise.all(cols.map(async c => [c, await all(c)])));
}

// Sustituye las colecciones indicadas por las de la copia, sin tocar sus fechas
export async function restaurar(datos) {
  const cols = COLLECTIONS.filter(c => Array.isArray(datos[c]));
  if (mem) {
    for (const c of cols) mem[c] = new Map(datos[c].filter(o => o?.id).map(o => [o.id, clone(o)]));
    return;
  }
  const tx = db.transaction(cols, 'readwrite');
  for (const c of cols) {
    const s = tx.objectStore(c);
    s.clear();
    for (const o of datos[c]) if (o?.id) s.put(o);
  }
  await done(tx);
}
