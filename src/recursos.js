// Módulo de recursos: el granero con todo lo que se guarda, se gasta y se repone.
import { icon } from './icons.js';
import { all, get, put, remove } from './store.js';
import { esc, num, cant, uni, parseNum, fechaCorta, toast, openDialog, botonQuitar, confirmarQuitar, quitarConDeshacer } from './ui.js';

export const CATEGORIAS = [
  { id: 'pienso', nombre: 'Pienso', icono: 'recursos' },
  { id: 'blanda', nombre: 'Comida blanda', icono: 'lata' },
  { id: 'grano', nombre: 'Grano', icono: 'grano' },
  { id: 'verdura', nombre: 'Verdura y fruta', icono: 'zanahoria' },
  { id: 'suplementos', nombre: 'Suplementos', icono: 'sal' },
  { id: 'paja', nombre: 'Paja y forraje', icono: 'paja' },
  { id: 'semillas', nombre: 'Semillas', icono: 'semillas' },
  { id: 'abono', nombre: 'Abono', icono: 'abono' },
  { id: 'herramientas', nombre: 'Herramientas', icono: 'herramientas' },
  { id: 'combustible', nombre: 'Combustible', icono: 'combustible' },
  { id: 'medicinas', nombre: 'Medicinas', icono: 'medicinas' },
  { id: 'cosecha', nombre: 'Cosecha', icono: 'cesta' },
  { id: 'otros', nombre: 'Otros', icono: 'caja' },
];
const UNIDADES = ['kg', 'sacos', 'balas', 'L', 'unidades', 'latas', 'raciones', 'sobres', 'cajas', 'g'];
// Categorías que son comida para los animales (salen primero al elegir una ración)
export const COMIDA = ['pienso', 'blanda', 'grano', 'paja', 'verdura', 'suplementos'];
const cat = id => CATEGORIAS.find(c => c.id === id) || CATEGORIAS.at(-1);

const EJEMPLOS = [
  { nombre: 'Pienso de gallinas', categoria: 'pienso', cantidad: 2, unidad: 'sacos', minimo: 2 },
  { nombre: 'Maíz en grano', categoria: 'pienso', cantidad: 60, unidad: 'kg', minimo: 20 },
  { nombre: 'Paja', categoria: 'paja', cantidad: 14, unidad: 'balas', minimo: 5 },
  { nombre: 'Semillas de tomate', categoria: 'semillas', cantidad: 3, unidad: 'sobres', minimo: 1 },
  { nombre: 'Estiércol compostado', categoria: 'abono', cantidad: 8, unidad: 'sacos', minimo: 3 },
  { nombre: 'Gasoil del tractor', categoria: 'combustible', cantidad: 12, unidad: 'L', minimo: 20 },
  { nombre: 'Azada', categoria: 'herramientas', cantidad: 2, unidad: 'unidades', minimo: 0 },
  { nombre: 'Desparasitante', categoria: 'medicinas', cantidad: 1, unidad: 'cajas', minimo: 1 },
];

// Estado de la vista (se mantiene al cambiar de pestaña)
const vista = { buscar: '', categoria: '' };

// ---- Cálculos compartidos con Animales ----
// Consumo diario de cada recurso según las raciones de todos los animales: { recursoId: cantidad }
export async function consumoDiario(animales) {
  animales = animales || await all('animales');
  const c = {};
  for (const a of animales) for (const r of a.raciones || []) {
    if (r.recursoId && r.cantidad > 0) c[r.recursoId] = (c[r.recursoId] || 0) + r.cantidad * (a.tomas || 1);
  }
  return c;
}
export const diasQuedan = (recurso, diario) => (diario > 0 ? Math.floor(recurso.cantidad / diario) : null);


export const bajo = r => r.minimo > 0 && r.cantidad <= r.minimo;
export async function resumenRecursos() {
  const rs = await all('recursos');
  return { total: rs.length, bajos: rs.filter(bajo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) };
}

