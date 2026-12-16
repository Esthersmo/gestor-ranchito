// Utilidades de interfaz: escapar texto, números, avisos y ventanas.
import { icon } from './icons.js';
import { get, put, remove } from './store.js';
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const nf = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
export const num = n => nf.format(Number(n) || 0);
// «1 saco», «2 sacos»
const SINGULAR = { sacos: 'saco', balas: 'bala', unidades: 'unidad', sobres: 'sobre', cajas: 'caja', latas: 'lata', raciones: 'ración' };
export const uni = (n, u) => (Number(n) === 1 && SINGULAR[u]) || u;
export const cant = (n, u) => `${num(n)} ${uni(n, u)}`;
// Fecha local AAAA-MM-DD (no UTC)
export const aFecha = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const masDias = (iso, n) => { const d = aFecha(iso); d.setDate(d.getDate() + n); return hoyISO(d); };
export const entreDias = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5);
export const hoyISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Admite coma decimal («2,5»)
export const parseNum = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

export function fechaCorta(iso) {
  const d = new Date(iso), hoy = new Date();
  const mismoDia = d.toDateString() === hoy.toDateString();
  const ayer = new Date(hoy); ayer.setDate(hoy.getDate() - 1);
  const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  if (mismoDia) return `Hoy, ${hora}`;
  if (d.toDateString() === ayer.toDateString()) return `Ayer, ${hora}`;
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + `, ${hora}`;
}

// ---- Avisos breves (con acción opcional, p. ej. «Deshacer») ----
let toastTimer;
export function toast(text, actionLabel, action, ms = 4000) {
  const el = document.getElementById('toast');
  el.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = text;
  el.append(span);
  if (actionLabel) {
    const b = document.createElement('button');
    b.className = 'btn btn-small';
    b.textContent = actionLabel;
    b.onclick = () => { el.hidden = true; action(); };
    el.append(b);
  }
  el.hidden = false;
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

// ---- Ventana modal sobre <dialog> ----
// render(body) pinta el contenido; devuelve { close }.
export function openDialog(html, onReady) {
  const dlg = document.createElement('dialog');
  dlg.className = 'panel dialog';
  dlg.innerHTML = html;
  document.body.append(dlg);
  const close = () => { dlg.close(); };
  dlg.addEventListener('close', () => dlg.remove());
  // Cerrar solo al tocar fuera de la ventana (no en su margen interior)
  dlg.addEventListener('click', e => {
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  dlg.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
  addEventListener('hashchange', close); // al ir a otra sección
  dlg.addEventListener('close', () => removeEventListener('hashchange', close));
  dlg.showModal();
  onReady?.(dlg, close);
  return { dlg, close };
}

// ---- Botón «Quitar» de cada elemento ----
// El primer toque pide confirmación («¿Seguro?»); el segundo, en unos segundos, quita.
export const botonQuitar = nombre => `<button type="button" class="btn btn-small btn-ghost btn-quitar" data-act="quitar" aria-label="Quitar ${esc(nombre)}" title="Quitar">${icon('papelera', 18)}<span class="quitar-txt">Quitar</span></button>`;
export function confirmarQuitar(b) {
  if (b.dataset.sure === '1') return true;
  const txt = b.querySelector('.quitar-txt');
  b.dataset.sure = '1';
  b.classList.add('is-sure');
  txt.textContent = '¿Seguro?';
  const antes = b.getAttribute('aria-label');
  b.setAttribute('aria-label', `${antes}: pulsa otra vez para confirmar`);
  setTimeout(() => {
    if (!b.isConnected) return;
    delete b.dataset.sure;
    b.classList.remove('is-sure');
    txt.textContent = 'Quitar';
    b.setAttribute('aria-label', antes);
  }, 4000);
  return false;
}

// Quita un elemento y ofrece «Deshacer» unos segundos
export async function quitarConDeshacer(col, id, aviso, repintar) {
  const copia = await get(col, id);
  if (!copia) return;
  await remove(col, id);
  await repintar();
  toast(aviso, 'Deshacer', async () => { await put(col, copia); repintar(); }, 6000);
}
