import { icon } from './icons.js';
import { all, count, isMemoryOnly } from './store.js';
import { esc, cant } from './ui.js';
import { vistaRecursos, montarRecursos, resumenRecursos } from './recursos.js';
import { vistaAnimales, montarAnimales, comidasDeHoy } from './animales.js';
import { vistaCultivos, montarCultivos, resumenCultivos, crecimiento } from './cultivos.js';
import { OPCIONES as FONDOS, fondoActual, elegirFondo, muestra } from './fondos.js';
import { vistaTareas, montarTareas, tareasDeHoy, estadoTarea } from './tareas.js';
export { toast } from './ui.js';

// Secciones de la app. Las que aún no están hechas muestran lo que tendrán.
export const SECCIONES = [
  { id: 'inicio', nombre: 'Inicio', icono: 'inicio' },
  {
    id: 'recursos', nombre: 'Recursos', icono: 'recursos', coleccion: 'recursos',
    lema: 'El granero: pienso, semillas, herramientas y todo lo que guardas.',
    tendra: ['Inventario con cantidades y unidades', 'Gastar y reponer en un toque', 'Aviso cuando algo se esté acabando', 'Historial de movimientos'],
  },
  {
    id: 'animales', nombre: 'Animales', icono: 'animales', coleccion: 'animales',
    lema: 'Tus animales y sus comidas del día.',
    tendra: ['Ficha de cada animal o grupo', 'Tomas de comida diarias', 'Descuento automático del pienso en Recursos', 'Notas de salud y veterinario'],
  },
  {
    id: 'cultivos', nombre: 'Cultivos', icono: 'cultivos', coleccion: 'cultivos',
    lema: 'Siembra y cosecha de cada parcela.',
    tendra: ['Parcelas y lo que hay plantado', 'Fechas de siembra y cosecha prevista', 'Registro de cosechas', 'Calendario por estaciones'],
  },
  {
    id: 'tareas', nombre: 'Tareas', icono: 'tareas', coleccion: 'tareas',
    lema: 'Limpieza y arreglos pendientes del rancho.',
    tendra: ['Limpiezas periódicas (cuadras, gallinero, bebederos)', 'Arreglos y mantenimiento', 'Tareas repetidas cada X días', 'Lista de hoy'],
  },
];

// ---- Fecha al estilo de las estaciones ----
const ESTACIONES = [
  { nombre: 'Primavera', desde: [2, 20] },
  { nombre: 'Verano', desde: [5, 21] },
  { nombre: 'Otoño', desde: [8, 22] },
  { nombre: 'Invierno', desde: [11, 21] },
];
export function estacion(d = new Date()) {
  const y = d.getFullYear();
  const inicios = ESTACIONES.flatMap(e => [
    { ...e, fecha: new Date(y - 1, e.desde[0], e.desde[1]) },
    { ...e, fecha: new Date(y, e.desde[0], e.desde[1]) },
  ]).filter(e => e.fecha <= d).sort((a, b) => b.fecha - a.fecha);
  const actual = inicios[0];
  const dia = Math.floor((new Date(y, d.getMonth(), d.getDate()) - actual.fecha) / 864e5) + 1;
  return { nombre: actual.nombre, dia };
}

function saludo(d = new Date()) {
  const h = d.getHours();
  if (h < 7) return '¡Qué madrugón!';
  if (h < 13) return '¡Buenos días!';
  if (h < 21) return '¡Buenas tardes!';
  return '¡Buenas noches!';
}

