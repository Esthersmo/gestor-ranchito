// Módulo de animales: fichas de cada animal o grupo, sus raciones y las comidas del día.
// Dar de comer descuenta la ración del recurso (pienso, paja…) en el granero.
import { icon } from './icons.js';
import { all, get, put, remove } from './store.js';
import { esc, num, cant, parseNum, fechaCorta, hoyISO, toast, openDialog, botonQuitar, confirmarQuitar, quitarConDeshacer } from './ui.js';
import { gastar, deshacerMovimiento, consumoDiario, diasQuedan, CATEGORIAS, COMIDA } from './recursos.js';

export const ESPECIES = [
  { id: 'gallina', nombre: 'Gallina', plural: 'gallinas', icono: 'animales' },
  { id: 'pato', nombre: 'Pato', plural: 'patos', icono: 'pato' },
  { id: 'codorniz', nombre: 'Codorniz', plural: 'codornices', icono: 'codorniz' },
  { id: 'conejo', nombre: 'Conejo', plural: 'conejos', icono: 'conejo' },
  { id: 'cerdo', nombre: 'Cerdo', plural: 'cerdos', icono: 'cerdo' },
  { id: 'oveja', nombre: 'Oveja', plural: 'ovejas', icono: 'oveja' },
  { id: 'cabra', nombre: 'Cabra', plural: 'cabras', icono: 'cabra' },
  { id: 'vaca', nombre: 'Vaca', plural: 'vacas', icono: 'vaca' },
  { id: 'perro', nombre: 'Perro', plural: 'perros', icono: 'perro' },
  { id: 'gato', nombre: 'Gato', plural: 'gatos', icono: 'gato' },
  { id: 'caballo', nombre: 'Caballo', plural: 'caballos', icono: 'caballo' },
  { id: 'otro', nombre: 'Otro', plural: 'animales', icono: 'huella' },
];
const esp = id => ESPECIES.find(e => e.id === id) || ESPECIES.at(-1);
const cuantosTxt = a => `${num(a.cuantos)} ${a.cuantos === 1 ? esp(a.especie).nombre.toLowerCase() : esp(a.especie).plural}`;

// Comidas típicas de cada especie: [nombre en el granero, categoría, unidad]
const COMIDAS_TIPICAS = {
  gallina: [['Pienso de gallinas', 'pienso', 'kg'], ['Grano mezclado', 'grano', 'kg'], ['Verdura y sobras', 'verdura', 'kg'], ['Conchilla (calcio)', 'suplementos', 'kg']],
  pato: [['Pienso de patos', 'pienso', 'kg'], ['Grano mezclado', 'grano', 'kg'], ['Verdura y sobras', 'verdura', 'kg']],
  codorniz: [['Pienso de codornices', 'pienso', 'kg'], ['Grano mezclado', 'grano', 'kg']],
  conejo: [['Pienso de conejos', 'pienso', 'kg'], ['Heno', 'paja', 'kg'], ['Verdura y sobras', 'verdura', 'kg']],
  cerdo: [['Pienso de cerdos', 'pienso', 'kg'], ['Maíz en grano', 'grano', 'kg'], ['Verdura y sobras', 'verdura', 'kg']],
  oveja: [['Heno', 'paja', 'kg'], ['Pienso de ovejas', 'pienso', 'kg'], ['Bloque de sal', 'suplementos', 'unidades']],
  cabra: [['Heno', 'paja', 'kg'], ['Pienso de cabras', 'pienso', 'kg'], ['Bloque de sal', 'suplementos', 'unidades']],
  vaca: [['Heno', 'paja', 'kg'], ['Pienso de vacas', 'pienso', 'kg'], ['Bloque de sal', 'suplementos', 'unidades']],
  caballo: [['Heno', 'paja', 'kg'], ['Pienso de caballos', 'pienso', 'kg'], ['Zanahorias', 'verdura', 'kg'], ['Bloque de sal', 'suplementos', 'unidades']],
  perro: [['Pienso de perro', 'pienso', 'kg'], ['Comida blanda de perro', 'blanda', 'latas'], ['Premios de perro', 'suplementos', 'unidades']],
  gato: [['Pienso de gato', 'pienso', 'kg'], ['Comida húmeda de gato', 'blanda', 'latas'], ['Premios de gato', 'suplementos', 'unidades']],
  otro: [['Pienso', 'pienso', 'kg'], ['Comida blanda', 'blanda', 'latas'], ['Verdura y sobras', 'verdura', 'kg']],
};