// Barra de nivel al estilo de la energía de un juego: llena a 3 veces el mínimo
function barra(r) {
  if (!(r.minimo > 0)) return '';
  const pct = Math.max(0, Math.min(100, (r.cantidad / (r.minimo * 3)) * 100));
  const nivel = r.cantidad <= r.minimo ? 'low' : r.cantidad <= r.minimo * 2 ? 'mid' : 'ok';
  return `<div class="meter meter-${nivel}" role="img" aria-label="Nivel: ${nivel === 'low' ? 'bajo' : nivel === 'mid' ? 'medio' : 'bien'}"><span style="width:${pct}%"></span></div>`;
}

function tarjeta(r, consumo = {}) {
  const c = cat(r.categoria);
  const dias = diasQuedan(r, consumo[r.id]);
  return `
    <article class="panel res${bajo(r) ? ' res-low' : ''}" data-id="${esc(r.id)}">
      <button class="res-main" data-act="editar" aria-label="Editar ${esc(r.nombre)}">
        ${icon(c.icono, 40)}
        <span class="res-text">
          <span class="res-name">${esc(r.nombre)}</span>
          <span class="res-cat">${esc(c.nombre)}${bajo(r) ? ' · <strong class="txt-low">¡Reponer!</strong>' : ''}</span>
        </span>
        <span class="res-qty"><b>${num(r.cantidad)}</b> ${esc(uni(r.cantidad, r.unidad))}</span>
      </button>
      ${barra(r)}
      ${dias !== null ? `<p class="res-dias${dias < 3 ? ' txt-low' : ''}">${icon('cuenco', 18)}${dias === 0 ? 'No llega para un día más' : `Para ${dias} ${dias === 1 ? 'día' : 'días'} al ritmo de tus animales`}</p>` : ''}
      <div class="res-actions">
        ${botonQuitar(r.nombre)}
        <button class="btn btn-small btn-ghost" data-act="gasto">− Gastar</button>
        <button class="btn btn-small btn-green" data-act="entrada">+ Reponer</button>
      </div>
    </article>`;
}

function filaMov(m, nombres) {
  const signo = m.tipo === 'gasto' ? '−' : m.tipo === 'entrada' ? '+' : '=';
  return `<li class="mov mov-${m.tipo}">
    <span class="mov-q">${signo}${esc(cant(m.cantidad, m.unidad || ''))}</span>
    <span class="mov-t">${nombres ? `<b>${esc(nombres[m.recursoId] || 'Recurso borrado')}</b>` : ''}${m.nota ? ` ${esc(m.nota)}` : ''}</span>
    <span class="mov-d">${fechaCorta(m.fecha)}</span>
  </li>`;
}

