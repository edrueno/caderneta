const CACHE = "caderneta-v1";
const ARQUIVOS = ["./", "index.html", "style.css", "script.js", "manifest.json", "icone-192.png", "icone-512.png"];

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS))));

// Tenta a internet primeiro (para receber atualizações); sem conexão, usa a cópia salva.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});