export const TOMAS = { 1: ['Comida del día'], 2: ['Mañana', 'Tarde'], 3: ['Mañana', 'Mediodía', 'Tarde'] };
const tomasDe = a => TOMAS[a.tomas] || TOMAS[1];

const EJEMPLOS = [
  { nombre: 'Gallinas ponedoras', especie: 'gallina', cuantos: 12, tomas: 2, raciones: [{ recurso: 'Pienso de gallinas', cantidad: 0.1 }], unidadRecurso: 'sacos' },
  { nombre: 'Cabras', especie: 'cabra', cuantos: 3, tomas: 2, raciones: [{ recurso: 'Paja', cantidad: 0.5 }, { recurso: 'Maíz en grano', cantidad: 1 }] },
  { nombre: 'Lola', especie: 'cerdo', cuantos: 1, tomas: 2, raciones: [{ recurso: 'Maíz en grano', cantidad: 1.5 }] },
];
// Recursos que crean los ejemplos si aún no existen en el granero
const RECURSOS_EJEMPLO = {
  'Pienso de gallinas': { categoria: 'pienso', cantidad: 2, unidad: 'sacos', minimo: 2 },
  'Paja': { categoria: 'paja', cantidad: 14, unidad: 'balas', minimo: 5 },
  'Maíz en grano': { categoria: 'pienso', cantidad: 60, unidad: 'kg', minimo: 20 },
};

export async function comidasDeHoy() {
  const [animales, comidas] = await Promise.all([all('animales'), all('comidas')]);
  const hoy = hoyISO();
  const hechas = comidas.filter(c => c.dia === hoy);
  const lista = [];
  for (const a of animales.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'))) {
    tomasDe(a).forEach((t, i) => lista.push({ animal: a, toma: i, nombreToma: t, hecha: hechas.find(c => c.animalId === a.id && c.toma === i) }));
  }
  // Primero por toma (mañana antes que tarde), luego por animal
  lista.sort((x, y) => x.toma - y.toma);
  return lista;
}

// ---- Vista ----
const raciónTxt = (a, porId) => (a.raciones || []).filter(r => porId[r.recursoId]).map(r => {
  const rec = porId[r.recursoId];
  return `${cant(r.cantidad, rec.unidad)} de ${rec.nombre}`;
}).join(' + ');

