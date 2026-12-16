// Módulo de cultivos: siembras por parcela, cuándo se cosecha y lo que se recoge.
// Sembrar puede gastar semillas del granero y cosechar puede guardar lo recogido en él.
import { icon } from './icons.js';
import { all, get, put, remove } from './store.js';
import { esc, num, cant, parseNum, hoyISO, toast, openDialog, botonQuitar, confirmarQuitar, quitarConDeshacer } from './ui.js';
import { gastar, deshacerMovimiento } from './recursos.js';

// Días aproximados de siembra a cosecha (orientativos: cada ficha se puede cambiar)
export const CATALOGO = [
  ['Tomate', 90], ['Pimiento', 100], ['Berenjena', 100], ['Calabacín', 60], ['Pepino', 60],
  ['Lechuga', 60], ['Espinaca', 45], ['Acelga', 60], ['Col', 100], ['Brócoli', 90],
  ['Zanahoria', 80], ['Rábano', 30], ['Remolacha', 70], ['Cebolla', 120], ['Ajo', 210], ['Puerro', 130],
  ['Patata', 110], ['Judía verde', 70], ['Haba', 150], ['Guisante', 90], ['Garbanzo', 120],
  ['Maíz', 100], ['Trigo', 240], ['Cebada', 210], ['Alfalfa', 60],
  ['Fresa', 120], ['Sandía', 90], ['Melón', 90], ['Calabaza', 110],
];
const diasDe = nombre => CATALOGO.find(([n]) => n.toLowerCase() === nombre.trim().toLowerCase())?.[1];

