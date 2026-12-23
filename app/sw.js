/* NO BULLSHIT : toujours la dernière version du planner */
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.mode!=='navigate')return;e.respondWith(fetch(r,{cache:'no-store'}).catch(()=>fetch(r)))});
