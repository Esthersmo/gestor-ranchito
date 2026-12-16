// Módulo de tareas: limpiezas y arreglos, de una vez o que se repiten cada X días.
// Una tarea puede gastar material del granero cada vez que se hace (p. ej. paja al cambiar la cama).
import { icon } from './icons.js';
import { all, get, put, remove } from './store.js';
import { esc, cant, parseNum, hoyISO, masDias, entreDias, aFecha, toast, openDialog, botonQuitar, confirmarQuitar, quitarConDeshacer } from './ui.js';
import { gastar, deshacerMovimiento, CATEGORIAS } from './recursos.js';

export const TIPOS = [
  { id: 'limpieza', nombre: 'Limpieza', icono: 'escoba' },
  { id: 'arreglo', nombre: 'Arreglo', icono: 'llave' },
  { id: 'otro', nombre: 'Otra', icono: 'reloj' },
];
const tipo = id => TIPOS.find(t => t.id === id) || TIPOS.at(-1);

const REPETIR = [[0, 'No se repite'], [1, 'Cada día'], [2, 'Cada 2 días'], [3, 'Cada 3 días'], [7, 'Cada semana'], [14, 'Cada 2 semanas'], [30, 'Cada mes'], [90, 'Cada 3 meses'], [180, 'Cada 6 meses'], [365, 'Cada año']];
const repTxt = n => REPETIR.find(([d]) => d === n)?.[1] || `Cada ${n} días`;

const SUGERENCIAS = [
  'Limpiar el gallinero', 'Cambiar la paja de la cuadra', 'Limpiar bebederos', 'Limpiar comederos', 'Recoger estiércol',
  'Revisar el vallado', 'Arreglar la puerta del corral', 'Afilar herramientas', 'Cambiar el aceite del tractor',
  'Revisar el riego', 'Desbrozar caminos', 'Limpiar canalones', 'Revisar el tejado del almacén',
];

