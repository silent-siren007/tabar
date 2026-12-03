// What a pick does: the plan's table, as plain functions of (data, pick, time). No DOM here; qa/final-rules.mjs checks it.
import { onLine } from './time.js';

// Joins content/index.json with content/final.json. Everything the dashboard reads goes through the object this returns.
export function load(ix, fin) {
  const D = { ...ix, makers: fin.makers, places: fin.places, momentInfo: fin.moments, tools: fin.tools, regions: fin.regions, notes: fin.design.notes };
  D.species = ix.species.map(s => ({ ...s, color: fin.design.shades[s.id] }));
  D.meetings = fin.meetings.map(m => ({ ...ix.mixing[m.index], ...m }));
  const by = list => { const m = new Map(list.map(x => [x.id, x])); return id => m.get(id); };
  D.sp = by(D.species); D.site = by(D.sites); D.out = by(D.outputs); D.moment = by(D.moments); D.meeting = by(D.meetings); D.region = by(D.regions);
  D.lineAt = T => onLine(D.sp, T).near;
  const fam = D.families.map(f => f.id);
  D.tree = [...D.species].sort((a, b) => fam.indexOf(a.family) - fam.indexOf(b.family) || b.start - a.start);
  D.litAreas = T => D.areas.filter(a => D.outputs.some(o => o.area === a.id && T <= o.time + 1e-9)).map(a => a.id);
  return D;
}

const FIND = { sp: 'sp', site: 'site', out: 'out', m: 'moment', mix: 'meeting', region: 'region' };
export const record = (D, p) => p && Object.hasOwn(FIND, p.type) ? D[FIND[p.type]](p.id) : undefined;
export const known = (D, p) => !!record(D, p);
export const aliveAt = (s, T) => T <= s.start && T >= s.end;

// "Just inside" the nearest end: half a percent of that date, never more than a tenth of the species' own span.
function intoSpan(s, T) {
  if (aliveAt(s, T)) return T;
  const edge = T > s.start ? s.start : s.end, step = Math.min(edge * .005, (s.start - s.end) * .1);
  return T > s.start ? edge - step : edge + step;
}

// { T, species, place, unknown, outside }: where time goes, who is meant, the place to mark, whether the maker is unknown,
// and which of those species were, by their listed dates, not alive then.
export function resolve(D, p, T) {
  const x = record(D, p), none = { T, species: [], place: null, unknown: false, outside: [] };
  if (!x || p.type === 'region') return none;
  if (p.type === 'sp') return { ...none, T: intoSpan(x, T), species: [x.id] };
  const at = id => id ? D.site(id).place : null, info = p.type === 'out' ? D.makers[x.id] : p.type === 'm' ? D.momentInfo[x.id] : null;
  const species = p.type === 'mix' ? [...new Set(x.species)] : p.type === 'site' ? x.species : info.unknown ? [] : info.species;
  return { T: x.time, species, place: p.type === 'site' ? x.place : p.type === 'out' ? at(D.places[x.id]?.site) : p.type === 'm' ? at(info.site) : at(x.site),
    unknown: p.type === 'site' ? !species.length : !!info?.unknown, outside: species.filter(id => !aliveAt(D.sp(id), x.time)) };
}

// What every pane shows: the picked species (kept while time moves on, marked when not alive), or our line.
export function focusOf(D, p, T) {
  const r = resolve(D, p, T);
  if (r.species.length) return { species: r.species, place: r.place, line: false, shown: r.species.map(id => { const s = D.sp(id); return { sp: s, cc: s.brain_cc, h: s.height_cm, alive: aliveAt(s, T) }; }) };
  const l = onLine(D.sp, T); return { species: [l.near.id], place: r.place, line: true, shown: [{ sp: l.near, cc: l.cc, h: l.h, alive: true }] };
}

// The moment we are in is the last one time has passed.
export function momentAt(D, T) { let i = 0; D.moments.forEach((m, k) => { if (T <= m.time + 1e-9) i = k; }); return i; }
// Next is the first moment younger than now, Back the last one older than now; -1 when there is none.
export function stepMoment(D, T, d) {
  return d > 0 ? D.moments.findIndex(m => m.time < T - 1e-9) : D.moments.findLastIndex(m => m.time > T + 1e-9);
}
