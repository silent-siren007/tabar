# Tabar · تبار

An interactive, layered journey through the last 7 million years of human evolution, in Persian and English.

The identity of this project is how knowledge is presented, not the content itself: almost no text on the surface, schematic visuals and objects you can manipulate, and deeper layers for anyone who keeps engaging.

## Status

Early build with real, referenced content: 24 species, 55 sites, 19 routes, 14 defining moments, 12 misconceptions and 446 references, in Persian and English.

- **The first screen** is one screen on a desktop, with almost no text. A console (the date, who is alive, switches for the globe, play with 1×, 2× and 4×), a stage (the globe), a being (a walking body at scale beside a modern human, with its brain in a lens) and a band (every lineage as a thread; the band is also the time slider). All four redraw together when time moves.
- **Going deeper** happens only when a click asks for more about one thing. A species, a site, a moment or a spot on land opens a short card in the console. The brain or the body takes the stage with a chart or a line-up. Every card leads to a full page with the long text, the debates and the references. Switching a globe layer, rotating or zooming is not going deeper.
- **Sources and certainty** stay one hover away: a small mark beside a number shows its references, and a ring shows whether something is direct evidence, inferred or debated.
- **Myth or fact?** is still in the code at `#myths` but is not linked from the first screen; self-testing is planned as a separate section.

Skull, body and brain shapes are schematic, not reconstructions; the neuron dots follow brain volume and are not counts. Coordinates, route paths and species ranges are approximate. The narrow-screen layout is a plain stack for now.

## Run it

```bash
python3 -m http.server 8000
```

See `CONTRIBUTING.md` for the layout and content rules.

## Licence

Code: MIT. Content under `content/`: CC BY-NC 4.0. Pictures under `assets/`: see [assets/LICENSES.md](assets/LICENSES.md).

---

سفری تعاملی و چندلایه در ۷ میلیون سال تبار انسان، به فارسی و انگلیسی. محتوای نسخه‌ی فعلی آزمایشی است.
