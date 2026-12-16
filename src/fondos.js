// Fondos de la app: baldosas pixel art que se repiten detrás del contenido.
// Cada baldosa es una cuadrícula de letras (como los iconos) dibujada a 4 px por «píxel».
import { getSetting, setSetting } from './store.js';
import { estacion } from './app.js';

const P = 4; // tamaño de cada píxel de la baldosa

const FONDOS = {
  hierba: {
    nombre: 'Hierba',
    pal: { '.': '#6aa52c', g: '#86c23f', d: '#4e8a1e' },
    grid: [
      '................',
      '..g.............',
      '.gg.........d...',
      '............d...',
      '.......d........',
      '................',
      '...........g....',
      '..........gg....',
      '................',
      '...d............',
      '...dd...........',
      '.............d..',
      '......g.........',
      '................',
      '.............g..',
      '................',
    ],
  },
  huerto: {
    nombre: 'Huerto',
    pal: { '.': '#9a6534', s: '#7a4a22', l: '#b07a45', g: '#7cc23a', G: '#4e8a1e', r: '#d8452f' },
    grid: [
      '................',
      '...g.......g....',
      '..gGg.....gGg...',
      'llllllllllllllll',
      'ssssssssssssssss',
      '................',
      '.......r........',
      '......gGg.......',
      'llllllllllllllll',
      'ssssssssssssssss',
      '................',
      '..g.......g.....',
      '.gGg.....gGg....',
      'llllllllllllllll',
      'ssssssssssssssss',
      '................',
    ],
  },
  trigo: {
    nombre: 'Campo de trigo',
    pal: { '.': '#d9a83a', y: '#f2d36b', o: '#b8862a', k: '#9c6f22' },
    grid: [
      '.y.....y.....y..',
      'yoy...yoy...yoy.',
      '.y.....y.....y..',
      '.o..y..o..y..o..',
      '.o.yoy.o.yoy.o..',
      '.o..y..o..y..o..',
      '.o..o..o..o..o..',
      'ko..o.ko..o.ko..',
      '....o.....o.....',
      '...ko....ko.....',
      'y.....y.....y...',
      'oy...yoy...yoy..',
      'y.....y.....y...',
      'o..y..o..y..o..y',
      'o.yoy.o.yoy.o.yo',
      'o..y..o..y..o..y',
    ],
  },
  prado: {
    nombre: 'Prado con animales',
    pal: { '.': '#6aa52c', g: '#86c23f', d: '#4e8a1e', w: '#fffaf0', k: '#3b2412', r: '#c8452f', o: '#e08a2c', y: '#f2c94c', p: '#e98fb0', s: '#d9dee3' },
    grid: [
      '........................',
      '..r.....................',
      '.www...........y........',
      'wwkw..........yoy.......',
      'wwwoo..........y........',
      '.www....................',
      '..o.o.......g...........',
      '...........gg...........',
      '......................d.',
      '.....p...............dd.',
      '....pyp.................',
      '.....p.........ss.......',
      '..............swws......',
      '.............swwwwk.....',
      '.d...........swwwwkk....',
      '.dd...........swws......',
      '...............k.k......',
      '........................',
      '........g...........y...',
      '.......gg..........yoy..',
      '....................y...',
      '..y.....................',
      '.yoy..........d.........',
      '..y...........dd........',
    ],
  },
  corral: {
    nombre: 'Corral',
    pal: { '.': '#6aa52c', g: '#86c23f', w: '#c68642', W: '#8b5a2b', k: '#5a3416', t: '#b98a52', T: '#a0703c' },
    grid: [
      '................',
      '..g.......g.....',
      '.kk.....kk......',
      '.wk.....wk......',
      'kwkkkkkkwkkkkkkk',
      'wwwwwwwwwwwwwwww',
      'WwkWWWWWwkWWWWWW',
      '.wk.....wk......',
      'kwkkkkkkwkkkkkkk',
      'wwwwwwwwwwwwwwww',
      'WwkWWWWWwkWWWWWW',
      '.wk.....wk......',
      'ttttttttttttTttt',
      'tTttttTtttttttTt',
      'ttttTttttttTtttt',
      'tttttttTtttttttt',
    ],
  },
  nieve: {
    nombre: 'Nieve',
    pal: { '.': '#e8eff4', b: '#cddbe6', w: '#ffffff', g: '#2f6b3a', G: '#3f8a4a', k: '#5a3416' },
    grid: [
      '................',
      '..w.........b...',
      '.......g........',
      '......gGg.......',
      '.....gGwGg......',
      '......gGg.......',
      '.....gGGGg......',
      '....gGwGGGg.....',
      '.......k........',
      '..b.............',
      '............w...',
      '..........w.....',
      '.w..............',
      '.........b......',
      '.....w..........',
      '................',
    ],
  },
};

