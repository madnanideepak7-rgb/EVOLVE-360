const V="evolve360-v1",F=["./","index.html","style.css","app.js","js/chalisa.js","manifest.webmanifest","icon.png"];
self.oninstall=e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("evolve360")&&x!==V).map(x=>caches.delete(x)))));
self.onfetch=e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
