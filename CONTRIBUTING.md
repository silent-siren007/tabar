# Contributing

## Run it

No build step. Serve the folder and open it:

```bash
python3 -m http.server 8000
```

## Check it

After `tools/build_content.py`, run these two in order:

```bash
python3 tools/derive_first_screen.py
python3 tools/check_content.py
```

- `tools/derive_first_screen.py` adds outputs, areas, branches and moment pictures to `content/index.json`; a fresh build does not have them.
- `tools/check_content.py` also runs in the Pages build, and a failure blocks the deploy.
- `qa/smoke.js` is the browser smoke test. Clear `localStorage` and load the page fresh, then run `await (0,eval)(await fetch('/qa/smoke.js',{cache:'reload'}).then(r=>r.text()))` in the console. Run it once per colour scheme (the app follows `prefers-color-scheme`); `ok` must be true.

## Where things live

- `content/` is generated. `content/index.json` holds the summaries every view needs; `content/species/*.json` and `content/sites/*.json` hold the long texts and load when a page opens; `content/refs.json` holds the reference list.
- `tools/build_content.py` builds `content/` from the two exported content documents (English and Persian). Coordinates, route waypoints, colours and skull shape numbers are authored in that script and are approximate.
- `src/scale.js` is the non-linear time scale shared by every view.
- `src/main.js` is the first screen, the shared state and the router. `src/pages.js` renders the full pages (species, moment, site, brain, myths).
- `src/globe.js` is the globe. `src/band.js` is the lineage band and time slider. `src/figure.js` draws the walking body and `src/brain.js` the brain; both are schematic and their shape numbers live in those files.
- `src/cards.js` builds the short cards in the console. `src/plates.js` is what takes the stage for the brain and the body. `src/tip.js` is the one tooltip, including the source marks.
- `content/countries-110m.json` is Natural Earth country outlines (public domain, via world-atlas), used only for the optional modern-borders layer.
- `prototype/` is the first single-file UX prototype, kept for reference.

## Rules

- Depth, not labels: the first screen shows shapes and a few numbers. More appears only after a click that asks for more about one thing: first a short card or a plate with a chart, then the full page with long text, debates and references. Never name a level in the interface.
- Prefer outline points, charts and pictures to paragraphs everywhere except the full pages.
- References and image credits sit behind the small source mark; certainty uses the field's own words (direct evidence, inferred, debated).
- Every text exists in `fa` and `en`.
- Texts are escaped before they reach the page; do not put HTML in content.
- Images are hot-linked from Wikimedia Commons with their credit and licence; keep the credit when adding one.
