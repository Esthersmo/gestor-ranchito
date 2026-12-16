# Ranchito

App web instalable (PWA) para gestionar las tareas del campo: animales y su comida, siembra y cosechas, limpieza, arreglos y recursos. Con estética de granja en pixel art.

## Qué hay ya

- **Funciona sin conexión**: toda la app queda guardada en el dispositivo y los datos se guardan en IndexedDB. Si no hay cobertura, sale el aviso «Sin conexión» y todo sigue funcionando.
- **Instalable** en el móvil y en el ordenador (botón «Instalar» cuando el navegador lo permite).
- **Estilo pixel art propio**: marcos de madera, pergamino, hierba e iconos dibujados a mano en `src/icons.js`. Tipografía [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) (licencia OFL).
- **Secciones**: Inicio, Recursos, Animales, Cultivos y Tareas (limpieza y arreglos). De momento solo Inicio está completa; las demás muestran lo que tendrán.

## Plan

1. Base de la app y estilo visual ✅
2. Módulo de recursos (inventario, gastar y reponer, avisos de existencias bajas)
3. Animales, cultivos, limpieza y arreglos, conectados con los recursos y con un calendario por estaciones
4. Publicación en Play Store (empaquetar la PWA como app Android)

## Desarrollo

```bash
npm install
npm run dev      # servidor de desarrollo
npm run build    # versión de producción en dist/
npm run preview  # sirve dist/ para probar la PWA y el modo sin conexión
```

Los iconos de la app (`public/icons/`) se generan con `python3 scripts/make-icons.py` (necesita Pillow) a partir del brote de `src/icons.js`.

Al subir a `main`, `.github/workflows/deploy.yml` publica la app en GitHub Pages (actívalo en Settings → Pages → Source: GitHub Actions).

## Estructura

- `index.html`: estructura de la página.
- `src/main.js`: arranque, aviso sin conexión, botón de instalar y service worker.
- `src/app.js`: secciones, navegación (`#/seccion`), fecha por estaciones y vistas.
- `src/store.js`: datos en IndexedDB (colecciones `recursos`, `movimientos`, `animales`, `cultivos`, `tareas` y `ajustes`).
- `src/icons.js`: iconos pixel art como cuadrículas de colores.
- `src/styles.css`: estilos (móvil con barra abajo; ordenador con barra lateral).
- `src/sw.js`: service worker (caché para usar la app sin conexión).

## Créditos

Iconos del estilo «Sencillo»: [Lucide](https://lucide.dev) (licencia ISC), más algunos animales dibujados para Ranchito (`scripts/make-line-icons.mjs`).
