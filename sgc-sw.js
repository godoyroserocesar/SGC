/* Service worker del SGC: solo muestra las notificaciones de calificaciones. No guarda páginas en caché
   ni intercepta peticiones, así que no puede dejar versiones antiguas de la aplicación.
   El icono de cada aviso es el logo de LA institución (la página lo deja en Cache Storage, bajo "sgc-identidad");
   si no hay, se usa el icono neutro sgc-icono-192.png.
   (Autor del sistema: Mgt. César Godoy R.) */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function identidad(inst) {
  try {
    if (!inst) return {};
    const c = await caches.open('sgc-identidad');
    const r = await c.match(self.registration.scope + 'sgc-identidad/' + inst);
    return r ? await r.json() : {};
  } catch (_) { return {}; }
}

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { cuerpo: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    const id = await identidad(d.inst);
    const icono = id.icono || 'sgc-icono-192.png';
    const opciones = { body: d.cuerpo || '', icon: icono, badge: 'sgc-icono-192.png', data: { url: d.url || self.registration.scope } };
    if (d.etiqueta) { opciones.tag = d.etiqueta; opciones.renotify = true; }
    await self.registration.showNotification(d.titulo || 'Nueva calificación', opciones);
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const destino = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
    const mismo = c => c.url.split('#')[0] === destino.split('#')[0];
    const abierta = lista.find(mismo) || lista.find(c => c.url.startsWith(self.registration.scope));
    return abierta && 'focus' in abierta ? abierta.focus() : self.clients.openWindow(destino);
  }));
});