// ---- Estado de una tarea respecto a hoy ----
export function estadoTarea(t, hoy = hoyISO()) {
  if (t.hecha) return { grupo: 'hecha', dias: 0 };
  const d = entreDias(hoy, t.proxima);
  return { grupo: d < 0 ? 'atrasada' : d === 0 ? 'hoy' : d <= 7 ? 'semana' : 'luego', dias: d };
}
const cuandoTxt = (t, e) => {
  if (e.grupo === 'atrasada') return `Atrasada ${-e.dias} ${e.dias === -1 ? 'día' : 'días'}`;
  if (e.grupo === 'hoy') return 'Para hoy';
  if (e.dias === 1) return 'Mañana';
  const f = aFecha(t.proxima);
  return e.dias <= 6
    ? f.toLocaleDateString('es-ES', { weekday: 'long' }).replace(/^./, c => c.toUpperCase())
    : f.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(f.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
};

export async function tareasDeHoy() {
  const ts = (await all('tareas')).filter(t => !t.hecha);
  return ts.filter(t => ['atrasada', 'hoy'].includes(estadoTarea(t).grupo))
    .sort((a, b) => (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0) || a.proxima.localeCompare(b.proxima));
}

// ---- Vista ----
const vista = { tipo: '' };

function fila(t, porId) {
  const e = estadoTarea(t);
  const tp = tipo(t.tipo);
  const mat = t.material && porId[t.material.recursoId];
  return `
    <li class="task task-${e.grupo}${t.urgente ? ' is-urgent' : ''}" data-id="${esc(t.id)}">
      ${icon(tp.icono, 32)}
      <button class="task-main" data-act="ficha" aria-label="Editar ${esc(t.titulo)}">
        <span><b>${esc(t.titulo)}</b>${t.urgente ? ' <span class="tag tag-urg">Urgente</span>' : ''}</span>
        <span class="task-sub">${esc(cuandoTxt(t, e))}${t.lugar ? ` · ${esc(t.lugar)}` : ''}${t.repetir ? ` · ${esc(repTxt(t.repetir).toLowerCase())}` : ''}${mat ? ` · gasta ${esc(cant(t.material.cantidad, mat.unidad))} de ${esc(mat.nombre)}` : ''}</span>
      </button>
      <span class="task-tools">${botonQuitar(t.titulo)}<button class="btn btn-small btn-green" data-act="hecho">Hecho</button></span>
    </li>`;
}

export async function vistaTareas(seccion) {
  const [todas, recursos] = await Promise.all([all('tareas'), all('recursos')]);
  const porId = Object.fromEntries(recursos.map(r => [r.id, r]));
  const abiertas = todas.filter(t => !t.hecha && (!vista.tipo || t.tipo === vista.tipo))
    .sort((a, b) => a.proxima.localeCompare(b.proxima) || (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0));
  const grupos = { atrasada: [], hoy: [], semana: [], luego: [] };
  for (const t of abiertas) grupos[estadoTarea(t).grupo].push(t);
  // Historial: cada vez que se hizo una tarea
  const hist = todas.flatMap(t => (t.historial || []).map(h => ({ ...h, id: t.id, titulo: t.titulo, tipo: t.tipo })))
    .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 15);
  const pendientesHoy = grupos.atrasada.length + grupos.hoy.length;

  const cabecera = `
    <section class="panel panel-wood section-head">
      ${icon(seccion.icono, 48)}
      <div>
        <h1>${seccion.nombre}</h1>
        <p>${todas.length ? (pendientesHoy ? `${pendientesHoy} ${pendientesHoy === 1 ? 'tarea' : 'tareas'} para hoy${grupos.atrasada.length ? `, ${grupos.atrasada.length} ${grupos.atrasada.length === 1 ? 'atrasada' : 'atrasadas'}` : ''}.` : 'Al día: nada pendiente para hoy.') : seccion.lema}</p>
      </div>
    </section>`;

  if (!todas.length) {
    return cabecera + `
      <section class="panel empty">
        ${icon('escoba', 64)}
        <h2>Sin tareas apuntadas</h2>
        <p>Apunta las limpiezas que se repiten (el gallinero cada semana, los bebederos cada 2 días…) y los arreglos pendientes. Ranchito te dirá qué toca cada día.</p>
        <div class="row-center">
          <button class="btn" data-act="nuevo">+ Nueva tarea</button>
          <button class="btn btn-ghost" data-act="ejemplos">Cargar ejemplos</button>
        </div>
      </section>`;
  }

  const bloque = (titulo, ts, clase = '') => ts.length ? `
    <section class="panel ${clase}">
      <h2>${titulo} <span class="hint">(${ts.length})</span></h2>
      <ul class="tasks">${ts.map(t => fila(t, porId)).join('')}</ul>
    </section>` : '';

  return cabecera + `
    <div class="toolbar">
      <h2 class="toolbar-title">Pendiente</h2>
      <button class="btn" data-act="nuevo">+ Añadir</button>
    </div>
    <div class="chips" role="group" aria-label="Filtrar por tipo">
        <button class="chip${!vista.tipo ? ' is-on' : ''}" data-tipo="">Todas</button>
        ${TIPOS.map(t => `<button class="chip${vista.tipo === t.id ? ' is-on' : ''}" data-tipo="${t.id}">${icon(t.icono, 18)}${t.id === 'otro' ? 'Otras' : t.nombre === 'Limpieza' ? 'Limpiezas' : 'Arreglos'}</button>`).join('')}
    </div>
    ${pendientesHoy ? '' : '<section class="panel panel-ready"><h2>¡Al día!</h2><p>No queda nada para hoy. Buen trabajo.</p></section>'}
    ${bloque('Atrasadas', grupos.atrasada, 'panel-alert')}
    ${bloque('Para hoy', grupos.hoy)}
    ${bloque('Esta semana', grupos.semana)}
    ${bloque('Más adelante', grupos.luego)}
    ${hist.length ? `
      <section class="panel">
        <details class="hist">
          <summary>Hechas últimamente</summary>
          <ul class="movs">${hist.map(h => `
            <li class="mov mov-entrada mov-4" data-id="${esc(h.id)}"><span class="mov-q">${icon(tipo(h.tipo).icono, 18)}</span><span class="mov-t"><b>${esc(h.titulo)}</b></span><span class="mov-d">${aFecha(h.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span><button class="btn btn-small btn-ghost" data-act="ficha">Ver</button></li>`).join('')}
          </ul>
        </details>
      </section>` : ''}`;
}

export function montarTareas(main, repintar) {
  main.addEventListener('click', async e => {
    const chip = e.target.closest('[data-tipo]');
    if (chip) { vista.tipo = chip.dataset.tipo; return repintar(); }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'nuevo') return ficha(null, repintar);
    if (act === 'ejemplos') return cargarEjemplos(repintar);
    const t = await get('tareas', b.closest('[data-id]')?.dataset.id);
    if (!t) return;
    if (act === 'quitar') return confirmarQuitar(b) && quitarConDeshacer('tareas', t.id, `${t.titulo} quitada.`, repintar);
    if (act === 'ficha') return ficha(t, repintar);
    if (act === 'hecho') { b.disabled = true; return marcarHecha(t, repintar); }
  });
}

