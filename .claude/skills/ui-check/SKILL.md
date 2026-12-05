---
name: ui-check
description: Tabar standard check for any change a user sees on final.html (a pane, the rail, the top bar, tabs, the card, a menu). Use before calling a UI change done, in every plan's UI gate, and for qa-ui's grade. Every tab, both languages, light and dark, measured numbers, a fresh grader.
---

# UI check (plan v2, ported from Khaki #306)

Khaki learned (#307) that a screen can pass an NN/g gate graded by its author with no numbers and still waste the phone.
Tabar's final.html did the same: at 375×812 the main globe got 35 % of the height. Every UI change now gets all five:

1. **Every state that is shown.** All four tabs (globe, tree, body, brain), Persian (cleared `localStorage`) and English
   (`#lang`), light and dark, plus every menu or sheet the change opens. Not just the new part.
2. **The whole screen**, top bar to tabs.
3. **Numbers, not words.** `measureLayout()` (`e2e/tests/layout.ts`) at 375×812 on WebKit (iPhone 14) and Chromium
   (Pixel 7); `cd e2e && npx playwright test` prints one `[layout]` line per tab × language × scheme:
   - `stageShare` main pane's largest canvas height / viewport height · `stagePx` that height
   - `controlRows` bands of visible controls in `#top` + `#rail` · `railRows` `#rail` alone · `paneCtlRows` inside the pane
   - `clippedText` own-text elements cut by ellipsis or overflow · `minTapPx` ≥ 44, with `smallTargets` named
   - `hScroll` document scrollWidth − clientWidth ≤ 1 · `offscreenCtl` controls outside the viewport sideways
   - `controls` visible controls on the screen (the taste count)
   Limits: `e2e/ui-budgets.json` → `layout.phone` (`max` / `min`). Today's numbers: `e2e/baseline-2026-12-04.json`.
4. **A fresh grader.** qa-ui (fresh context, did not write the code) fills the NN/g table: the 10 heuristics plus
   hierarchy / scan. Every line cites a `measureLayout` number or a screenshot region; a bare "pass" is a FAIL.
5. **Screenshots for Al:** 375×812, light and dark, fa and en, each tab (`LAYOUT_SHOTS_DIR=<dir>` on `layout.spec.ts`
   writes them). They go in the report.

Red first: a new limit is proven red on today's page and lands with `test.fail()` until the sprint that fixes the screen.
The phone budget runs that way until S2: `ui-budgets.json` `"mode": "expected-fail"` → `"blocking"` is the one flip
(`BUDGET_MODE=blocking` tries it locally). A limit only loosens when the approved plan names the delta.

Also: one encoding per fact; no "·" next to a Persian digit (it reads as ۰); near-wordless, adult, data art (no toys);
Playwright WebKit is not Mobile Safari: real Safari, real fingers and sound by ear stay NOT VERIFIED until a device or
the iOS Simulator (S6).