function filaComida(c, porId) {
  const a = c.animal, e = esp(a.especie);
  const rac = raciónTxt(a, porId);
  return `
    <li class="feed${c.hecha ? ' is-done' : ''}" data-id="${esc(a.id)}" data-toma="${c.toma}">
      ${icon(e.icono, 32)}
      <span class="feed-text">
        <b>${esc(a.nombre)}</b> <span class="tag">${esc(c.nombreToma)}</span>
        <span class="feed-rac">${rac ? esc(rac) : 'Sin ración: añádela en la ficha'}</span>
      </span>
      ${c.hecha
        ? `<span class="feed-ok">Hecho ${new Date(c.hecha.fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
           <button class="btn btn-small btn-ghost" data-act="deshacer" aria-label="Deshacer comida de ${esc(a.nombre)}">Deshacer</button>`
        : `<button class="btn btn-small btn-green" data-act="comer" aria-label="Dar de comer a ${esc(a.nombre)} (${esc(c.nombreToma.toLowerCase())})">Hecho</button>`}
    </li>`;
}

function tarjeta(a, porId, consumo) {
  const e = esp(a.especie);
  const rac = raciónTxt(a, porId);
  const perdidas = (a.raciones || []).filter(r => !porId[r.recursoId]).length;
  // El recurso de su ración que antes se acaba
  const dias = (a.raciones || []).map(r => porId[r.recursoId] && diasQuedan(porId[r.recursoId], consumo[r.recursoId])).filter(d => d !== null && d !== undefined);
  const min = dias.length ? Math.min(...dias) : null;
  return `
    <article class="panel ani" data-id="${esc(a.id)}">
      <button class="res-main" data-act="ficha" aria-label="Ficha de ${esc(a.nombre)}">
        ${icon(e.icono, 40)}
        <span class="res-text">
          <span class="res-name">${esc(a.nombre)}</span>
          <span class="res-cat">${esc(cuantosTxt(a))} · ${a.tomas || 1} ${a.tomas === 1 ? 'toma' : 'tomas'} al día</span>
        </span>
      </button>
      <p class="ani-rac">${rac ? `Cada toma: ${esc(rac)}` : 'Aún no tiene ración.'}</p>
      ${perdidas ? `<p class="txt-low">${perdidas === 1 ? 'Una ración usaba un recurso' : `${perdidas} raciones usaban recursos`} que ya no está en el granero. Revisa la ficha.</p>` : ''}
      ${min !== null ? `<p class="ani-dias${min < 3 ? ' txt-low' : ''}">${min === 0 ? '¡No queda comida!' : `Comida para ${min} ${min === 1 ? 'día' : 'días'}`}</p>` : ''}
      <div class="res-actions">
        ${botonQuitar(a.nombre)}
        <button class="btn btn-small btn-ghost" data-act="ficha">Ver ficha</button>
      </div>
    </article>`;
}

export async function vistaAnimales(seccion) {
  const [animales, recursos, comidas] = await Promise.all([all('animales'), all('recursos'), comidasDeHoy()]);
  const porId = Object.fromEntries(recursos.map(r => [r.id, r]));
  const consumo = await consumoDiario(animales);
  const total = animales.reduce((s, a) => s + (Number(a.cuantos) || 0), 0);
  const hechas = comidas.filter(c => c.hecha).length;

  const cabecera = `
    <section class="panel panel-wood section-head">
      ${icon(seccion.icono, 48)}
      <div>
        <h1>${seccion.nombre}</h1>
        <p>${animales.length ? `${num(total)} ${total === 1 ? 'animal' : 'animales'} en ${animales.length} ${animales.length === 1 ? 'ficha' : 'fichas'}.` : seccion.lema}</p>
      </div>
    </section>`;

  if (!animales.length) {
    return cabecera + `
      <section class="panel empty">
        ${icon('huella', 64)}
        <h2>Aún no hay animales</h2>
        <p>Crea una ficha por animal o por grupo (por ejemplo «Gallinas ponedoras», 12). Indica su ración y cuántas veces comen: al darles de comer se descuenta sola del granero.</p>
        <div class="row-center">
          <button class="btn" data-act="nuevo">+ Añadir animales</button>
          <button class="btn btn-ghost" data-act="ejemplos">Cargar ejemplos</button>
        </div>
      </section>`;
  }

  const pct = comidas.length ? Math.round((hechas / comidas.length) * 100) : 0;
  return cabecera + `
    <section class="panel">
      <div class="feed-head">
        <h2>Comidas de hoy</h2>
        <span class="feed-count">${hechas} de ${comidas.length}</span>
      </div>
      <div class="meter meter-${pct === 100 ? 'ok' : 'mid'}" role="img" aria-label="${hechas} de ${comidas.length} comidas hechas"><span style="width:${pct}%"></span></div>
      ${pct === 100 ? '<p class="feed-all">¡Todos comidos! Buen trabajo.</p>' : ''}
      <ul class="feeds">${comidas.map(c => filaComida(c, porId)).join('')}</ul>
    </section>
    <div class="toolbar">
      <h2 class="toolbar-title">Mis animales</h2>
      <button class="btn" data-act="nuevo">+ Añadir</button>
    </div>
    <div class="res-grid">${animales.sort((x, y) => x.nombre.localeCompare(y.nombre, 'es')).map(a => tarjeta(a, porId, consumo)).join('')}</div>`;
}

export function montarAnimales(main, repintar) {
  main.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'nuevo') return ficha(null, repintar);
    if (act === 'ejemplos') return cargarEjemplos(repintar);
    const row = b.closest('[data-id]');
    const a = row && await get('animales', row.dataset.id);
    if (!a) return;
    if (act === 'quitar') return confirmarQuitar(b) && quitarConDeshacer('animales', a.id, `${a.nombre} quitado del rancho.`, repintar);
    if (act === 'ficha') return ficha(a, repintar);
    const toma = Number(row.dataset.toma);
    if (act === 'comer') { b.disabled = true; return darDeComer(a, toma, repintar); }
    if (act === 'deshacer') return deshacerComida(a, toma, repintar);
  });
}