// Marca una tarea como hecha. Las que se repiten pasan a su próxima fecha.
export async function marcarHecha(t, repintar) {
  const antes = structuredClone(t);
  const hoy = hoyISO();
  let mov = null, aviso = '';
  if (t.material?.recursoId && t.material.cantidad > 0) {
    const r = await gastar(t.material.recursoId, t.material.cantidad, t.titulo);
    if (r) {
      mov = r.mov;
      if (r.falta > 0) aviso = ` No había bastante ${r.recurso.nombre}.`;
      else if (r.recurso.minimo > 0 && r.recurso.cantidad <= r.recurso.minimo) aviso = ` Queda poco ${r.recurso.nombre}.`;
    }
  }
  const historial = [...(t.historial || []), { fecha: hoy }];
  const nueva = t.repetir ? { ...t, historial, proxima: masDias(hoy, t.repetir) } : { ...t, historial, hecha: hoy };
  await put('tareas', nueva);
  await repintar();
  toast(`${t.repetir ? `Hecho. Próxima vez: ${cuandoTxt(nueva, estadoTarea(nueva)).toLowerCase()}.` : '¡Tarea terminada!'}${aviso}`, 'Deshacer', async () => {
    if (mov) await deshacerMovimiento(mov);
    await put('tareas', antes);
    repintar();
    toast('Deshecho.');
  }, 6000);
}

async function cargarEjemplos(repintar) {
  const hoy = hoyISO();
  const recursos = await all('recursos');
  const paja = recursos.find(r => r.nombre === 'Paja');
  const ej = [
    { titulo: 'Limpiar el gallinero', tipo: 'limpieza', lugar: 'Gallinero', repetir: 7, proxima: hoy },
    { titulo: 'Limpiar bebederos', tipo: 'limpieza', lugar: 'Corral', repetir: 2, proxima: masDias(hoy, -1) },
    { titulo: 'Cambiar la paja de la cuadra', tipo: 'limpieza', lugar: 'Cuadra', repetir: 14, proxima: masDias(hoy, 3), ...(paja ? { material: { recursoId: paja.id, cantidad: 2 } } : {}) },
    { titulo: 'Arreglar la puerta del corral', tipo: 'arreglo', lugar: 'Corral', repetir: 0, proxima: hoy, urgente: true },
    { titulo: 'Cambiar el aceite del tractor', tipo: 'arreglo', lugar: 'Almacén', repetir: 180, proxima: masDias(hoy, 20) },
  ];
  for (const t of ej) await put('tareas', { notas: '', historial: [], ...t });
  toast('Ejemplos cargados. Cámbialos o bórralos cuando quieras.');
  repintar();
}

