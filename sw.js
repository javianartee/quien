// Guarda la web en el móvil para que se abra y busque marcas sin conexión.
// Con conexión siempre pide la versión más reciente.
const CACHE = "web-v4";
const ARCHIVOS = ["./", "app.js", "nucleo.js", "fibras.js", "ropa.js", "abierta.js", "compra.js", "origenes.js", "etiqueta.js", "faltan.js", "mascota.js", "camara.js", "zxing.js", "zxing.wasm", "config.js", "ejemplos.js", "marcas.csv", "supermercados.csv", "origenes.csv",
  "estilos.css", "letra-500.woff2", "letra-700.woff2", "letra-800.woff2", "manifest.webmanifest", "icono-192.png"];
const PESADOS = /\.(woff2|wasm)$/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Las bases de productos y el editor van siempre directos a la red.
  if (e.request.method !== "GET" || url.origin !== location.origin || /\/(editor|pruebas)\b/.test(url.pathname)) return;
  const clave = e.request.mode === "navigate" ? new URL("./", self.registration.scope).href : url.origin + url.pathname;
  e.respondWith(responder(e, clave, url));
});
async function responder(e, clave, url) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(clave);
  if (guardada && PESADOS.test(url.pathname)) return guardada;
  let guardar;
  const red = fetch(clave, { cache: "no-cache" }).then((r) => {
    if (r.ok) guardar = cache.put(clave, r.clone());
    return r;
  });
  e.waitUntil(red.then(() => guardar).catch(() => {}));
  if (!guardada) return red;
  // Con mala cobertura no se espera más de 3 segundos.
  const espera = new Promise((ok) => setTimeout(() => ok(guardada), 3000));
  return Promise.race([red.then((r) => (r.ok ? r : guardada)).catch(() => guardada), espera]);
}