export async function vistaRecursos(seccion) {
  const [rs, movs, consumo] = await Promise.all([all('recursos'), all('movimientos'), consumoDiario()]);
  const q = vista.buscar.trim().toLowerCase();
  const lista = rs
    .filter(r => (!vista.categoria || r.categoria === vista.categoria) && (!q || r.nombre.toLowerCase().includes(q)))
    .sort((a, b) => (bajo(b) - bajo(a)) || a.nombre.localeCompare(b.nombre, 'es'));
  const bajos = rs.filter(bajo);
  const nombres = Object.fromEntries(rs.map(r => [r.id, r.nombre]));
  const ultimos = movs.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 12);
  const usadas = CATEGORIAS.filter(c => rs.some(r => r.categoria === c.id));

  const cabecera = `
    <section class="panel panel-wood section-head">
      ${icon(seccion.icono, 48)}
      <div>
        <h1>${seccion.nombre}</h1>
        <p>${rs.length ? `${rs.length} ${rs.length === 1 ? 'cosa guardada' : 'cosas guardadas'} en el granero${bajos.length ? `, ${bajos.length} por reponer` : ''}.` : seccion.lema}</p>
      </div>
    </section>`;

  if (!rs.length) {
    return cabecera + `
      <section class="panel empty">
        ${icon('caja', 64)}
        <h2>El granero está vacío</h2>
        <p>Apunta lo que tienes guardado: pienso, semillas, paja, gasoil, herramientas… Así sabrás cuánto queda y qué hay que comprar.</p>
        <div class="row-center">
          <button class="btn" data-act="nuevo">+ Añadir recurso</button>
          <button class="btn btn-ghost" data-act="ejemplos">Cargar ejemplos</button>
        </div>
      </section>`;
  }

  return cabecera + `
    ${bajos.length ? `
      <section class="panel panel-alert">
        <h2>Se está acabando</h2>
        <p>${bajos.map(r => `<b>${esc(r.nombre)}</b> (${esc(cant(r.cantidad, r.unidad))})`).join(', ')}.</p>
      </section>` : ''}
    <div class="toolbar">
      <label class="search">
        <span class="sr">Buscar</span>
        <input type="search" id="buscar" placeholder="Buscar en el granero…" value="${esc(vista.buscar)}" autocomplete="off">
      </label>
      <button class="btn" data-act="nuevo">+ Añadir</button>
    </div>
    ${usadas.length > 1 ? `
      <div class="chips" role="group" aria-label="Filtrar por categoría">
        <button class="chip${!vista.categoria ? ' is-on' : ''}" data-cat="">Todo</button>
        ${usadas.map(c => `<button class="chip${vista.categoria === c.id ? ' is-on' : ''}" data-cat="${c.id}">${icon(c.icono, 18)}${esc(c.nombre)}</button>`).join('')}
      </div>` : ''}
    <div class="res-grid" id="res-lista">
      ${lista.length ? lista.map(r => tarjeta(r, consumo)).join('') : '<p class="panel">No hay nada que coincida con la búsqueda.</p>'}
    </div>
    <section class="panel">
      <h2>Últimos movimientos</h2>
      ${ultimos.length ? `<ul class="movs">${ultimos.map(m => filaMov(m, nombres)).join('')}</ul>` : '<p>Aún no has gastado ni repuesto nada.</p>'}
    </section>`;
}

// Eventos de la vista. `repintar` vuelve a dibujar la pantalla.
export function montarRecursos(main, repintar) {
  const buscar = main.querySelector('#buscar');
  if (buscar) {
    buscar.addEventListener('input', () => {
      vista.buscar = buscar.value;
      const pos = buscar.selectionStart;
      repintar().then(() => { const b = document.getElementById('buscar'); b.focus(); b.setSelectionRange(pos, pos); });
    });
  }
  main.addEventListener('click', async e => {
    const chip = e.target.closest('[data-cat]');
    if (chip) { vista.categoria = chip.dataset.cat; return repintar(); }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const id = b.closest('[data-id]')?.dataset.id;
    const act = b.dataset.act;
    if (act === 'nuevo') return editar(null, repintar);
    if (act === 'ejemplos') {
      for (const r of EJEMPLOS) await put('recursos', r);
      toast('Ejemplos cargados. Cámbialos o bórralos cuando quieras.');
      return repintar();
    }
    const r = id && await get('recursos', id);
    if (!r) return;
    if (act === 'quitar') return confirmarQuitar(b) && quitarConDeshacer('recursos', r.id, `${r.nombre} quitado del granero.`, repintar);
    if (act === 'editar') return editar(r, repintar);
    if (act === 'gasto' || act === 'entrada') return mover(r, act, repintar);
  });
}

// Deshace un gasto o una entrada sobre la cantidad actual (por si cambió entre medias)
export async function deshacerMovimiento(mov) {
  const actual = await get('recursos', mov.recursoId);
  if (actual) {
    const signo = mov.tipo === 'gasto' ? 1 : mov.tipo === 'entrada' ? -1 : 0;
    await put('recursos', { ...actual, cantidad: Math.max(0, +(actual.cantidad + signo * mov.cantidad).toFixed(3)) });
  }
  await remove('movimientos', mov.id);
}

