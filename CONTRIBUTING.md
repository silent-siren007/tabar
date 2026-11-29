# Contributing

## Run it

No build step. Serve the folder and open it:

```bash
python3 -m http.server 8000
```

## Where things live

- `content/*.json` is all the knowledge: species, events, sites, routes, skull parts. Every text has `fa` and `en`.
- `src/scale.js` is the non-linear time scale shared by every view.
- `src/skull.js` is the parametric skull. Its shape comes only from the `skull` numbers in `content/species.json`.
- `src/globe.js` and `src/tree.js` are the globe and the lineage chart.
- `src/main.js` holds the one shared state, the time rail and the cards, and wires the views together.
- `prototype/` is the first single-file UX prototype, kept for reference.

Texts in `content/` are inserted as HTML, so they are trusted input: review them in pull requests like code.

## Content rules

- Layers: `layers[0]` is one short sentence anyone can read, `layers[1]` adds the story, `layers[2]` adds the scientific caution.
- Current content is placeholder. When you replace it, add a source for every date and number.
- Keep surface text minimal. If something can be shown, show it.
