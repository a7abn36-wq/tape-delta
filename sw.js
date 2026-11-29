const V = 'td-v93';
const SHELL = ['./tdsrc.js', './egxsrc.js', './onboard.js', './deephist.js', './evstats.js', './evlayer.js','./ev2.js','./ev2layer.js','./research/results/ev2stats.json', './research/results/evstats.json', './copilot.js', './skills/rules.md', './skills/markets_basics.md', './skills/orderflow.md', './skills/ict_smc.md', './skills/wolf_sk.md', './skills/gann.md', './skills/astro.md', './skills/algo_regime.md', './skills/testing_honesty.md', './skills/platform.md', './', 'index.html', 'style.css', 'app.js', 'chart.js', 'data.js', 'ict.js', 'flow.js', 'integrity.js', 'liq.js', 'confluence.js', 'planner.js', 'i18n.js', 'analyst.js', 'vp.js', 'backtest.js', 'magnet.js', 'regime.js', 'wyckoff.js', 'ibor.js', 'learn.js', 'bookmap.js', 'draw.js', 'flow2.js', 'stats.js', 'statsui.js', 'bwgold.js', 'forward.js', 'forwardui.js', 'gold.js', 'wolfsk.js', 'ov.js', 'astronomy.browser.min.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/bg.jpg', 'icons/apple-touch-icon.png', 'icons/favicon-64.png', 'icons/icon-512.png'];
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return; // never cache exchange data
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
