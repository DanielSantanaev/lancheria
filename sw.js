/* Service worker do app da Lancheria.
   Regra: SEMPRE busca na internet primeiro (preço e cardápio nunca ficam velhos).
   Só usa a cópia guardada se o celular estiver sem internet.
   Não mexe na API dos pedidos (/api/) nem na planilha "Tem hoje?" (outro domínio). */
const CACHE = "lancheria-v1";
const BASE = ["/", "/manifest.webmanifest", "/img/icon-192.png", "/img/bigbig.jpg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  if (/^\/(painel|comanda|numeros)/.test(url.pathname)) return; // telas da loja: sempre direto da internet
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then(r => r || (req.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});
