import type { Page } from '@playwright/test';

// The geometry of one final.html screen (one main pane on the phone) in CSS px, as first shown. Ported from Khaki's
// layout.ts and cut to Tabar: no list rows; the "stage" is the main pane's canvas. Definitions also live in the /ui-check
// skill; the limits live in e2e/ui-budgets.json → "layout".
export interface Layout {
  stageShare: number;    // height of the main pane's largest visible canvas / viewport height (2 decimals)
  stagePx: number;       // that canvas height in px
  controlRows: number;   // distinct rows (bands) of visible buttons in the chrome around the stage: #top + #rail (the time
                         // slider is the rail itself, not a button row)
  railRows: number;      // the same, #rail alone
  paneCtlRows: number;   // rows of controls inside the main pane (view picker, layer chips, credit, ?), for the record
  clippedText: number;   // own-text elements cut by an ellipsis or by overflow (scrollWidth > clientWidth + 1)
  minTapPx: number;      // smallest min(width, height) of a visible control
  smallTargets: string[]; // controls under 44 px: "name WxH"
  hScroll: number;       // document scrollWidth − clientWidth
  offscreenCtl: number;  // visible controls whose box lies (partly) outside the viewport sideways, e.g. in a side scroller
  controls: number;      // visible controls on the screen
}

export async function measureLayout(page: Page): Promise<Layout> {
  await page.evaluate(async () => { await document.fonts.ready; });
  return page.evaluate(() => {
    const CTL = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=switch],[role=checkbox],[role=tab]';
    type Box = { top: number; bottom: number };
    const rect = (e: Element) => e.getBoundingClientRect();
    const shown = (e: Element) => {
      const r = rect(e), s = getComputedStyle(e);
      if (!(r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0')) return false;
      for (let a: Element | null = e; a; a = a.parentElement) if (getComputedStyle(a).opacity === '0') return false;
      return true;
    };
    const isCtl = (e: Element) => e.matches(CTL) && !e.parentElement?.closest(CTL);
    const ctls = (root: ParentNode) => [...root.querySelectorAll(CTL)].filter(e => isCtl(e) && shown(e));
    // boxes whose vertical ranges overlap by more than 2 px share a band
    const bands = (boxes: Box[]) => {
      const out: Box[] = [];
      for (const b of [...boxes].sort((x, y) => x.top - y.top)) {
        const last = out[out.length - 1];
        if (last && b.top < last.bottom - 2) last.bottom = Math.max(last.bottom, b.bottom);
        else out.push({ top: b.top, bottom: b.bottom });
      }
      return out.length;
    };
    const name = (e: Element) => ((e as HTMLElement).id ? '#' + (e as HTMLElement).id + ' ' : '') +
      (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 24);
    const H = window.innerHeight, W = document.documentElement.clientWidth;

    const main = document.querySelector('.pane.main');
    const canvases = main ? [...main.querySelectorAll('canvas')].filter(shown) : [];
    const stagePx = canvases.length ? Math.max(...canvases.map(c => rect(c).height)) : 0;

    const buttons = (root: ParentNode) => ctls(root).filter(e => !e.matches('input[type=range]'));
    const chrome = ['#top', '#rail'].flatMap(s => { const e = document.querySelector(s); return e ? buttons(e) : []; });
    const rail = document.querySelector('#rail');
    const all = ctls(document);
    const own = (e: Element) => [...e.childNodes].some(n => n.nodeType === 3 && (n.textContent ?? '').trim() !== '');
    const clipped = [...document.querySelectorAll('body *')].filter(e => {
      if (!shown(e) || !own(e)) return false;
      const s = getComputedStyle(e), cut = e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0;
      return cut && (s.textOverflow === 'ellipsis' || /hidden|clip/.test(s.overflowX));
    });
    const taps = all.map(e => ({ e, r: rect(e.closest('label') ?? e) }));
    const small = taps.filter(t => Math.min(t.r.width, t.r.height) < 44);
    return {
      stageShare: Math.round((stagePx / H) * 100) / 100,
      stagePx: Math.round(stagePx),
      controlRows: bands(chrome.map(rect)),
      railRows: rail ? bands(buttons(rail).map(rect)) : 0,
      paneCtlRows: main ? bands(ctls(main).map(rect)) : 0,
      clippedText: clipped.length,
      minTapPx: taps.length ? Math.round(Math.min(...taps.map(t => Math.min(t.r.width, t.r.height)))) : 44,
      smallTargets: small.map(t => `${name(t.e)} ${Math.round(t.r.width)}x${Math.round(t.r.height)}`),
      hScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      offscreenCtl: all.filter(e => { const r = rect(e); return r.left < -1 || r.right > W + 1; }).length,
      controls: all.length,
    };
  });
}
