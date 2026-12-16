// Ajustes: fondo de la app, copia de seguridad y borrado de datos.
import { icon } from './icons.js';
import { count, volcar, restaurar, isMemoryOnly } from './store.js';
import { esc, toast, openDialog, hoyISO } from './ui.js';
import { OPCIONES as FONDOS, fondoActual, elegirFondo, muestra, ESTILOS, estiloActual, elegirEstilo } from './fondos.js';

// Qué se borra con cada botón (cada sección se lleva también sus registros)
const PARTES = [
  { id: 'recursos', nombre: 'Recursos', icono: 'recursos', cols: ['recursos', 'movimientos'], que: 'el granero y su historial' },
  { id: 'animales', nombre: 'Animales', icono: 'animales', cols: ['animales', 'comidas'], que: 'las fichas y las comidas apuntadas' },
  { id: 'cultivos', nombre: 'Cultivos', icono: 'cultivos', cols: ['cultivos'], que: 'siembras y cosechas' },
  { id: 'tareas', nombre: 'Tareas', icono: 'tareas', cols: ['tareas'], que: 'tareas y su historial' },
];
const TODO = PARTES.flatMap(p => p.cols);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export async function vistaAjustes(seccion) {
  const n = Object.fromEntries(await Promise.all(PARTES.map(async p => [p.id, await count(p.cols[0])])));
  const total = Object.values(n).reduce((a, b) => a + b, 0);
  return `
    <section class="panel panel-wood section-head">
      ${icon(seccion.icono, 48)}
      <div>
        <h1>${seccion.nombre}</h1>
        <p>${seccion.lema}</p>
      </div>
    </section>
    <section class="panel">
      <h2>Estilo de la app</h2>
      <p class="hint">Si prefieres un aspecto sin pixel art, elige «Sencillo». Puedes volver cuando quieras.</p>
      <div class="estilos" role="radiogroup" aria-label="Estilo de la app">
        ${ESTILOS.map(e => `<button class="estilo estilo-${e.id}${e.id === estiloActual ? ' is-on' : ''}" role="radio" aria-checked="${e.id === estiloActual}" data-estilo="${e.id}"><span class="estilo-img" aria-hidden="true"><i></i><i></i><i></i></span><span>${e.nombre}<br><span class="hint">${e.nota}</span></span></button>`).join('')}
      </div>
    </section>
    <section class="panel">
      <h2>Fondo del rancho</h2>
      <p class="hint">${estiloActual === 'sencillo' ? 'En el estilo sencillo, cada fondo es un color suave.' : 'Elige el paisaje que se ve detrás de la app.'}</p>
      <div class="fondos" role="radiogroup" aria-label="Fondo de la app">
        ${FONDOS.map(f => `<button class="fondo${f.id === fondoActual ? ' is-on' : ''}" role="radio" aria-checked="${f.id === fondoActual}" data-fondo="${f.id}"><span class="fondo-img" style="${muestra(f.id)}"></span><span>${estiloActual === 'sencillo' ? f.color : f.nombre}</span></button>`).join('')}
      </div>
    </section>
    <section class="panel">
      <h2>Copia de seguridad</h2>
      <p>Tus datos solo están en este dispositivo. Guarda una copia en un archivo para pasarlos a otro móvil o por si borras algo sin querer.</p>
      <div class="row-wrap">
        <button class="btn" data-act="exportar"${total ? '' : ' disabled'}>Guardar copia</button>
        <label class="btn btn-ghost btn-file">Cargar copia<input type="file" accept=".json,application/json" data-act="importar"></label>
      </div>
    </section>
    <section class="panel">
      <h2>Borrar datos</h2>
      <p>Borra una sección o todo el rancho. Antes te pedirá que lo confirmes. El fondo elegido se mantiene.</p>
      <ul class="borrar">${PARTES.map(p => `
        <li class="borrar-row">
          ${icon(p.icono, 32)}
          <span><b>${p.nombre}</b><span class="task-sub">${n[p.id] ? `${plural(n[p.id], 'registro', 'registros')} · ${p.que}` : 'Vacío'}</span></span>
          <button class="btn btn-small btn-ghost btn-danger" data-borrar="${p.id}"${n[p.id] ? '' : ' disabled'}>Borrar</button>
        </li>`).join('')}
      </ul>
      <button class="btn btn-danger-solid" data-borrar="todo"${total ? '' : ' disabled'}>${icon('papelera', 18)}Borrar todos los datos</button>
    </section>
    <section class="panel panel-note">
      ${isMemoryOnly()
        ? '<p><strong>Modo de prueba.</strong> Este navegador no deja guardar datos aquí, así que lo que apuntes se borra al cerrar la página.</p>'
        : '<p><strong>Todo se guarda en este dispositivo.</strong> Si desinstalas la app o borras los datos del navegador, también se borra lo apuntado.</p>'}
    </section>`;
}

