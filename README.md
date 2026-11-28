# TAPE DELTA / Black Wolf Terminal

Order-flow and ICT/SMC charting web app. Static site (GitHub Pages from the repo root). Live: https://a7abn36-wq.github.io/tape-delta/

- App source: root (`index.html`, `app.js`, `chart.js`, `ov.js` overlays, `wolfsk.js`, ...). `sw.js` holds the cache version (bump on deploy).
- `astronomy.browser.min.js`: Astronomy Engine (MIT, Don Cross), loaded only when the astro layer is on.
- `forward_log.json` + `.github/workflows/forward.yml`: forward test log (frozen rule, updated by Actions).
- `research/`: test and research scripts (`*.mjs` backtests, `uitests/` puppeteer phone-size tests, `mockups/`, `results/` pre-registered rules and results).
- Honest status: no tested strategy here has a proven edge. Gann and astro layers are NOT PROVEN.
