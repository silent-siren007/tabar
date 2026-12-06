import { test, expect, type Page, type TestInfo } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import budgets from '../ui-budgets.json';
import { measureLayout, type Layout } from './layout';

// Plan v2 S0: the numbers gate. Every tab of final.html at 375x812 on both engines, in Persian and English, light and dark.
// The budget tests are expected to fail (test.fail) until S2 makes the phone layout fit; then ui-budgets.json "mode" (or
// BUDGET_MODE) becomes "blocking". The numbers are printed as [layout] lines either way (they land in the CI log too).
test.use({ viewport: { width: 375, height: 812 } });

type Limits = { max?: Record<string, number>; min?: Record<string, number> };
const LIMITS = (budgets as unknown as { layout: Record<string, Limits> }).layout.phone;
const BLOCKING = (process.env.BUDGET_MODE || budgets.mode) === 'blocking';
const TABS = ['globe', 'tree', 'body', 'brain'] as const;

function broken(m: Layout, b: Limits): string[] {
  const v = m as unknown as Record<string, number>;
  return [
    ...Object.entries(b.max ?? {}).filter(([k, lim]) => !(v[k] <= lim)).map(([k, lim]) => `${k} ${v[k]} > ${lim}`),
    ...Object.entries(b.min ?? {}).filter(([k, lim]) => !(v[k] >= lim)).map(([k, lim]) => `${k} ${v[k]} < ${lim}`),
  ];
}

// A fresh context has empty storage, so the page starts in Persian; English is one press on the language button.
async function open(page: Page, lang: 'fa' | 'en', scheme: 'light' | 'dark', tab: string) {
  await page.emulateMedia({ colorScheme: scheme });
  await page.goto('/final.html');
  await page.waitForFunction(() => !!(window as any).tabarFinal);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  if (lang === 'en') {
    await page.locator('#lang [data-lang=en]').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  }
  await page.locator(`#tabs [data-main="${tab}"]`).click();
  await expect(page.locator(`#tabs [data-main="${tab}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator(`.pane.main[data-pane="${tab}"]`)).toBeVisible();
  await page.evaluate(async () => { // two real frames, then the page's own synchronous draw
    for (let i = 0; i < 2; i++) await new Promise(r => requestAnimationFrame(() => r(null)));
    (window as any).tabarFinal.flush();
  });
}

async function record(page: Page, testInfo: TestInfo, key: string, m: Layout) {
  console.log(`[layout] ${testInfo.project.name} ${key} ${JSON.stringify(m)}`);
  await testInfo.attach(`layout-${key}.json`, { body: JSON.stringify(m, null, 2), contentType: 'application/json' });
  const png = await page.screenshot();
  await testInfo.attach(`layout-${key}.png`, { body: png, contentType: 'image/png' });
  // LAYOUT_SHOTS_DIR=<dir>: the screenshots for qa-ui and for Al
  const dir = process.env.LAYOUT_SHOTS_DIR;
  if (dir) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, `${testInfo.project.name}-${key}.png`), png); }
}

test('measureLayout reads known boxes right (self-test)', async ({ page }) => {
  await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{font:14px sans-serif}
    #top,#rail{display:flex}#rail{width:375px;overflow-x:auto}#top button{width:60px;height:44px}#rail button{flex:none;width:200px;height:30px}
    .pane canvas{display:block;width:375px;height:406px}.cut{width:40px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}</style>
    <header id="top"><button>a</button><button>b</button></header>
    <div class="pane main"><canvas></canvas></div>
    <section id="rail"><button>c</button><button>d</button></section><p class="cut">a long line of text</p>`);
  const m = await measureLayout(page);
  expect(m).toMatchObject({ stageShare: 0.5, stagePx: 406, controlRows: 2, railRows: 1, clippedText: 1, minTapPx: 30, controls: 4, offscreenCtl: 1, hScroll: 0 });
});