// ---- Ficha ----
async function ficha(t, repintar) {
  const nuevo = !t;
  t = t || { titulo: '', tipo: vista.tipo || 'limpieza', lugar: '', repetir: 0, proxima: hoyISO(), urgente: false, notas: '', historial: [] };
  const [todas, recursos] = await Promise.all([all('tareas'), all('recursos')]);
  const lugares = [...new Set(todas.map(x => x.lugar).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const porId = Object.fromEntries(recursos.map(r => [r.id, r]));
  const matId = porId[t.material?.recursoId] ? t.material.recursoId : '';
  const catNombre = id => CATEGORIAS.find(c => c.id === id)?.nombre || '';
  const repOpts = REPETIR.some(([d]) => d === t.repetir) ? REPETIR : [...REPETIR, [t.repetir, repTxt(t.repetir)]];
  const hist = [...(t.historial || [])].reverse().slice(0, 8);
  openDialog(`
    <form method="dialog" class="form">
      <h2>${nuevo ? 'Nueva tarea' : 'Editar tarea'}</h2>
      <label>¿Qué hay que hacer?
        <input name="titulo" required maxlength="60" list="dl-tareas" value="${esc(t.titulo)}" placeholder="Ej.: Limpiar el gallinero" autocomplete="off">
        <datalist id="dl-tareas">${SUGERENCIAS.map(s => `<option value="${s}">`).join('')}</datalist>
      </label>
      <fieldset class="cats cats-3">
        <legend>Tipo</legend>
        ${TIPOS.map(x => `<label class="cat-opt"><input type="radio" name="tipo" value="${x.id}"${t.tipo === x.id ? ' checked' : ''}>${icon(x.icono, 24)}<span>${x.nombre}</span></label>`).join('')}
      </fieldset>
      <label>Lugar <span class="hint">(opcional)</span>
        <input name="lugar" maxlength="40" list="dl-lugares" value="${esc(t.lugar || '')}" placeholder="Ej.: Gallinero" autocomplete="off">
        <datalist id="dl-lugares">${lugares.map(l => `<option value="${esc(l)}">`).join('')}</datalist>
      </label>
      <div class="cols">
        <label>${t.repetir ? 'Próxima vez' : 'Fecha'}
          <input name="proxima" type="date" required value="${esc(t.hecha || t.proxima)}">
        </label>
        <label>Repetir
          <select name="repetir">${repOpts.map(([d, txt]) => `<option value="${d}"${d === t.repetir ? ' selected' : ''}>${txt}</option>`).join('')}</select>
        </label>
      </div>
      <label class="check"><input type="checkbox" name="urgente"${t.urgente ? ' checked' : ''}> Es urgente (sale la primera)</label>
      ${recursos.length ? `
        <fieldset class="racs">
          <legend>Material que gasta cada vez <span class="hint">(opcional)</span></legend>
          <div class="rac-row rac-row-2">
            <select name="material" aria-label="Material del granero"><option value="">No gasta nada del granero</option>${recursos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(r => `<option value="${esc(r.id)}"${r.id === matId ? ' selected' : ''}>${esc(r.nombre)} (${esc(r.unidad)}) · ${esc(catNombre(r.categoria))}</option>`).join('')}</select>
            <input name="materialCant" inputmode="decimal" placeholder="Cantidad" aria-label="Cantidad de material" value="${matId ? esc(String(t.material.cantidad).replace('.', ',')) : ''}" autocomplete="off">
          </div>
        </fieldset>` : ''}
      <label>Notas <span class="hint">(opcional)</span>
        <textarea name="notas" rows="2" maxlength="300" placeholder="Qué hace falta, a quién llamar…">${esc(t.notas || '')}</textarea>
      </label>
      ${t.hecha ? '<label class="check"><input type="checkbox" name="reabrir"> Volver a ponerla como pendiente</label>' : ''}
      ${hist.length ? `<details class="hist"><summary>Veces que se ha hecho (${t.historial.length})</summary><ul class="movs">${hist.map(h => `<li class="mov mov-entrada"><span class="mov-q">✓</span><span class="mov-t">${aFecha(h.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</span></li>`).join('')}</ul></details>` : ''}
      <p class="error" hidden></p>
      <div class="row-end">
        ${nuevo ? '' : '<button type="button" class="btn btn-small btn-ghost btn-danger" data-del>Borrar</button><span class="spacer"></span>'}
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn btn-green">Guardar</button>
      </div>
    </form>`, (dlg, close) => {
    const f = dlg.querySelector('form');
    const err = dlg.querySelector('.error');
    const fail = m => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
    if (nuevo) f.titulo.focus();
    // Una sugerencia conocida elige el tipo sola
    f.titulo.addEventListener('change', () => {
      const v = f.titulo.value.toLowerCase();
      if (/limpi|recoger|cambiar la paja|barrer/.test(v)) f.tipo.value = 'limpieza';
      else if (/arregl|revisar|reparar|cambiar el aceite|afilar/.test(v)) f.tipo.value = 'arreglo';
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const titulo = f.titulo.value.trim();
      if (!titulo) return fail('Escribe qué hay que hacer.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.proxima.value)) return fail('Elige una fecha.');
      let material = null;
      if (f.material?.value) {
        const n = parseNum(f.materialCant.value);
        if (!(n > 0)) return fail('Escribe cuánto material gasta cada vez (o elige «No gasta nada»).');
        material = { recursoId: f.material.value, cantidad: n };
      }
      const datos = { ...t, titulo, tipo: f.tipo.value, lugar: f.lugar.value.trim(), proxima: f.proxima.value, repetir: Number(f.repetir.value), urgente: f.urgente.checked, notas: f.notas.value.trim(), material };
      if (t.hecha && !f.reabrir?.checked) datos.hecha = f.proxima.value; // sigue terminada
      if (f.reabrir?.checked) delete datos.hecha;
      // Si pasa a repetirse, deja de estar terminada
      if (datos.hecha && datos.repetir) delete datos.hecha;
      const g = await put('tareas', datos);
      close();
      await repintar();
      toast(nuevo ? `Tarea apuntada: ${g.titulo}.` : 'Tarea guardada.');
    });
    const del = dlg.querySelector('[data-del]');
    del?.addEventListener('click', async () => {
      if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = '¿Seguro? Pulsa otra vez'; return; }
      close();
      await quitarConDeshacer('tareas', t.id, `${t.titulo} borrada.`, repintar);
    });
  });
}