// Gasta de un recurso y lo apunta en el historial (lo usan también las comidas de los animales)
export async function gastar(recursoId, n, nota) {
  const r = await get('recursos', recursoId);
  if (!r) return null;
  const despues = Math.max(0, +(r.cantidad - n).toFixed(3));
  const real = +(r.cantidad - despues).toFixed(3);
  const mov = await put('movimientos', { recursoId, tipo: 'gasto', cantidad: real, unidad: r.unidad, nota, fecha: new Date().toISOString() });
  const nuevo = await put('recursos', { ...r, cantidad: despues });
  return { mov, recurso: nuevo, falta: +(n - real).toFixed(3) };
}

// ---- Gastar o reponer ----
function mover(r, tipo, repintar) {
  const gasto = tipo === 'gasto';
  const rapidos = r.unidad === 'kg' || r.unidad === 'L' || r.unidad === 'g' ? [1, 5, 10, 25] : [1, 2, 5, 10];
  openDialog(`
    <form method="dialog" class="form">
      <div class="dialog-head">${icon(cat(r.categoria).icono, 40)}<div><h2>${gasto ? 'Gastar' : 'Reponer'}</h2><p>${esc(r.nombre)} · quedan <b>${esc(cant(r.cantidad, r.unidad))}</b></p></div></div>
      <label>Cantidad (${esc(r.unidad)})
        <input name="cantidad" inputmode="decimal" required autocomplete="off" placeholder="0">
      </label>
      <div class="chips">${rapidos.map(n => `<button type="button" class="chip" data-n="${n}">${gasto ? '−' : '+'}${n}</button>`).join('')}</div>
      <label>Nota <span class="hint">(opcional)</span>
        <input name="nota" maxlength="120" placeholder="${gasto ? 'Ej.: gallinero, toma de la mañana' : 'Ej.: compra en la cooperativa'}" autocomplete="off">
      </label>
      <p class="error" hidden></p>
      <div class="row-end">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn ${gasto ? '' : 'btn-green'}">${gasto ? 'Gastar' : 'Reponer'}</button>
      </div>
    </form>`, (dlg, close) => {
    const f = dlg.querySelector('form');
    const err = dlg.querySelector('.error');
    f.cantidad.focus();
    dlg.querySelectorAll('[data-n]').forEach(c => c.addEventListener('click', () => { f.cantidad.value = c.dataset.n; f.cantidad.focus(); }));
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const n = parseNum(f.cantidad.value);
      if (!(n > 0)) { err.textContent = 'Escribe una cantidad mayor que cero.'; err.hidden = false; return; }
      const antes = r.cantidad;
      const despues = gasto ? Math.max(0, +(antes - n).toFixed(3)) : +(antes + n).toFixed(3);
      const real = Math.abs(despues - antes);
      const mov = await put('movimientos', { recursoId: r.id, tipo, cantidad: real, unidad: r.unidad, nota: f.nota.value.trim(), fecha: new Date().toISOString() });
      const nuevo = await put('recursos', { ...r, cantidad: despues });
      close();
      await repintar();
      const msg = gasto
        ? (real < n ? `Solo quedaban ${cant(antes, r.unidad)}: ${r.nombre} se ha quedado a cero.` : `Gastado: ${cant(n, r.unidad)} de ${r.nombre}.`)
        : `Repuesto: ${cant(n, r.unidad)} de ${r.nombre}.`;
      toast(bajo(nuevo) && gasto ? `${msg} ¡Toca reponer!` : msg, 'Deshacer', async () => {
        await deshacerMovimiento(mov);
        repintar();
        toast('Deshecho.');
      }, 6000);
    });
  });
}