export function montarAjustes(main, repintar) {
  main.addEventListener('click', async e => {
    const st = e.target.closest('button[data-estilo]');
    if (st) { await elegirEstilo(st.dataset.estilo); return repintar(); }
    const f = e.target.closest('button[data-fondo]');
    if (f) { await elegirFondo(f.dataset.fondo); return repintar(); }
    const b = e.target.closest('[data-borrar]');
    if (b) return confirmarBorrado(b.dataset.borrar, repintar);
    if (e.target.closest('[data-act="exportar"]')) return exportar();
  });
  main.querySelector('[data-act="importar"]')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) importar(file, repintar);
  });
}

function confirmarBorrado(id, repintar) {
  const todo = id === 'todo';
  const p = PARTES.find(x => x.id === id);
  const cols = todo ? TODO : p.cols;
  openDialog(`
    <div class="form">
      <div class="dialog-head">${icon('papelera', 40)}<div><h2>${todo ? 'Borrar todo el rancho' : `Borrar ${esc(p.nombre)}`}</h2><p>${todo ? 'Recursos, animales, cultivos y tareas.' : esc(p.que[0].toUpperCase() + p.que.slice(1)) + '.'}</p></div></div>
      <p>Se borrará de este dispositivo. Si quieres conservarlo, guarda antes una copia.</p>
      <div class="row-end">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" class="btn btn-ghost" data-copia>Guardar copia</button>
        <button type="button" class="btn btn-danger-solid" data-si>Sí, borrar</button>
      </div>
    </div>`, (dlg, close) => {
    dlg.querySelector('[data-copia]').addEventListener('click', exportar);
    dlg.querySelector('[data-si]').addEventListener('click', async () => {
      const copia = await volcar(cols);
      await restaurar(Object.fromEntries(cols.map(c => [c, []])));
      close();
      await repintar();
      toast(todo ? 'Datos borrados. El rancho está vacío.' : `${p.nombre}: datos borrados.`, 'Deshacer', async () => { await restaurar(copia); repintar(); }, 10000);
    });
  });
}

async function exportar() {
  const copia = { app: 'ranchito', version: 1, fecha: new Date().toISOString(), datos: await volcar() };
  const blob = new Blob([JSON.stringify(copia, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: `ranchito-copia-${hoyISO()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Copia guardada en Descargas.');
}

async function importar(file, repintar) {
  let copia;
  try {
    copia = JSON.parse(await file.text());
    if (copia?.app !== 'ranchito' || typeof copia.datos !== 'object') throw new Error();
  } catch {
    return toast('Ese archivo no es una copia de Ranchito.');
  }
  const d = copia.datos;
  const resumen = PARTES.map(p => `${p.nombre}: ${(d[p.cols[0]] || []).length}`).join(' · ');
  const fecha = new Date(copia.fecha);
  openDialog(`
    <div class="form">
      <div class="dialog-head">${icon('caja', 40)}<div><h2>Cargar copia</h2><p>${isNaN(fecha) ? '' : `Del ${fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}`}</p></div></div>
      <p>${esc(resumen)}</p>
      <p>Lo que tienes ahora en el dispositivo se sustituye por lo de la copia.</p>
      <div class="row-end">
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="button" class="btn" data-si>Cargar</button>
      </div>
    </div>`, (dlg, close) => {
    dlg.querySelector('[data-si]').addEventListener('click', async () => {
      const antes = await volcar();
      await restaurar(Object.fromEntries(TODO.map(c => [c, Array.isArray(d[c]) ? d[c] : []])));
      close();
      await repintar();
      toast('Copia cargada.', 'Deshacer', async () => { await restaurar(antes); repintar(); }, 10000);
    });
  });
}
