import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import './styles.css';
import { openStore } from './store.js';
import { startApp, toast } from './app.js';
import { cargarFondo, cargarEstilo } from './fondos.js';
import { icon } from './icons.js';

async function boot() {
  try {
    await openStore();
  } catch (e) {
    document.getElementById('vista').innerHTML =
      '<section class="panel"><h2>No se pueden guardar datos</h2><p>Este navegador no permite guardar datos en el dispositivo (quizá estás en modo privado). Abre Ranchito en una ventana normal.</p></section>';
    return;
  }
  await Promise.all([cargarFondo(), cargarEstilo()]);
  startApp();
  watchConnection();
  setupInstall();
  registerSW();
}

// Aviso visible cuando no hay cobertura: la app sigue funcionando igual
function watchConnection() {
  const el = document.getElementById('offline');
  el.innerHTML = `${icon('offline', 16)}<span>Sin conexión</span>`;
  el.title = 'Sin conexión: todo se sigue guardando en este dispositivo';
  const update = () => { el.hidden = navigator.onLine; };
  addEventListener('online', update);
  addEventListener('offline', update);
  update();
}

// Botón «Instalar» cuando el navegador lo permite (Chrome, Edge, Android)
function setupInstall() {
  const btn = document.getElementById('instalar');
  let deferred = null;
  btn.innerHTML = `${icon('instalar', 16)}<span>Instalar</span>`;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; btn.hidden = false; });
  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => {});
    deferred = null;
    btn.hidden = true;
  });
  addEventListener('appinstalled', () => { btn.hidden = true; toast('¡Ranchito instalado!'); });
}

function registerSW() {
  try { registerSWUnsafe(); } catch (e) { /* vista incrustada sin service worker: la app funciona igual */ }
}
function registerSWUnsafe() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const offerUpdate = w => toast('Hay una versión nueva de Ranchito.', 'Actualizar', () => w.postMessage('skip-waiting'));
    if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w);
      });
    });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}

boot();
