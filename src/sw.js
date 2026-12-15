import { precacheAndRoute, createHandlerBoundToURL, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { clientsClaim } from 'workbox-core';

// Toda la app queda guardada en el dispositivo: se abre igual sin cobertura.
clientsClaim(); // controla la página desde la primera visita (sin conexión sin tener que recargar)
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

// La app pide activar la versión nueva cuando la persona pulsa «Actualizar»
self.addEventListener('message', e => { if (e.data === 'skip-waiting') self.skipWaiting(); });
