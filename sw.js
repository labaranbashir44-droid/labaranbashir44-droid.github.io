// ALLON BINCIKE service worker: cache everything on first load so the app works fully offline.
var CACHE = 'allon-bincike-v5';
var FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-512-maskable.png'];
// Never cached: always fetched fresh from the network (update notice + download page).
var NEVER_CACHE = ['version.json', 'sabon.html'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    // cache:'reload' bypasses the browser's HTTP cache so the new version really is the new one
    return Promise.all(FILES.map(function(f){
      return fetch(new Request(f, {cache: 'reload'})).then(function(res){ if(res && res.ok) return c.put(f, res); });
    }));
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var path = new URL(e.request.url).pathname;
  for(var i = 0; i < NEVER_CACHE.length; i++){
    if(path.slice(-NEVER_CACHE[i].length) === NEVER_CACHE[i]){ e.respondWith(fetch(e.request)); return; }
  }
  e.respondWith(caches.match(e.request).then(function(hit){
    return hit || fetch(e.request).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      return res;
    }).catch(function(){ return caches.match('./index.html'); });
  }));
});