// ---- Fechas locales (AAAA-MM-DD) ----
const aFecha = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const masDias = (iso, n) => { const d = aFecha(iso); d.setDate(d.getDate() + n); return hoyISO(d); };
const entre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5);
// Muestra el año solo si no es el actual (o si se pide)
const fechaTxt = (iso, año = false) => aFecha(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(año || aFecha(iso).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
const mesTxt = iso => { const t = aFecha(iso).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };

// Estado de una siembra hoy
export function crecimiento(s, hoy = hoyISO()) {
  const total = Math.max(1, Number(s.diasCosecha) || 1);
  const pasados = Math.max(0, entre(s.fechaSiembra, hoy));
  const cosecha = masDias(s.fechaSiembra, total);
  const faltan = entre(hoy, cosecha);
  const pct = Math.min(100, Math.round((pasados / total) * 100));
  const fase = s.estado !== 'creciendo' ? 3 : pct >= 100 ? 3 : pct >= 50 ? 2 : pct >= 15 ? 1 : 0;
  return { pct, faltan, cosecha, fase, lista: s.estado === 'creciendo' && faltan <= 0 };
}

export async function resumenCultivos() {
  const ss = (await all('cultivos')).filter(s => s.estado === 'creciendo');
  return { creciendo: ss.length, listas: ss.filter(s => crecimiento(s).lista).length };
}

const totalCosechado = s => {
  const porUnidad = {};
  for (const c of s.cosechas || []) porUnidad[c.unidad] = (porUnidad[c.unidad] || 0) + c.cantidad;
  return Object.entries(porUnidad).map(([u, n]) => cant(n, u)).join(' + ');
};

// ---- Vista ----
const vista = { parcela: '' };

function tarjeta(s) {
  const c = crecimiento(s);
  const cosechado = totalCosechado(s);
  const cuando = c.lista
    ? (c.faltan === 0 ? '¡Lista para cosechar hoy!' : `Lista desde hace ${-c.faltan} ${c.faltan === -1 ? 'día' : 'días'}`)
    : c.faltan === 1 ? 'Se cosecha mañana' : `Cosecha hacia el ${fechaTxt(c.cosecha)} · faltan ${c.faltan} días`;
  return `
    <article class="panel crop${c.lista ? ' crop-ready' : ''}" data-id="${esc(s.id)}">
      <button class="res-main" data-act="ficha" aria-label="Ficha de ${esc(s.cultivo)}">
        ${icon('fase' + c.fase, 40)}
        <span class="res-text">
          <span class="res-name">${esc(s.cultivo)}</span>
          <span class="res-cat">${esc(s.parcela || 'Sin parcela')} · sembrado el ${fechaTxt(s.fechaSiembra)}</span>
        </span>
      </button>
      <div class="meter meter-${c.lista ? 'ok' : 'mid'}" role="img" aria-label="Crecimiento ${c.pct}%"><span style="width:${c.pct}%"></span></div>
      <p class="crop-when${c.lista ? ' txt-ready' : ''}">${cuando}</p>
      ${cosechado ? `<p class="crop-got">${icon('cesta', 18)}Recogido: ${esc(cosechado)}</p>` : ''}
      <div class="res-actions">
        ${botonQuitar(s.cultivo)}
        <button class="btn btn-small btn-ghost" data-act="ficha">Ficha</button>
        <button class="btn btn-small btn-green" data-act="cosechar">${icon('cesta', 18)}Cosechar</button>
      </div>
    </article>`;
}

export async function vistaCultivos(seccion) {
  const todas = await all('cultivos');
  const activas = todas.filter(s => s.estado === 'creciendo');
  const acabadas = todas.filter(s => s.estado !== 'creciendo').sort((a, b) => (b.fechaFin || '').localeCompare(a.fechaFin || ''));
  const parcelas = [...new Set(activas.map(s => s.parcela || 'Sin parcela'))].sort((a, b) => a.localeCompare(b, 'es'));
  if (vista.parcela && !parcelas.includes(vista.parcela)) vista.parcela = '';
  const lista = activas
    .filter(s => !vista.parcela || (s.parcela || 'Sin parcela') === vista.parcela)
    .sort((a, b) => crecimiento(a).faltan - crecimiento(b).faltan);
  const listas = activas.filter(s => crecimiento(s).lista);

  const cabecera = `
    <section class="panel panel-wood section-head">
      ${icon(seccion.icono, 48)}
      <div>
        <h1>${seccion.nombre}</h1>
        <p>${activas.length ? `${activas.length} ${activas.length === 1 ? 'siembra creciendo' : 'siembras creciendo'} en ${parcelas.length} ${parcelas.length === 1 ? 'parcela' : 'parcelas'}${listas.length ? `, ${listas.length} ${listas.length === 1 ? 'lista' : 'listas'} para cosechar` : ''}.` : seccion.lema}</p>
      </div>
    </section>`;

  if (!todas.length) {
    return cabecera + `
      <section class="panel empty">
        ${icon('fase1', 64)}
        <h2>Aún no has sembrado nada</h2>
        <p>Apunta cada siembra con su parcela y su fecha. Ranchito calcula cuándo estará lista, te avisa y lleva la cuenta de lo que cosechas.</p>
        <div class="row-center">
          <button class="btn" data-act="nuevo">+ Nueva siembra</button>
          <button class="btn btn-ghost" data-act="ejemplos">Cargar ejemplos</button>
        </div>
      </section>`;
  }

  // Calendario: próximas cosechas agrupadas por mes
  const porMes = {};
  for (const s of activas) {
    const c = crecimiento(s);
    const clave = c.lista ? '0000-00' : c.cosecha.slice(0, 7);
    (porMes[clave] ||= []).push({ s, c });
  }
  const calendario = Object.keys(porMes).sort().map(k => `
    <li class="cal-mes">
      <h3>${k === '0000-00' ? 'Ya listas' : mesTxt(k + '-01')}</h3>
      <ul>${porMes[k].sort((x, y) => x.c.faltan - y.c.faltan).map(({ s, c }) => `
        <li>${icon('fase' + c.fase, 20)}<b>${esc(s.cultivo)}</b><span>${esc(s.parcela || '')}</span><span class="cal-d">${c.lista ? 'ya' : fechaTxt(c.cosecha)}</span></li>`).join('')}
      </ul>
    </li>`).join('');

  return cabecera + `
    ${listas.length ? `
      <section class="panel panel-ready">
        <h2>Listo para cosechar</h2>
        <p>${listas.map(s => `<b>${esc(s.cultivo)}</b>${s.parcela ? ` (${esc(s.parcela)})` : ''}`).join(', ')}.</p>
      </section>` : ''}
    <div class="toolbar">
      <h2 class="toolbar-title">Sembrado</h2>
      <button class="btn" data-act="nuevo">+ Sembrar</button>
    </div>
    ${parcelas.length > 1 ? `
      <div class="chips" role="group" aria-label="Filtrar por parcela">
        <button class="chip${!vista.parcela ? ' is-on' : ''}" data-parcela="">Todas</button>
        ${parcelas.map(p => `<button class="chip${vista.parcela === p ? ' is-on' : ''}" data-parcela="${esc(p)}">${esc(p)}</button>`).join('')}
      </div>` : ''}
    <div class="res-grid">${lista.length ? lista.map(tarjeta).join('') : '<p class="panel">No hay nada creciendo ahora mismo.</p>'}</div>
    ${activas.length ? `<section class="panel"><h2>Calendario de cosechas</h2><ul class="cal">${calendario}</ul></section>` : ''}
    ${acabadas.length ? `
      <section class="panel">
        <details class="hist">
          <summary>Terminadas (${acabadas.length})</summary>
          <ul class="movs">${acabadas.map(s => `
            <li class="mov" data-id="${esc(s.id)}">
              <span class="mov-q">${icon(s.estado === 'perdido' ? 'fase0' : 'cesta', 20)}</span>
              <span class="mov-t"><b>${esc(s.cultivo)}</b> ${esc(s.parcela || '')} · ${s.estado === 'perdido' ? 'perdido' : esc(totalCosechado(s) || 'sin apuntar cantidad')}</span>
              <span class="task-tools">${botonQuitar(s.cultivo)}<button class="btn btn-small btn-ghost" data-act="ficha">Ver</button></span>
            </li>`).join('')}
          </ul>
        </details>
      </section>` : ''}`;
}

export function montarCultivos(main, repintar) {
  main.addEventListener('click', async e => {
    const chip = e.target.closest('[data-parcela]');
    if (chip) { vista.parcela = chip.dataset.parcela; return repintar(); }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'nuevo') return ficha(null, repintar);
    if (act === 'ejemplos') return cargarEjemplos(repintar);
    const id = b.closest('[data-id]')?.dataset.id;
    const s = id && await get('cultivos', id);
    if (!s) return;
    if (act === 'quitar') return confirmarQuitar(b) && quitarConDeshacer('cultivos', s.id, `${s.cultivo} quitado.`, repintar);
    if (act === 'ficha') return ficha(s, repintar);
    if (act === 'cosechar') return cosechar(s, repintar);
  });
}

async function cargarEjemplos(repintar) {
  const hoy = hoyISO();
  const ej = [
    { cultivo: 'Ajo', parcela: 'Huerto de casa', fechaSiembra: masDias(hoy, -40), diasCosecha: 210 },
    { cultivo: 'Haba', parcela: 'Huerto de casa', fechaSiembra: masDias(hoy, -30), diasCosecha: 150 },
    { cultivo: 'Lechuga', parcela: 'Bancal 1', fechaSiembra: masDias(hoy, -58), diasCosecha: 60 },
    { cultivo: 'Espinaca', parcela: 'Bancal 1', fechaSiembra: masDias(hoy, -50), diasCosecha: 45 },
    { cultivo: 'Trigo', parcela: 'Campo grande', fechaSiembra: masDias(hoy, -20), diasCosecha: 240 },
  ];
  for (const s of ej) await put('cultivos', { ...s, estado: 'creciendo', cosechas: [], notas: '' });
  toast('Ejemplos cargados. Cámbialos o bórralos cuando quieras.');
  repintar();
}

// ---- Cosechar ----
async function cosechar(s, repintar) {
  const recursos = await all('recursos');
  const cosechaRec = recursos.filter(r => r.categoria === 'cosecha');
  const ultimaUnidad = s.cosechas?.at(-1)?.unidad || 'kg';
  const sugerido = cosechaRec.find(r => r.nombre.toLowerCase() === s.cultivo.toLowerCase());
  openDialog(`
    <form method="dialog" class="form">
      <div class="dialog-head">${icon('cesta', 40)}<div><h2>Cosechar</h2><p>${esc(s.cultivo)}${s.parcela ? ` · ${esc(s.parcela)}` : ''}</p></div></div>
      <div class="cols">
        <label>Cantidad recogida
          <input name="cantidad" inputmode="decimal" placeholder="0" autocomplete="off">
        </label>
        <label>Unidad
          <select name="unidad">${['kg', 'unidades', 'cajas', 'manojos', 'sacos', 'balas'].map(u => `<option${u === ultimaUnidad ? ' selected' : ''}>${u}</option>`).join('')}</select>
        </label>
      </div>
      <label class="check"><input type="checkbox" name="granero" ${sugerido ? 'checked' : ''}> Guardarlo en el granero ${sugerido ? `(se suma a «${esc(sugerido.nombre)}»)` : `(como «${esc(s.cultivo)}», en Cosecha)`}</label>
      <label class="check"><input type="checkbox" name="fin" ${['Ajo', 'Cebolla', 'Patata', 'Trigo', 'Cebada', 'Zanahoria', 'Lechuga'].includes(s.cultivo) ? 'checked' : ''}> Es la última: la siembra se da por terminada</label>
      <label>Nota <span class="hint">(opcional)</span>
        <input name="nota" maxlength="120" placeholder="Ej.: buena calidad, algo de plaga…" autocomplete="off">
      </label>
      <p class="error" hidden></p>
      <div class="row-end">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn btn-green">Apuntar cosecha</button>
      </div>
    </form>`, (dlg, close) => {
    const f = dlg.querySelector('form');
    const err = dlg.querySelector('.error');
    f.cantidad.focus();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const txt = f.cantidad.value.trim();
      const n = txt ? parseNum(txt) : 0;
      if (!(n >= 0)) { err.textContent = 'La cantidad tiene que ser un número.'; err.hidden = false; return; }
      if (!n && !f.fin.checked) { err.textContent = 'Escribe cuánto has recogido (o marca que es la última).'; err.hidden = false; return; }
      const unidad = f.unidad.value;
      const antes = structuredClone(s);
      let movId = null, recCreado = null;
      if (n > 0 && f.granero.checked) {
        let rec = (await all('recursos')).find(r => r.categoria === 'cosecha' && r.nombre.toLowerCase() === s.cultivo.toLowerCase() && r.unidad === unidad);
        if (!rec) rec = recCreado = await put('recursos', { nombre: s.cultivo, categoria: 'cosecha', cantidad: 0, unidad, minimo: 0, notas: '' });
        const mov = await put('movimientos', { recursoId: rec.id, tipo: 'entrada', cantidad: n, unidad, nota: `Cosecha${s.parcela ? ` de ${s.parcela}` : ''}`, fecha: new Date().toISOString() });
        await put('recursos', { ...rec, cantidad: +(rec.cantidad + n).toFixed(3) });
        movId = mov.id;
      }
      const cosechas = n > 0 ? [...(s.cosechas || []), { fecha: hoyISO(), cantidad: n, unidad, nota: f.nota.value.trim() }] : (s.cosechas || []);
      const fin = f.fin.checked;
      await put('cultivos', { ...s, cosechas, ...(fin ? { estado: 'cosechado', fechaFin: hoyISO() } : {}) });
      close();
      await repintar();
      toast(fin ? `${s.cultivo}: ¡cosecha terminada!${n ? ` Recogido: ${cant(n, unidad)}.` : ''}` : `Apuntado: ${cant(n, unidad)} de ${s.cultivo}.`, 'Deshacer', async () => {
        if (movId) { const m = await get('movimientos', movId); if (m) await deshacerMovimiento(m); }
        if (recCreado) await remove('recursos', recCreado.id);
        await put('cultivos', antes);
        repintar();
        toast('Deshecho.');
      }, 6000);
    });
  });
}