// ---- Añadir o editar ----
async function editar(r, repintar) {
  const nuevo = !r;
  r = r || { nombre: '', categoria: vista.categoria || 'pienso', cantidad: '', unidad: 'kg', minimo: '' };
  const movs = nuevo ? [] : (await all('movimientos')).filter(m => m.recursoId === r.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8);
  const unidades = UNIDADES.includes(r.unidad) ? UNIDADES : [...UNIDADES, r.unidad];
  openDialog(`
    <form method="dialog" class="form">
      <h2>${nuevo ? 'Nuevo recurso' : 'Editar recurso'}</h2>
      <label>Nombre
        <input name="nombre" required maxlength="60" value="${esc(r.nombre)}" placeholder="Ej.: Pienso de conejos" autocomplete="off">
      </label>
      <fieldset class="cats">
        <legend>Categoría</legend>
        ${CATEGORIAS.map(c => `<label class="cat-opt"><input type="radio" name="categoria" value="${c.id}"${r.categoria === c.id ? ' checked' : ''}>${icon(c.icono, 24)}<span>${c.nombre}</span></label>`).join('')}
      </fieldset>
      <div class="cols">
        <label>${nuevo ? 'Cantidad que tienes' : 'Cantidad'}
          <input name="cantidad" inputmode="decimal" required value="${esc(r.cantidad === '' ? '' : String(r.cantidad).replace('.', ','))}" placeholder="0" autocomplete="off">
        </label>
        <label>Unidad
          <select name="unidad">${unidades.map(u => `<option${u === r.unidad ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>
        </label>
      </div>
      <label>Avisar cuando queden <span class="hint">(0 = no avisar)</span>
        <input name="minimo" inputmode="decimal" value="${esc(r.minimo === '' ? '' : String(r.minimo).replace('.', ','))}" placeholder="0" autocomplete="off">
      </label>
      <label>Notas <span class="hint">(opcional)</span>
        <textarea name="notas" rows="2" maxlength="300" placeholder="Dónde se guarda, proveedor, precio…">${esc(r.notas || '')}</textarea>
      </label>
      ${movs.length ? `<details class="hist"><summary>Historial</summary><ul class="movs">${movs.map(m => filaMov(m)).join('')}</ul></details>` : ''}
      <p class="error" hidden></p>
      <div class="row-end">
        ${nuevo ? '' : '<button type="button" class="btn btn-small btn-ghost btn-danger" data-del>Borrar</button><span class="spacer"></span>'}
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn btn-green">Guardar</button>
      </div>
    </form>`, (dlg, close) => {
    const f = dlg.querySelector('form');
    const err = dlg.querySelector('.error');
    if (nuevo) f.nombre.focus();
    const fail = m => { err.textContent = m; err.hidden = false; };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const nombre = f.nombre.value.trim();
      const cantidad = parseNum(f.cantidad.value);
      const minimo = f.minimo.value.trim() ? parseNum(f.minimo.value) : 0;
      if (!nombre) return fail('Ponle un nombre.');
      if (!(cantidad >= 0)) return fail('La cantidad tiene que ser un número (0 o más).');
      if (!(minimo >= 0)) return fail('El aviso tiene que ser un número (0 o más).');
      const datos = { ...r, nombre, categoria: f.categoria.value, cantidad, unidad: f.unidad.value, minimo, notas: f.notas.value.trim() };
      const guardado = await put('recursos', datos);
      // Un cambio de cantidad a mano queda en el historial como ajuste
      if (!nuevo && cantidad !== r.cantidad) {
        await put('movimientos', { recursoId: r.id, tipo: 'ajuste', cantidad, unidad: datos.unidad, nota: 'Recuento a mano', fecha: new Date().toISOString() });
      }
      close();
      await repintar();
      toast(nuevo ? `${guardado.nombre} añadido al granero.` : 'Cambios guardados.');
    });
    const del = dlg.querySelector('[data-del]');
    del?.addEventListener('click', async () => {
      if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = '¿Seguro? Pulsa otra vez'; return; }
      close();
      await quitarConDeshacer('recursos', r.id, `${r.nombre} borrado.`, repintar);
    });
  });
}
