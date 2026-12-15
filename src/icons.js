// Iconos pixel art propios, dibujados como cuadrículas de letras.
// Cada letra es un color de la paleta; el punto es transparente.
const PAL = {
  k: '#3b2412', // contorno
  w: '#8b5a2b', // madera
  W: '#c68642', // madera clara
  r: '#c8452f', // rojo
  R: '#e8704f', // rojo claro
  g: '#4e8a1e', // verde
  G: '#7cc23a', // verde claro
  y: '#f2c94c', // amarillo
  Y: '#fff1a8', // amarillo claro
  b: '#4f8fd6', // azul
  s: '#9aa3ad', // metal
  S: '#d9dee3', // metal claro
  c: '#f4e1b0', // pergamino
  C: '#fffaf0', // blanco
  o: '#e08a2c', // naranja
};

const GRIDS = {
  // Casa de campo
  inicio: [
    '.....kkkk.....',
    '....krrrrk....',
    '...krRRRRrk...',
    '..krRRRRRRrk..',
    '.krrrrrrrrrrk.',
    'kkkkkkkkkkkkkk',
    '.kWWWWWWWWWWk.',
    '.kWkkWWWWkkWk.',
    '.kWkbWWWWkbWk.',
    '.kWkkWkkWkkWk.',
    '.kWWWWkwkWWWk.',
    '.kWWWWkwkWWWk.',
    '.kkkkkkkkkkkk.',
  ],
  // Saco de grano
  recursos: [
    '.....kkkk.....',
    '....kckkck....',
    '.....kyyk.....',
    '....kccccK....',
    '...kccccccK...',
    '..kccccccccK..',
    '.kcccwwwwccck.',
    '.kccwccccwcck.',
    '.kcccwwwwccck.',
    '.kccccccccccK.',
    '.kccccccccccK.',
    '..kccccccccK..',
    '...kkkkkkkk...',
  ],
  // Gallina
  animales: [
    '.....rr.......',
    '....kRRk......',
    '...kCCCCk.....',
    '...kCkCCok....',
    '...kCCCCoo....',
    '...kCCCCk.....',
    '.kkCCCCCCkk...',
    'kCCCCCCCCCCk..',
    'kCCCSSSSCCCk..',
    '.kCCCSSSCCCk..',
    '..kCCCCCCCk...',
    '...kkkkkkk....',
    '....o...o.....',
  ],
  // Brote en la tierra
  cultivos: [
    '......kk......',
    '..kk.kGGk.kk..',
    '.kGGkkGGkkGGk.',
    '.kGGGkGgkGGGk.',
    '..kGGGggGGGk..',
    '...kkkggkkk...',
    '......gg......',
    '......gg......',
    '..kkkkkkkkkk..',
    '.kwwWwwwwWwwk.',
    'kwwwwwWwwwwwwk',
    'kwWwwwwwwwWwwk',
    '.kkkkkkkkkkkk.',
  ],
  // Martillo y escoba
  tareas: [
    '.kkkkk........',
    'kSSSSSk.......',
    'kSsssSkk......',
    '.kkkwkk.......',
    '....kwk.....kk',
    '....kwk....kyk',
    '....kwk...kyk.',
    '....kwk..kyk..',
    '....kwk.kyyk..',
    '....kwkkyyyyk.',
    '....kwkyyyyyk.',
    '....kwkkyyyk..',
    '....kkk.kkk...',
  ],
  // Sol (día) y luna (sin conexión no hace falta)
  sol: [
    '......y.......',
    '..y...y...y...',
    '...y.....y....',
    '.....kkk......',
    '....kYYYk.....',
    'yy.kYYYYYk.yy.',
    '...kYYyYYk....',
    '....kYYYk.....',
    '.....kkk......',
    '...y.....y....',
    '..y...y...y...',
    '......y.......',
  ],
  // Antena tachada: sin conexión
  offline: [
    '......kk......',
    '.....kssk.....',
    '..k..kssk..k..',
    '.k.k.kssk.k.k.',
    '.k.k..kk..k.k.',
    '..k...ss...k..',
    '......ss......',
    '.....kssk.....',
    '....ks..sk....',
    '...ks....sk...',
  ],
  // Flecha de instalar
  instalar: [
    '.....kkk......',
    '.....kGk......',
    '.....kGk......',
    '.....kGk......',
    '..kkkkGkkkk...',
    '...kGGGGGk....',
    '....kGGGk.....',
    '.....kGk......',
    '......k.......',
    '.kkkkkkkkkkk..',
    '.kWWWWWWWWWk..',
    '.kkkkkkkkkkk..',
  ],
  // ---- Categorías de recursos ----
  semillas: [
    '..kkkkkkkk..',
    '.kCCCCCCCCk.',
    '.kCGGkkGGCk.',
    '.kCGgGGgGCk.',
    '.kCCGggGCCk.',
    '.kCCCggCCCk.',
    '.kccccccccK.',
    '.kcwcwcwcck.',
    '.kccccccccK.',
    '..kkkkkkkk..',
  ],
  herramientas: [
    '........kk..',
    '.......kSSk.',
    '......kSsSk.',
    '.....kSsSk..',
    '....kwkSk...',
    '...kwk.k....',
    '..kwk.......',
    '.kwk........',
    'kwk.........',
    'kk..........',
  ],
  combustible: [
    '..kkk.......',
    '..krk.kkkk..',
    '.kkkkkkrrRk.',
    'krrrrrrrrRk.',
    'krRRRRRRrRk.',
    'krRkkkkRrRk.',
    'krRkYYkRrRk.',
    'krRkkkkRrRk.',
    'krrrrrrrrrk.',
    '.kkkkkkkkkk.',
  ],
  medicinas: [
    '...kkkkkk...',
    '..kSSSSSSk..',
    'kkkkkkkkkkkk',
    'kCCCCCCCCCCk',
    'kCCCCrrCCCCk',
    'kCCCCrrCCCCk',
    'kCCrrrrrrCCk',
    'kCCCCrrCCCCk',
    'kCCCCrrCCCCk',
    'kkkkkkkkkkkk',
  ],
  paja: [
    '.kkkkkkkkkk.',
    'kyYyyYyyYyyk',
    'kYyyYyyYyyYk',
    'kkkkkkkkkkkk',
    'kyyYyyYyyYyk',
    'kYyyYyyYyyYk',
    'kkkkkkkkkkkk',
    'kyYyyYyyYyyk',
    'kYyyYyyYyyYk',
    '.kkkkkkkkkk.',
  ],
  caja: [
    '.kkkkkkkkkk.',
    'kWWWWWWWWWWk',
    'kwwwwwwwwwwk',
    'kkkkkkkkkkkk',
    'kWWWWkkWWWWk',
    'kWWWkWWkWWWk',
    'kwwwwkkwwwwk',
    'kWWWWWWWWWWk',
    'kwwwwwwwwwwk',
    'kkkkkkkkkkkk',
  ],
  abono: [
    '....kkkk....',
    '...kwkkwk...',
    '....kwwk....',
    '...kWWWWk...',
    '..kWwwwwWk..',
    '.kWwWWWWwWk.',
    '.kWwGgGgwWk.',
    '.kWwWWWWwWk.',
    '.kWWwwwwWWk.',
    '..kkkkkkkk..',
  ],
  // ---- Especies ----
  pato: [
    '...kkk......',
    '..kCCCk.....',
    '..kCkCkoo...',
    '..kCCCkoo...',
    '...kCCk.....',
    'kk.kCCCkkk..',
    'kCkCCCCCCCk.',
    'kCCCSSSCCCk.',
    '.kCCCSSSCCk.',
    '..kkkkkkkk..',
    '....o..o....',
  ],
  conejo: [
    '..kk..kk....',
    '.kSk.kSk....',
    '.kSk.kSk....',
    '.kSkkkSk....',
    'kSSSSSSSk...',
    'kSkSSSkSk...',
    'kSSSrSSSkkk.',
    '.kSSSSSSSSSk',
    '.kSSSSSSSSCk',
    '.kSSSSSSSSk.',
    '..kkkkkkkk..',
  ],
  cerdo: [
    '.kk.....kk..',
    'kRRk...kRRk.',
    'kRRRkkkRRRk.',
    'kRRRRRRRRRk.',
    'kRkRRRRRkRk.',
    'kRRRkkkRRRk.',
    'kRRkrkrkRRk.',
    'kRRRkkkRRRk.',
    '.kRRRRRRRk..',
    '..kkkkkkk...',
  ],
  oveja: [
    '..kkkkkkk...',
    '.kCCCCCCCk..',
    'kCCkkkkCCCk.',
    'kCkSkSkCCCk.',
    'kCkSSSkCCCk.',
    'kCkkSkkCCCk.',
    'kCCCkCCCCCk.',
    '.kCCCCCCCk..',
    '..kkkkkkk...',
    '..kk...kk...',
  ],
  cabra: [
    'kk......kk..',
    '.kk....kk...',
    '..kwwwwk....',
    '.kwwwwwwk...',
    '.kwkwwkwk...',
    '.kwwwwwwk...',
    '..kwWWwk....',
    '..kwWWwk....',
    '...kWWk.....',
    '...kCCk.....',
    '....kk......',
  ],
  vaca: [
    'kk.......kk.',
    'kSk.....kSk.',
    '.kkkkkkkkk..',
    'kCCkkCCCCCk.',
    'kCkkkCCkCCk.',
    'kCCkkCCCCCk.',
    'kCCCCCCkkCk.',
    '.kRRRRRRRk..',
    '.kRkRRRkRk..',
    '..kkkkkkk...',
  ],
  huella: [
    '..kk...kk...',
    '.kwwk.kwwk..',
    '.kwwk.kwwk..',
    '..kk...kk...',
    'kk.......kk.',
    'kwk.kkk.kwk.',
    '.k.kwwwk.k..',
    '..kwwwwwk...',
    '..kwwwwwk...',
    '...kkkkk....',
  ],
  // Cuenco de comida
  cuenco: [
    '...yy.oy....',
    '..yoyyyoy...',
    'kkkkkkkkkkk.',
    'krrrrrrrrrk.',
    '.kRRRRRRRk..',
    '..kkkkkkk...',
  ],
};

export function icon(name, size = 28, label = '') {
  const g = GRIDS[name];
  if (!g) return '';
  const w = Math.max(...g.map(r => r.length)), h = g.length;
  let rects = '';
  g.forEach((row, y) => [...row].forEach((ch, x) => {
    const col = PAL[ch] || (ch === 'K' ? PAL.k : null);
    if (col) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${col}"/>`;
  }));
  const aria = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="px-icon" ${aria} width="${size}" height="${Math.round(size * h / w)}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects}</svg>`;
}

export const ICON_GRIDS = GRIDS;
export const ICON_PALETTE = PAL;