// ---- Navegación por #seccion (funciona en cualquier alojamiento y sin conexión) ----
// Inicio solo necesita el selector de fondo
const montarInicio = (main, repintar) => main.addEventListener('click', async e => {
  const b = e.target.closest('[data-fondo]');
  if (!b) return;
  await elegirFondo(b.dataset.fondo);
  repintar();
});
const VISTAS = { recursos: [vistaRecursos, montarRecursos], animales: [vistaAnimales, montarAnimales], cultivos: [vistaCultivos, montarCultivos], tareas: [vistaTareas, montarTareas] };
const actual = () => {
  const id = location.hash.replace(/^#\/?/, '');
  return SECCIONES.find(s => s.id === id) || SECCIONES[0];
};

function pintarNav() {
  const sec = actual();
  document.getElementById('nav').innerHTML = SECCIONES.map(s => `
    <a class="nav-item${s === sec ? ' is-active' : ''}" href="#${s.id}" ${s === sec ? 'aria-current="page"' : ''}>
      ${icon(s.icono, 28)}<span>${s.nombre}</span>
    </a>`).join('');
}

async function vistaInicio() {
  const d = new Date();
  const est = estacion(d);
  const [cuentas, { bajos }, comidas, cult, tareas, cultivos] = await Promise.all([
    Promise.all(SECCIONES.filter(s => s.coleccion).map(async s => [s, await count(s.coleccion)])),
    resumenRecursos(), comidasDeHoy(), resumenCultivos(), tareasDeHoy(), all('cultivos'),
  ]);
  const pendientes = comidas.filter(c => !c.hecha).length;
  const listos = cultivos.filter(c => crecimiento(c).lista);

  // Lista de hoy: todo lo que toca, de todas las secciones
  const hoy = [];
  if (pendientes) hoy.push(['animales', 'cuenco', `${pendientes} ${pendientes === 1 ? 'comida pendiente' : 'comidas pendientes'}`, comidas.filter(c => !c.hecha).map(c => c.animal.nombre).filter((n, i, a) => a.indexOf(n) === i).join(', ')]);
  for (const t of tareas.slice(0, 6)) {
    const atrasada = estadoTarea(t).grupo === 'atrasada';
    hoy.push(['tareas', t.tipo === 'arreglo' ? 'llave' : t.tipo === 'limpieza' ? 'escoba' : 'reloj', t.titulo, `${atrasada ? 'Atrasada' : 'Para hoy'}${t.lugar ? ` · ${t.lugar}` : ''}${t.urgente ? ' · urgente' : ''}`, atrasada || t.urgente]);
  }
  if (tareas.length > 6) hoy.push(['tareas', 'reloj', `${tareas.length - 6} tareas más`, '']);
  if (listos.length) hoy.push(['cultivos', 'cesta', listos.length === 1 ? `Cosechar ${listos[0].cultivo.toLowerCase()}` : `Cosechar ${listos.length} cultivos`, listos.map(c => c.cultivo + (c.parcela ? ` (${c.parcela})` : '')).join(', ')]);
  if (bajos.length) hoy.push(['recursos', 'recursos', `Reponer ${bajos.length} ${bajos.length === 1 ? 'cosa' : 'cosas'} del granero`, bajos.map(r => `${r.nombre} (${cant(r.cantidad, r.unidad)})`).join(', '), true]);

  const tileTxt = (s, n) => {
    if (s.id === 'recursos' && bajos.length) return `<b class="txt-low">${bajos.length} por reponer</b>`;
    if (s.id === 'animales' && comidas.length) return pendientes ? `<b class="txt-low">${pendientes} ${pendientes === 1 ? 'comida pendiente' : 'comidas pendientes'}</b>` : '¡Todos comidos!';
    if (s.id === 'cultivos' && cult.creciendo) return cult.listas ? `<b class="txt-ready">${cult.listas} ${cult.listas === 1 ? 'lista' : 'listas'} para cosechar</b>` : `${cult.creciendo} creciendo`;
    if (s.id === 'tareas' && n) return tareas.length ? `<b class="txt-low">${tareas.length} para hoy</b>` : 'Al día';
    return n ? `${n} ${n === 1 ? 'registro' : 'registros'}` : 'Aún vacío';
  };

  return `
    <section class="panel panel-wood hero">
      <div class="hero-sun">${icon('sol', 48)}</div>
      <div>
        <h1>${saludo(d)}</h1>
        <p>Hoy es el día ${est.dia} de ${est.nombre.toLowerCase()}. ${hoy.length ? 'Esto es lo que toca en el rancho.' : 'Todo en orden por el rancho.'}</p>
      </div>
    </section>
    <section class="panel">
      <h2>Para hoy</h2>
      ${hoy.length ? `<ul class="today">${hoy.map(([sec, ic, titulo, sub, alerta]) => `
        <li><a href="#${sec}" class="today-row${alerta ? ' is-alert' : ''}">${icon(ic, 32)}<span><b>${esc(titulo)}</b>${sub ? `<span class="task-sub">${esc(sub)}</span>` : ''}</span><span class="today-go" aria-hidden="true">›</span></a></li>`).join('')}
      </ul>` : cuentas.some(([, n]) => n)
        ? '<p class="feed-all">¡Todo hecho por hoy! Disfruta del rancho.</p>'
        : '<p>¡Hola! Empieza apuntando lo que tienes en <a href="#recursos">Recursos</a> y tus <a href="#animales">Animales</a>; aquí verás cada día lo que toca.</p>'}
    </section>
    <div class="grid">
      ${cuentas.map(([s, n]) => `
        <a class="panel tile" href="#${s.id}">
          ${icon(s.icono, 48)}
          <span class="tile-name">${s.nombre}</span>
          <span class="tile-count">${tileTxt(s, n)}</span>
        </a>`).join('')}
    </div>
    <section class="panel">
      <h2>Fondo del rancho</h2>
      <div class="fondos" role="radiogroup" aria-label="Fondo de la app">
        ${FONDOS.map(f => `<button class="fondo${f.id === fondoActual ? ' is-on' : ''}" role="radio" aria-checked="${f.id === fondoActual}" data-fondo="${f.id}"><span class="fondo-img" style="${muestra(f.id)}"></span><span>${f.nombre}</span></button>`).join('')}
      </div>
    </section>
    <section class="panel panel-note">
      ${isMemoryOnly()
        ? '<p><strong>Modo de prueba.</strong> Este navegador no deja guardar datos aquí, así que lo que apuntes se borra al cerrar la página. Instalada en el móvil, Ranchito guarda todo en el dispositivo.</p>'
        : '<p><strong>Todo se guarda en este dispositivo.</strong> Puedes usar Ranchito en el campo aunque no haya cobertura.</p>'}
    </section>`;
}

function vistaSeccion(s) {
  return `
    <section class="panel panel-wood section-head">
      ${icon(s.icono, 48)}
      <div>
        <h1>${s.nombre}</h1>
        <p>${s.lema}</p>
      </div>
    </section>
    <section class="panel">
      <h2>Próximamente</h2>
      <p>Esta sección está en construcción. Tendrá:</p>
      <ul class="list">${s.tendra.map(t => `<li>${t}</li>`).join('')}</ul>
    </section>`;
}

async function pintar(mismaVista = false) {
  const sec = actual();
  pintarNav();
  const v = VISTAS[sec.id];
  const html = sec.id === 'inicio' ? await vistaInicio() : v ? await v[0](sec) : vistaSeccion(sec);
  if (sec !== actual()) return; // se cambió de sección mientras tanto
  // Una vista nueva sustituye al <main> para soltar los eventos de la anterior
  const main = document.getElementById('vista');
  const fresh = main.cloneNode(false);
  fresh.innerHTML = html;
  main.replaceWith(fresh);
  (sec.id === 'inicio' ? montarInicio : v?.[1])?.(fresh, () => pintar(true));
  document.title = sec.id === 'inicio' ? 'Ranchito' : `${sec.nombre} · Ranchito`;
  if (!mismaVista) { fresh.focus({ preventScroll: true }); scrollTo(0, 0); }
}

function pintarFecha() {
  const d = new Date();
  const est = estacion(d);
  const dia = d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  document.getElementById('fecha').textContent = `${dia} · ${est.nombre}, día ${est.dia}`;
}

export function startApp() {
  pintarFecha();
  setInterval(pintarFecha, 60_000);
  addEventListener('hashchange', () => pintar());
  // Al volver a la app otro día (p. ej. a la mañana siguiente) se recalcula todo
  let dia = new Date().toDateString();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || dia === new Date().toDateString()) return;
    dia = new Date().toDateString();
    pintarFecha();
    if (!document.querySelector('dialog[open]')) pintar(true);
  });
  pintar();
}