// Las estaciones eligen fondo solas
const POR_ESTACION = { Primavera: 'prado', Verano: 'trigo', Otoño: 'huerto', Invierno: 'nieve' };

// En el estilo «Sencillo» cada fondo es un color liso, y se llama por su color
const COLORES = { hierba: 'Verde pistacho', huerto: 'Arena', trigo: 'Vainilla', prado: 'Menta', corral: 'Melocotón', nieve: 'Azul hielo', estacion: 'Según la estación' };
export const OPCIONES = [
  ...Object.entries(FONDOS).map(([id, f]) => ({ id, nombre: f.nombre, color: COLORES[id] })),
  { id: 'estacion', nombre: 'Según la estación', color: COLORES.estacion },
];

const cache = {};
export function urlFondo(id) {
  if (cache[id]) return cache[id];
  const f = FONDOS[id];
  const w = f.grid[0].length, h = f.grid.length;
  let rects = `<rect width="${w * P}" height="${h * P}" fill="${f.pal['.']}"/>`;
  f.grid.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && f.pal[ch]) rects += `<rect x="${x * P}" y="${y * P}" width="${P}" height="${P}" fill="${f.pal[ch]}"/>`;
  }));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * P}" height="${h * P}" shape-rendering="crispEdges">${rects}</svg>`;
  return (cache[id] = { url: `url('data:image/svg+xml,${encodeURIComponent(svg)}')`, color: f.pal['.'], size: `${w * P}px ${h * P}px` });
}

const real = id => (id === 'estacion' ? POR_ESTACION[estacion().nombre] : FONDOS[id] ? id : 'hierba');

export function aplicarFondo(id) {
  const f = urlFondo(real(id));
  const b = document.body.style;
  b.backgroundColor = f.color;
  b.backgroundImage = f.url;
  b.backgroundSize = f.size;
  document.body.dataset.fondo = real(id);
}

export let fondoActual = 'hierba';
export async function cargarFondo() {
  fondoActual = (await getSetting('fondo').catch(() => null)) || 'hierba';
  aplicarFondo(fondoActual);
}
export async function elegirFondo(id) {
  fondoActual = id;
  aplicarFondo(id);
  await setSetting('fondo', id);
}

// Miniatura para el selector
export const muestra = id => {
  const f = urlFondo(real(id));
  return `background-color:${f.color};background-image:${f.url};background-size:${f.size}`;
};

// ---- Estilo de la app: «pixel» (predeterminado) o «sencillo» ----
export const ESTILOS = [
  { id: 'pixel', nombre: 'Pixel', nota: 'Predeterminado' },
  { id: 'sencillo', nombre: 'Sencillo', nota: 'Letra normal y bordes redondeados' },
];
export let estiloActual = 'pixel';
const aplicarEstilo = id => {
  estiloActual = ESTILOS.some(e => e.id === id) ? id : 'pixel';
  document.documentElement.dataset.estilo = estiloActual;
};
export async function cargarEstilo() {
  aplicarEstilo(await getSetting('estilo').catch(() => null));
}
export async function elegirEstilo(id) {
  aplicarEstilo(id);
  await setSetting('estilo', estiloActual);
}