// ---- Ficha: nueva siembra o editar ----
async function ficha(s, repintar) {
  const nuevo = !s;
  s = s || { cultivo: '', parcela: '', fechaSiembra: hoyISO(), diasCosecha: '', estado: 'creciendo', cosechas: [], notas: '' };
  const [todas, recursos] = await Promise.all([all('cultivos'), all('recursos')]);
  const parcelas = [...new Set(todas.map(x => x.parcela).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const semillas = recursos.filter(r => r.categoria === 'semillas').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const cosechas = s.cosechas || [];
  openDialog(`
    <form method="dialog" class="form">
      <h2>${nuevo ? 'Nueva siembra' : `${esc(s.cultivo)}`}</h2>
      <label>¿Qué has sembrado?
        <input name="cultivo" required maxlength="40" list="dl-cultivos" value="${esc(s.cultivo)}" placeholder="Ej.: Tomate" autocomplete="off">
        <datalist id="dl-cultivos">${CATALOGO.map(([n]) => `<option value="${n}">`).join('')}</datalist>
      </label>
      <label>Parcela <span class="hint">(huerto, bancal, campo…)</span>
        <input name="parcela" maxlength="40" list="dl-parcelas" value="${esc(s.parcela)}" placeholder="Ej.: Bancal 1" autocomplete="off">
        <datalist id="dl-parcelas">${parcelas.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
      </label>
      <div class="cols">
        <label>Fecha de siembra
          <input name="fecha" type="date" required value="${esc(s.fechaSiembra)}" max="${masDias(hoyISO(), 365)}">
        </label>
        <label>Días hasta cosecha
          <input name="dias" inputmode="numeric" required value="${esc(s.diasCosecha)}" placeholder="Ej.: 90" autocomplete="off">
        </label>
      </div>
      <p class="hint" id="cuando"></p>
      ${nuevo && semillas.length ? `
        <fieldset class="racs">
          <legend>Semillas del granero <span class="hint">(opcional: se descuentan al guardar)</span></legend>
          <div class="rac-row rac-row-2">
            <select name="semilla" aria-label="Semillas"><option value="">No gastar semillas</option>${semillas.map(r => `<option value="${esc(r.id)}">${esc(r.nombre)} (quedan ${esc(cant(r.cantidad, r.unidad))})</option>`).join('')}</select>
            <input name="semillaCant" inputmode="decimal" placeholder="Cantidad" aria-label="Cantidad de semillas" autocomplete="off">
          </div>
        </fieldset>` : ''}
      <label>Notas <span class="hint">(opcional)</span>
        <textarea name="notas" rows="2" maxlength="300" placeholder="Variedad, riego, abonado…">${esc(s.notas || '')}</textarea>
      </label>
      ${!nuevo && s.estado === 'creciendo' ? '<label class="check"><input type="checkbox" name="perdido"> Se ha perdido (helada, plaga…): darla por terminada</label>' : ''}
      ${!nuevo && s.estado !== 'creciendo' ? '<label class="check"><input type="checkbox" name="reabrir"> Volver a ponerla como creciendo</label>' : ''}
      ${cosechas.length ? `<details class="hist" open><summary>Cosechas (${cosechas.length})</summary><ul class="movs">${cosechas.map(c => `<li class="mov mov-entrada"><span class="mov-q">+${esc(cant(c.cantidad, c.unidad))}</span><span class="mov-t">${esc(c.nota || '')}</span><span class="mov-d">${fechaTxt(c.fecha, true)}</span></li>`).join('')}</ul></details>` : ''}
      <p class="error" hidden></p>
      <div class="row-end">
        ${nuevo ? '' : '<button type="button" class="btn btn-small btn-ghost btn-danger" data-del>Borrar</button><span class="spacer"></span>'}
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn btn-green">${nuevo ? 'Sembrar' : 'Guardar'}</button>
      </div>
    </form>`, (dlg, close) => {
    const f = dlg.querySelector('form');
    const err = dlg.querySelector('.error');
    const cuando = dlg.querySelector('#cuando');
    const fail = m => { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };
    if (nuevo) f.cultivo.focus();
    const calcular = () => {
      const d = parseNum(f.dias.value);
      cuando.textContent = f.fecha.value && d > 0 ? `Cosecha prevista: ${fechaTxt(masDias(f.fecha.value, Math.round(d)), true)} (aprox.)` : '';
    };
    // Al elegir un cultivo conocido se rellenan los días (si no los has escrito tú)
    let diasTocados = !nuevo;
    f.dias.addEventListener('input', () => { diasTocados = true; calcular(); });
    f.fecha.addEventListener('input', calcular);
    f.cultivo.addEventListener('input', () => { const d = diasDe(f.cultivo.value); if (d && !diasTocados) f.dias.value = d; calcular(); });
    calcular();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const cultivo = f.cultivo.value.trim();
      const dias = parseNum(f.dias.value);
      if (!cultivo) return fail('Escribe qué has sembrado.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(f.fecha.value)) return fail('Elige la fecha de siembra.');
      if (!(dias >= 1) || !Number.isInteger(dias)) return fail('Los días hasta la cosecha tienen que ser un número entero (1 o más).');
      let semillaMov = null;
      if (f.semilla?.value) {
        const n = parseNum(f.semillaCant.value);
        if (!(n > 0)) return fail('Escribe cuántas semillas has gastado (o elige «No gastar semillas»).');
        const r = await gastar(f.semilla.value, n, `Siembra de ${cultivo}${f.parcela.value.trim() ? ` en ${f.parcela.value.trim()}` : ''}`);
        semillaMov = r?.mov.id || null;
      }
      const datos = { ...s, cultivo: cultivo[0].toUpperCase() + cultivo.slice(1), parcela: f.parcela.value.trim(), fechaSiembra: f.fecha.value, diasCosecha: dias, notas: f.notas.value.trim(), ...(semillaMov ? { semillaMov } : {}) };
      if (f.perdido?.checked) Object.assign(datos, { estado: 'perdido', fechaFin: hoyISO() });
      if (f.reabrir?.checked) Object.assign(datos, { estado: 'creciendo', fechaFin: null });
      const g = await put('cultivos', datos);
      close();
      await repintar();
      toast(nuevo ? `¡${g.cultivo} sembrado!` : 'Siembra guardada.');
    });
    const del = dlg.querySelector('[data-del]');
    del?.addEventListener('click', async () => {
      if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = '¿Seguro? Pulsa otra vez'; return; }
      close();
      await quitarConDeshacer('cultivos', s.id, `${s.cultivo} borrado.`, repintar);
    });
  });
}