for (const tab of TABS) for (const lang of ['fa', 'en'] as const) for (const scheme of ['light', 'dark'] as const) {
  const key = `${tab}-${lang}-${scheme}`;
  test(`V2-Q5 phone budget ${key}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await open(page, lang, scheme, tab);
    const m = await measureLayout(page);
    await record(page, testInfo, key, m);
    expect(errors, 'no page errors').toEqual([]);
    // Only the budget itself is expected to fail: a page that does not load or throws stays a real failure.
    if (!BLOCKING) test.fail(true, 'plan v2 S0: today\'s page misses the phone budget (stageShare); blocking from S2');
    expect(broken(m, LIMITS), `${key} at 375x812: ${JSON.stringify(m)}`).toEqual([]); // every broken limit at once
  });
}

// Plan v2 S2: on the phone the card is a one-line strip under the stage; a tap opens it over the stage, the same strip closes it.
for (const lang of ['fa', 'en'] as const) {
  test(`S2 card strip opens and closes (${lang})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await open(page, lang, 'dark', 'globe');
    const card = page.locator('#card'), strip = page.locator('#card .cstrip'), stage = page.locator('.pane.main canvas');
    const h = async () => (await card.boundingBox())!.height;
    const stage0 = await stage.boundingBox();
    await expect(strip).toBeVisible();
    await expect(strip).toHaveAttribute('aria-expanded', 'false');
    expect(await h()).toBeLessThanOrEqual(56);
    await expect(page.locator('#card .mmore')).toBeHidden();
    // every moment's title and every species' name fits the strip on one line, uncut
    const misfits = await page.evaluate(() => {
      const Q = (window as any).tabarFinal, bad: string[] = [];
      const check = (k: string) => { Q.flush(); const s = document.querySelector('#card .cstrip') as HTMLElement, t = s?.querySelector('span') as HTMLElement;
        const lh = parseFloat(getComputedStyle(t).lineHeight), r = t.getBoundingClientRect(), c = s.getBoundingClientRect();
        if (!t.textContent!.trim() || r.height > lh * 1.5 || t.scrollWidth > t.clientWidth + 1 || r.left < c.left - 1 || r.right > c.right + 1) bad.push(`${k} ${Math.round(r.width)}`); };
      for (const m of Q.D.moments) { Q.set({ pick: null, T: m.time }); check('m:' + m.id); }
      for (const s of Q.D.species) { Q.pick({ type: 'sp', id: s.id }); check('sp:' + s.id); }
      Q.set({ pick: null, T: 7 }); Q.flush(); return bad;
    });
    expect(misfits, 'titles that do not fit the strip').toEqual([]);
    await strip.click();
    await expect(strip).toHaveAttribute('aria-expanded', 'true');
    expect(await h()).toBeGreaterThan(200);
    await expect(page.locator('#card .mmore summary')).toBeVisible();
    expect(await stage.boundingBox(), 'opening the card does not resize the stage').toEqual(stage0);
    await strip.click();
    await expect(strip).toHaveAttribute('aria-expanded', 'false');
    expect(await h()).toBeLessThanOrEqual(56);
    await expect(page.locator('#card .mmore')).toBeHidden();
    expect(errors).toEqual([]);
  });
}

// Plan v2 S2: speed, the view menu, the layers and the credits are in one options sheet; every control in it is ≥ 44 px.
for (const tab of TABS) {
  test(`S2 options sheet on ${tab}`, async ({ page }) => {
    // The walking body renders every frame in software GL on the CI runner, which starved the clicks (60 s timeouts); the
    // sheet's layout is the same with motion reduced, and the body then draws only when something changes.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'en', 'dark', tab);
    const menu = page.locator('#menu'), stage = page.locator('.pane.main canvas');
    const stage0 = await stage.boundingBox();
    await expect(page.locator('#speed')).toBeHidden();
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#speed [data-s="1"]')).toBeVisible();
    await expect(page.locator('#rep'), 'v3: repeat waits in the sheet').toBeVisible();
    await expect(page.locator('#credits')).toBeVisible();
    const sizes = await page.evaluate(() => [...document.querySelectorAll('#sheet button, .pane.main .popts button, .pane.main .popts summary')]
      .filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { n: e.getAttribute('aria-label') || e.textContent!.trim(), w: r.width, h: r.height, l: r.left, r: r.right }; }));
    expect(sizes.length).toBeGreaterThan(3);
    const W = await page.evaluate(() => document.documentElement.clientWidth);
    expect(sizes.filter(s => Math.min(s.w, s.h) < 44 || s.l < -1 || s.r > W + 1), 'small or off-screen controls in the sheet').toEqual([]);
    expect(await stage.boundingBox(), 'the sheet does not resize the stage').toEqual(stage0);
    await page.locator('#speed button').click(); // v3: one chip, each press the next speed
    await expect(page.locator('#speed button')).toHaveAttribute('data-s', '2');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#speed')).toBeHidden();
  });
}