async function cargarEjemplos(repintar) {
  const recursos = await all('recursos');
  const porNombre = Object.fromEntries(recursos.map(r => [r.nombre, r]));
  for (const [nombre, datos] of Object.entries(RECURSOS_EJEMPLO)) {
    if (!porNombre[nombre]) porNombre[nombre] = await put('recursos', { nombre, ...datos });
  }
  for (const { raciones, unidadRecurso, ...a } of EJEMPLOS) {
    await put('animales', { ...a, raciones: raciones.map(r => ({ recursoId: porNombre[r.recurso].id, cantidad: r.cantidad })), salud: [] });
  }
  toast('Ejemplos cargados. Cámbialos o bórralos cuando quieras.');
  repintar();
}

async function darDeComer(a, toma, repintar) {
  const nombreToma = tomasDe(a)[toma];
  const movIds = [], avisos = [];
  for (const r of a.raciones || []) {
    if (!(r.cantidad > 0)) continue;
    const res = await gastar(r.recursoId, r.cantidad, `Comida de ${a.nombre} (${nombreToma.toLowerCase()})`);
    if (!res) continue;
    movIds.push(res.mov.id);
    if (res.falta > 0) avisos.push(`no había bastante ${res.recurso.nombre}`);
    else if (res.recurso.minimo > 0 && res.recurso.cantidad <= res.recurso.minimo) avisos.push(`queda poco ${res.recurso.nombre}`);
  }
  await put('comidas', { animalId: a.id, dia: hoyISO(), toma, movIds, fecha: new Date().toISOString() });
  await repintar();
  toast(avisos.length ? `${a.nombre} ha comido, pero ${avisos.join(' y ')}.` : `${a.nombre}: ¡ñam! Comida apuntada.`, null, null, avisos.length ? 6000 : 3000);
}

async function deshacerComida(a, toma, repintar) {
  const hoy = hoyISO();
  const c = (await all('comidas')).find(x => x.animalId === a.id && x.dia === hoy && x.toma === toma);
  if (!c) return;
  for (const id of c.movIds || []) {
    const mov = await get('movimientos', id);
    if (mov) await deshacerMovimiento(mov);
  }
  await remove('comidas', c.id);
  await repintar();
  toast('Comida deshecha: la ración ha vuelto al granero.');
}

