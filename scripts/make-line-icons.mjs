// Genera src/iconos-linea.js: iconos de línea para el estilo «Sencillo».
// La mayoría vienen de Lucide (licencia ISC); los animales de granja que Lucide no tiene están dibujados aquí.
import fs from 'fs';
const dir = 'node_modules/lucide-static/icons/';
const LUCIDE = {
  inicio: 'house', recursos: 'warehouse', animales: 'bird', cultivos: 'sprout', tareas: 'clipboard-check',
  sol: 'sun', offline: 'wifi-off', instalar: 'download', semillas: 'bean', herramientas: 'hammer',
  combustible: 'fuel', medicinas: 'briefcase-medical', caja: 'package', abono: 'shovel', pato: 'duck',
  conejo: 'rabbit', huella: 'paw-print', cuenco: 'soup', fase1: 'sprout', fase2: 'leafy-green', fase3: 'wheat',
  cesta: 'shopping-basket', escoba: 'brush-cleaning', llave: 'wrench', reloj: 'clock', perro: 'dog', gato: 'cat',
  lata: 'can', grano: 'wheat', zanahoria: 'carrot', ajustes: 'settings', papelera: 'trash-2',
};
const PROPIOS = {
  cerdo: '<ellipse cx="12" cy="13.5" rx="8" ry="7"/><path d="M6.5 8.5 5.5 3.5l4 3"/><path d="m17.5 8.5 1-5-4 3"/><ellipse cx="12" cy="16" rx="3.2" ry="2.2"/><path d="M11 16h.01M13 16h.01M8.5 11.5h.01M15.5 11.5h.01"/>',
  vaca: '<path d="M7.5 6C5 6 3 4.5 3 2.5"/><path d="M16.5 6C19 6 21 4.5 21 2.5"/><path d="M7 8.5H3.5a2 2 0 0 0 2 2.5H7"/><path d="M17 8.5h3.5a2 2 0 0 1-2 2.5H17"/><path d="M7 14V9a5 5 0 0 1 10 0v5"/><rect x="6" y="13.5" width="12" height="8" rx="4"/><path d="M10 17.5h.01M14 17.5h.01M10 10h.01M14 10h.01"/>',
  oveja: '<path d="M6.5 9.5a2.5 2.5 0 0 1 1-4.6 3 3 0 0 1 4.5-2 3 3 0 0 1 4.5 2 2.5 2.5 0 0 1 1 4.6"/><path d="M8 9v6a4 4 0 0 0 8 0V9"/><path d="M8 10.5H4.5a2 2 0 0 0 2 2H8"/><path d="M16 10.5h3.5a2 2 0 0 1-2 2H16"/><path d="M10.5 12.5h.01M13.5 12.5h.01"/>',
  cabra: '<path d="M9 6.5C8 3.5 6 2.5 3.5 3"/><path d="M15 6.5c1-3 3-4 5.5-3.5"/><path d="M8 9.5H4l4 2.5"/><path d="M16 9.5h4l-4 2.5"/><path d="M8 9a4 3.5 0 0 1 8 0v5a4 4 0 0 1-8 0z"/><path d="m11 18 1 3.5 1-3.5"/><path d="M10.5 11.5h.01M13.5 11.5h.01"/>',
  caballo: '<path d="M10 21v-4.5l-4.5 1a2 2 0 0 1-2.3-2.7L6 9l1-6 3.5 3C16 6 20 10 20 15.5V21"/><path d="M11 6c3.5.5 6 3 6.5 6.5"/><path d="M8.5 10h.01"/>',
  codorniz: '<path d="M12.5 8.5a3.5 3.5 0 1 1 6 2.5v1a7 7 0 0 1-7 7H8a5 5 0 0 1-5-5h6.5a3 3 0 0 0 3-3z"/><path d="M15 5.2c0-1.5.8-2.7 2-2.9"/><path d="m19 9 2.3.5-2.3.5"/><path d="M9.5 19v2.5M13.5 18.5v3"/><path d="M16 8.5h.01M8 15.5h.01M11 15.5h.01"/>',
  paja: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M8 6v13M16 6v13"/><path d="M10.5 10.5h3M10.5 14.5h3"/>',
  fase0: '<path d="M3 17h18"/><path d="M6 20.5h12"/><ellipse cx="12" cy="12.5" rx="2.2" ry="2.8"/>',
  sal: '<path d="M7 10.5h10l-1 10.5H8z"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M11 6h.01M13 6h.01M12 4.5h.01"/>',
};
const out = {};
for (const [k, f] of Object.entries(LUCIDE)) {
  const svg = fs.readFileSync(dir + f + '.svg', 'utf8');
  out[k] = [...svg.matchAll(/<(path|circle|rect|line|ellipse|polyline|polygon)\b[^>]*\/>/g)].map(m => m[0].replace(/\s+\/>/, '/>')).join('');
}
Object.assign(out, PROPIOS);
const js = `// Generado por scripts/make-line-icons.mjs. No editar a mano.
// Iconos de Lucide (https://lucide.dev), licencia ISC: Copyright (c) Lucide Icons and Contributors.
// cerdo, vaca, oveja, cabra, caballo, codorniz, paja, fase0 y sal son propios de Ranchito.
export const LINEA = ${JSON.stringify(out, null, 1)};
`;
fs.writeFileSync('src/iconos-linea.js', js);
console.log(Object.keys(out).length, 'iconos');