// S2 review: the sheet takes focus when it opens and gives it back; Escape in the credits dialog closes only the dialog; a long
// title is cut with an ellipsis; crossing 640 px puts every moved control back and folds the card.
test('S2 sheet focus, dialog Escape, resize back to desktop', async ({ page }) => {
  await open(page, 'en', 'dark', 'globe');
  const menu = page.locator('#menu');
  await menu.focus(); await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => !!document.activeElement?.closest('#sheet,.pane.main header,.pane.main .popts,.pane.main .pmode')), 'focus moved into the sheet').toBe(true);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await menu.click(); await page.locator('#credits').click();
  await expect(page.locator('#creditsBox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#creditsBox')).toBeHidden();
  await expect(menu, 'the sheet stays open under the dialog').toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#credits')).toBeFocused();
  await page.keyboard.press('Escape');
  const ell = await page.evaluate(() => getComputedStyle(document.querySelector('#card .cstrip span')!).textOverflow);
  expect(ell).toBe('ellipsis');
  await page.locator('#card .cstrip').click();
  await expect(page.locator('#card .cstrip')).toHaveAttribute('aria-expanded', 'true');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForFunction(() => !matchMedia('(max-width:640px)').matches); await page.waitForTimeout(300); // the media change event comes a task later
  const back = await page.evaluate(() => ({ speed: document.querySelector('#speed')!.parentElement!.id, before: document.querySelector('#speed')!.previousElementSibling?.id, rep: document.querySelector('#rep')!.parentElement!.id,
    credits: document.querySelector('#credits')!.parentElement!.id, lang: document.querySelector('#lang')!.parentElement!.id, sheet: !!document.querySelector('#sheet'),
    menu: document.querySelector('#dash')!.classList.contains('menu') }));
  expect(back).toEqual({ speed: 'ctl', before: 'play', rep: 'ctl2', credits: 'top', lang: 'top', sheet: false, menu: false });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForFunction(() => matchMedia('(max-width:640px)').matches); await page.waitForTimeout(300);
  await expect(page.locator('#card .cstrip'), 'the card does not come back open').toHaveAttribute('aria-expanded', 'false');
});

// qa-ui 2026-12-05 F1: an open card and the options sheet share the bottom of the stage; opening the sheet folds the card.
test('S2 the sheet opens over a folded card', async ({ page }) => {
  await open(page, 'en', 'dark', 'globe');
  await page.locator('#card .cstrip').click();
  await expect(page.locator('#card .cstrip')).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#menu').click();
  await expect(page.locator('#card .cstrip')).toHaveAttribute('aria-expanded', 'false');
  const top = await page.evaluate(() => { const r = document.querySelector('#credits')!.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#credits') != null; });
  expect(top, 'the credits button is the element under its own centre').toBe(true);
  await page.locator('#credits').click();
  await expect(page.locator('#creditsBox')).toBeVisible();
});

// qa-ui 2026-12-05 F2: canvas captions are not seen by measureLayout; every line of text the brain pane draws must fit its canvas.
for (const lang of ['fa', 'en'] as const) {
  test(`S2 brain captions fit the phone (${lang})`, async ({ page }) => {
    await open(page, lang, 'dark', 'brain');
    const bad = await page.evaluate(() => {
      const Q = (window as any).tabarFinal, out: string[] = [], P = CanvasRenderingContext2D.prototype, fill = P.fillText;
      let rec: [string, number, number, number, number][] = [];
      P.fillText = function (s: string, x: number, y: number) { const m = this.measureText(s), a = this.textAlign, w = m.width, l = a === 'center' ? x - w / 2 : (a === 'right' || (a === 'start' && this.direction === 'rtl') || (a === 'end' && this.direction !== 'rtl')) ? x - w : x;
        const c = this.canvas as HTMLCanvasElement; if (c.closest?.('.pane.main')) rec.push([s, l, l + w, c.clientWidth, y]); return fill.call(this, s, x, y); };
      for (const s of [null, ...Q.D.species]) { rec = []; Q.set({ T: s ? s.end ?? 0 : .05, pick: s ? { type: 'sp', id: s.id } : null }); Q.flush();
        for (const [t, l, r, W] of rec) if (l < -1 || r > W + 1) out.push(`${s ? s.id : 'line'}: ${t} [${Math.round(l)},${Math.round(r)}] of ${W}`); }
      P.fillText = fill; return out;
    });
    expect(bad, 'canvas text cut at the edge').toEqual([]);
  });
}