// ---- Ficha: añadir o editar ----
async function ficha(a, repintar) {
  const nuevo = !a;
  a = a || { nombre: '', especie: 'gallina', cuantos: 1, tomas: 2, raciones: [], notas: '', salud: [] };
  const recursos = (await all('recursos')).sort((x, y) => {
    const orden = c => COMIDA.includes(c) ? 0 : 1; // la comida primero
    return orden(x.categoria) - orden(y.categoria) || x.nombre.localeCompare(y.nombre, 'es');
  });
  const porId = Object.fromEntries(recursos.map(r => [r.id, r]));
  const catNombre = id => CATEGORIAS.find(c => c.id === id)?.nombre || '';
  const opciones = sel => `<option value="">Elige del granero…</option>` + recursos.map(r =>
    `<option value="${esc(r.id)}"${r.id === sel ? ' selected' : ''}>${esc(r.nombre)} (${esc(r.unidad)}) · ${esc(catNombre(r.categoria))}</option>`).join('');
  const filaRacion = (r = {}) => `
    <div class="rac-row">
      <select name="rac-recurso" aria-label="Recurso">${opciones(r.recursoId)}</select>
      <input name="rac-cantidad" inputmode="decimal" placeholder="Cantidad" aria-label="Cantidad por toma" value="${r.cantidad ? esc(String(r.cantidad).replace('.', ',')) : ''}" autocomplete="off">
      <span class="rac-uni">${esc(porId[r.recursoId]?.unidad || '')}</span>
      <button type="button" class="btn btn-small btn-ghost" data-quitar aria-label="Quitar ración">✕</button>
    </div>`;
  // Las raciones de recursos borrados no se pueden elegir: se quitan al abrir la ficha
  a = { ...a, raciones: (a.raciones || []).filter(r => porId[r.recursoId]) };
  const salud = [...(a.salud || [])].sort((x, y) => y.fecha.localeCompare(x.fecha));

  openDialog(`
    <form method="dialog" class="form">
      <h2>${nuevo ? 'Nuevos animales' : `Ficha de ${esc(a.nombre)}`}</h2>
      <label>Nombre <span class="hint">(un animal o un grupo)</span>
        <input name="nombre" required maxlength="60" value="${esc(a.nombre)}" placeholder="Ej.: Gallinas ponedoras" autocomplete="off">
      </label>
      <fieldset class="cats">
        <legend>Especie</legend>
        ${ESPECIES.map(e => `<label class="cat-opt"><input type="radio" name="especie" value="${e.id}"${a.especie === e.id ? ' checked' : ''}>${icon(e.icono, 24)}<span>${e.nombre}</span></label>`).join('')}
      </fieldset>
      <div class="cols">
        <label>¿Cuántos?
          <input name="cuantos" inputmode="numeric" required value="${esc(a.cuantos)}" autocomplete="off">
        </label>
        <label>Tomas al día
          <select name="tomas">${[1, 2, 3].map(n => `<option value="${n}"${a.tomas === n ? ' selected' : ''}>${n} · ${TOMAS[n].join(', ').toLowerCase()}</option>`).join('')}</select>
        </label>
      </div>
      <fieldset class="racs">
        <legend>Ración en cada toma <span class="hint">(para todo el grupo)</span></legend>
        <div class="rac-list">${(a.raciones?.length ? a.raciones : [{}]).map(filaRacion).join('')}</div>
        <button type="button" class="btn btn-small btn-ghost" data-mas>+ Otra ración</button>
        <div class="tipicas">
          <span class="hint">Comida típica (se apunta en el granero si no está):</span>
          <div class="chips chips-wrap" id="tipicas"></div>
        </div>
      </fieldset>
      <label>Notas <span class="hint">(opcional)</span>
        <textarea name="notas" rows="2" maxlength="300" placeholder="Raza, dónde están, cuándo se compraron…">${esc(a.notas || '')}</textarea>
      </label>
      <details class="hist"${salud.length ? ' open' : ''}>
        <summary>Salud y veterinario${salud.length ? ` (${salud.length})` : ''}</summary>
        ${salud.length ? `<ul class="movs">${salud.map(s => `<li class="mov"><span class="mov-t">${esc(s.texto)}</span><span class="mov-d">${fechaCorta(s.fecha)}</span></li>`).join('')}</ul>` : ''}
        <label>Nueva nota
          <input name="salud" maxlength="200" placeholder="Ej.: vacuna, desparasitado, cojea de una pata…" autocomplete="off">
        </label>
      </details>
      <p class="error" hidden></p>
      <div class="row-end">
        ${nuevo ? '' : '<button type="button" class="btn btn-small btn-ghost btn-danger" data-del>Borrar</button><span class="spacer"></span>'}
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn btn-green">Guardar</button>
      </div>
    </form>`, (dlg, close) => {
    const f = dlg.querySelector('form');
    const err = dlg.querySelector('.error');
    const lista = dlg.querySelector('.rac-list');
    if (nuevo) f.nombre.focus();
    const fail = m => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
    dlg.querySelector('[data-mas]')?.addEventListener('click', () => lista.insertAdjacentHTML('beforeend', filaRacion()));
    // Sugerencias de comida según la especie elegida
    const tipicas = dlg.querySelector('#tipicas');
    const pintarTipicas = () => {
      const usados = new Set([...dlg.querySelectorAll('.rac-row select')].map(s => porId[s.value]?.nombre.toLowerCase()).filter(Boolean));
      const lista = (COMIDAS_TIPICAS[f.especie.value] || COMIDAS_TIPICAS.otro).filter(([n]) => !usados.has(n.toLowerCase()));
      tipicas.innerHTML = lista.length
        ? lista.map(([n, c]) => `<button type="button" class="chip" data-tipica="${esc(n)}">${icon(CATEGORIAS.find(x => x.id === c)?.icono || 'caja', 18)}${esc(n)}</button>`).join('')
        : '<span class="hint">Ya tiene todas las comidas típicas.</span>';
    };
    f.addEventListener('change', e => { if (e.target.name === 'especie' || e.target.name === 'rac-recurso') pintarTipicas(); });
    tipicas.addEventListener('click', async e => {
      const b = e.target.closest('[data-tipica]');
      if (!b) return;
      const [n, cat, unidad] = (COMIDAS_TIPICAS[f.especie.value] || COMIDAS_TIPICAS.otro).find(([x]) => x === b.dataset.tipica);
      let rec = recursos.find(r => r.nombre.toLowerCase() === n.toLowerCase());
      if (!rec) {
        rec = await put('recursos', { nombre: n, categoria: cat, cantidad: 0, unidad, minimo: 0, notas: '' });
        recursos.push(rec); porId[rec.id] = rec;
        const opt = `<option value="${esc(rec.id)}">${esc(rec.nombre)} (${esc(rec.unidad)}) · ${esc(catNombre(rec.categoria))}</option>`;
        dlg.querySelectorAll('.rac-row select').forEach(s => s.insertAdjacentHTML('beforeend', opt));
        toast(`${n} apuntado en el granero (con 0 ${unidad}: recuerda poner cuánto tienes).`);
      }
      // Usa una fila vacía si la hay; si no, añade otra
      let row = [...dlg.querySelectorAll('.rac-row')].find(r => !r.querySelector('select').value);
      if (!row) { lista.insertAdjacentHTML('beforeend', filaRacion()); row = lista.lastElementChild; }
      row.querySelector('select').value = rec.id;
      row.querySelector('.rac-uni').textContent = rec.unidad;
      row.querySelector('input').focus();
      pintarTipicas();
    });
    pintarTipicas();
    dlg.addEventListener('click', e => {
      const q = e.target.closest('[data-quitar]');
      if (!q) return;
      if (lista.children.length > 1) q.closest('.rac-row').remove();
      else { const row = q.closest('.rac-row'); row.querySelector('select').value = ''; row.querySelector('input').value = ''; row.querySelector('.rac-uni').textContent = ''; }
      pintarTipicas();
    });
    dlg.addEventListener('change', e => {
      if (e.target.name === 'rac-recurso') e.target.closest('.rac-row').querySelector('.rac-uni').textContent = porId[e.target.value]?.unidad || '';
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const nombre = f.nombre.value.trim();
      const cuantos = parseNum(f.cuantos.value);
      if (!nombre) return fail('Ponle un nombre.');
      if (!(cuantos >= 1) || !Number.isInteger(cuantos)) return fail('¿Cuántos? Escribe un número entero (1 o más).');
      const raciones = [];
      for (const row of dlg.querySelectorAll('.rac-row')) {
        const recursoId = row.querySelector('select').value;
        const txt = row.querySelector('input').value.trim();
        if (!recursoId && !txt) continue;
        const cantidad = parseNum(txt);
        if (!recursoId) return fail('Elige de qué recurso es cada ración.');
        if (!(cantidad > 0)) return fail(`Escribe la cantidad de ${porId[recursoId].nombre} en cada toma.`);
        raciones.push({ recursoId, cantidad });
      }
      const nota = f.salud.value.trim();
      const datos = {
        ...a, nombre, especie: f.especie.value, cuantos, tomas: Number(f.tomas.value), raciones, notas: f.notas.value.trim(),
        salud: nota ? [...(a.salud || []), { fecha: new Date().toISOString(), texto: nota }] : (a.salud || []),
      };
      const g = await put('animales', datos);
      close();
      await repintar();
      toast(nuevo ? `${g.nombre} ${g.cuantos === 1 ? 'añadido' : 'añadidos'} al rancho.` : 'Ficha guardada.');
    });
    const del = dlg.querySelector('[data-del]');
    del?.addEventListener('click', async () => {
      if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = '¿Seguro? Pulsa otra vez'; return; }
      close();
      await quitarConDeshacer('animales', a.id, `${a.nombre} borrado.`, repintar);
    });
  });
}
