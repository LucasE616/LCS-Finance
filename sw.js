// Service worker do LCS Finance: guarda o app para abrir sem internet.
// Páginas: rede primeiro (pega a versão nova), cache se estiver offline.
// Demais arquivos: cache primeiro, atualizando em segundo plano.
// Ao mudar qualquer arquivo, suba VERSION para o navegador trocar o cache.
const VERSION = "v5";
const CACHE = `lcs-finance-${VERSION}`;
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./js/theme.js",
  "./js/app.js",
  "./js/store.js",
  "./js/seed.js",
  "./js/format.js",
  "./js/ui.js",
  "./js/charts.js",
  "./js/views/resumo.js",
  "./js/views/lancamentos.js",
  "./js/views/sheet.js",
  "./js/views/fixos.js",
  "./js/views/cartoes.js",
  "./js/views/guardado.js",
  "./js/views/metas.js",
  "./js/views/devedores.js",
  "./js/views/ajustes.js",
  "./fonts/jetbrains-mono-latin.woff2",
  "./fonts/jetbrains-mono-latin-ext.woff2",
  "./icons/favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("lcs-finance-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
