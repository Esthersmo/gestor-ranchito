import { icon } from './icons.js';
import { count, isMemoryOnly } from './store.js';
import { esc, cant } from './ui.js';
import { vistaRecursos, montarRecursos, resumenRecursos } from './recursos.js';
import { vistaAnimales, montarAnimales, comidasDeHoy } from './animales.js';
import { vistaCultivos, montarCultivos, resumenCultivos } from './cultivos.js';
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
const VISTAS = { recursos: [vistaRecursos, montarRecursos], animales: [vistaAnimales, montarAnimales], cultivos: [vistaCultivos, montarCultivos] };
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
  const cuentas = await Promise.all(SECCIONES.filter(s => s.coleccion).map(async s => [s, await count(s.coleccion)]));
  const { bajos } = await resumenRecursos();
  const comidas = await comidasDeHoy();
  const pendientes = comidas.filter(c => !c.hecha).length;
  const cult = await resumenCultivos();
  return `
    <section class="panel panel-wood hero">
      <div class="hero-sun">${icon('sol', 56)}</div>
      <div>
        <h1>${saludo(d)}</h1>
        <p>Hoy es el día ${est.dia} de ${est.nombre.toLowerCase()}. Esto es lo que hay en el rancho.</p>
      </div>
    </section>
    ${bajos.length ? `
      <a class="panel panel-alert" href="#recursos">
        <h2>Por reponer</h2>
        <p>${bajos.map(r => `<b>${esc(r.nombre)}</b> (${esc(cant(r.cantidad, r.unidad))})`).join(', ')}.</p>
      </a>` : ''}
    <div class="grid">
      ${cuentas.map(([s, n]) => `
        <a class="panel tile" href="#${s.id}">
          ${icon(s.icono, 44)}
          <span class="tile-name">${s.nombre}</span>
          <span class="tile-count">${s.id === 'recursos' && bajos.length ? `<b class="txt-low">${bajos.length} por reponer</b>` : s.id === 'animales' && comidas.length ? (pendientes ? `<b class="txt-low">${pendientes} ${pendientes === 1 ? 'comida pendiente' : 'comidas pendientes'}</b>` : '¡Todos comidos!') : s.id === 'cultivos' && cult.creciendo ? (cult.listas ? `<b class="txt-ready">${cult.listas} ${cult.listas === 1 ? 'lista' : 'listas'} para cosechar</b>` : `${cult.creciendo} creciendo`) : n ? `${n} ${n === 1 ? 'registro' : 'registros'}` : 'Aún vacío'}</span>
        </a>`).join('')}
    </div>
    <section class="panel panel-note">
      ${isMemoryOnly()
        ? '<p><strong>Modo de prueba.</strong> Este navegador no deja guardar datos aquí, así que lo que apuntes se borra al cerrar la página. Instalada en el móvil, Ranchito guarda todo en el dispositivo.</p>'
        : '<p><strong>Todo se guarda en este dispositivo.</strong> Puedes usar Ranchito en el campo aunque no haya cobertura.</p>'}
    </section>`;
}

function vistaSeccion(s) {
  return `
    <section class="panel panel-wood section-head">
      ${icon(s.icono, 56)}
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
  v?.[1](fresh, () => pintar(true));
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
  pintar();
}
