# Contributing

## Run it

No build step. Serve the folder and open it:

```bash
python3 -m http.server 8000
```

## Where things live

- `content/` is generated. `content/index.json` holds the summaries every view needs; `content/species/*.json` and `content/sites/*.json` hold the long texts and load when a page opens; `content/refs.json` holds the reference list.
- `tools/build_content.py` builds `content/` from the two exported content documents (English and Persian). Coordinates, route waypoints, colours and skull shape numbers are authored in that script and are approximate.
- `src/scale.js` is the non-linear time scale shared by every view.
- `src/main.js` is the home page, the shared state and the router. `src/pages.js` renders species, moment, site and myth pages.
- `src/skull.js`, `src/globe.js`, `src/tree.js` are the three live views.
- `src/lesson-chase.js` is the first lesson; its texts and its model live in that file. `src/sound.js` synthesises every sound with Web Audio (no audio files).
- `prototype/` is the first single-file UX prototype, kept for reference.

## Rules

- Layers: a page starts with something to look at or handle and one sentence. Outline-style points come next. Long text, debates and references come last.
- Every text exists in `fa` and `en`.
- Texts are escaped before they reach the page; do not put HTML in content.
- Images are hot-linked from Wikimedia Commons with their credit and licence; keep the credit when adding one.
