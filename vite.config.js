import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Solo se permite cargar código y datos de la propia app: funciona igual con o sin conexión.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');
const csp = { name: 'csp', transformIndexHtml: html => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`) };

export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 }, // fuentes como archivos (la CSP no admite data:)
  plugins: [
    // La vista previa incrustada (ARTIFACT=1) ya trae su propia política de seguridad
    ...(process.env.ARTIFACT ? [] : [csp]),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt', // la app avisa cuando hay versión nueva (ver main.js)
      injectRegister: false,
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] },
      manifest: {
        id: './',
        name: 'Ranchito',
        short_name: 'Ranchito',
        description: 'Gestiona las tareas del campo: animales, siembra, cosechas, limpieza, arreglos y recursos.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#5a8f29',
        theme_color: '#7a4a22',
        categories: ['productivity', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
