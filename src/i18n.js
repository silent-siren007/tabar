export const state = { lang: 'fa' };
try { const l = localStorage.getItem('tabar-lang'); if (l === 'en' || l === 'fa') state.lang = l; } catch (e) {}
export const setLang = l => { state.lang = l; try { localStorage.setItem('tabar-lang', l); } catch (e) {} };
export const L = o => o[state.lang];
export const num = (n, d = 0) => n.toLocaleString(state.lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
export const UI = {
  brand: { fa: 'تبار', en: 'Tabar' }, sub: { fa: 'نسخه‌ی اولیه · محتوا آزمایشی', en: 'early build · placeholder content' },
  vSkull: { fa: 'جمجمه', en: 'Skull' }, vGlobe: { fa: 'کره', en: 'Globe' }, vTree: { fa: 'درخت', en: 'Tree' },
  note: { fa: 'مقیاس زمان فشرده شده: هرچه به امروز نزدیک‌تر، کشیده‌تر', en: 'Time scale is stretched toward today' },
  ago: { fa: 'سال پیش', en: 'years ago' }, mil: { fa: 'میلیون', en: 'million' }, tho: { fa: 'هزار', en: 'thousand' }, today: { fa: 'امروز', en: 'today' },
  together: { fa: 'گونه‌ی انسانی هم‌زمان روی زمین', en: 'human species alive at once' },
  line: { fa: 'تبار ما', en: 'Our line' }, lineSub: { fa: 'با زمان تغییر می‌کند', en: 'morphs with time' },
  ghost: { fa: 'ما را روی هم بینداز', en: 'Overlay us' }, profile: { fa: 'نیم‌رخ', en: 'Profile' }, front: { fa: 'روبه‌رو', en: 'Front' },
  more: { fa: 'عمیق‌تر', en: 'Go deeper' }, deepest: { fa: 'به عمیق‌ترین لایه رسیدی', en: 'You reached the deepest layer' },
  us: { fa: 'ما', en: 'us' }, seen: { fa: 'کشف‌شده', en: 'Found' },
  fate: { fa: 'سرنوشت', en: 'What happened' }, science: { fa: 'نگاه علمی', en: 'Science note' }, changed: { fa: 'چه چیزی را عوض کرد', en: 'What it changed' },
  brain: { fa: 'حجم مغز', en: 'Brain' }, height: { fa: 'قد', en: 'Height' },
  guess: { fa: 'اول حدس بزن، بعد ببین.', en: 'Guess first, then see.' }, site: { fa: 'محل کشف', en: 'Discovery site' },
  here: { fa: 'چه کسانی اینجا زندگی کردند؟', en: 'Who lived here?' },
  nobody: { fa: 'تا جایی که می‌دانیم، هیچ انسانی به اینجا نرسیده بود.', en: 'As far as we know, no human had reached here.' },
  rough: { fa: 'محدوده‌ها تقریبی‌اند. روی هر نام بزن.', en: 'Ranges are rough. Tap a name.' },
  seeSkull: { fa: 'جمجمه‌اش را ببین', en: 'See its skull' },
  routes: { fa: 'مسیرها', en: 'Routes' }, sites: { fa: 'سایت‌های کشف', en: 'Sites' }, pop: { fa: 'جمعیت (تخمینی)', en: 'Population (est.)' }, ice: { fa: 'یخ (شماتیک)', en: 'Ice (schematic)' },
  popFrom: { fa: 'از ۳۰۰ هزار سال پیش', en: 'from 300k years ago' },
  h0: { fa: '<b>اسلایدر زمان</b> را بکش و ببین همه‌چیز با هم عوض می‌شود', en: 'Drag the <b>time slider</b> and watch everything change together' },
  h1: { fa: 'جمجمه را <b>بچرخان</b> و روی هر بخشش <b>بزن</b>', en: '<b>Rotate</b> the skull and <b>tap</b> any part of it' },
  h2: { fa: 'روی هر جای <b>خشکی</b> بزن: چه کسانی اینجا بودند؟', en: 'Tap anywhere on <b>land</b>: who lived here?' },
  h3: { fa: 'روی <b>نشان‌های رویداد</b> بالای اسلایدر بزن', en: 'Tap the <b>event markers</b> above the slider' }
};
export function fmtT(T) {
  if (T >= 1) return `${num(T, 1)} ${L(UI.mil)} ${L(UI.ago)}`;
  const k = T * 1000, v = k >= 100 ? Math.round(k / 10) * 10 : k >= 20 ? Math.round(k) : Math.round(k * 2) / 2;
  return `${num(v, v % 1 ? 1 : 0)} ${L(UI.tho)} ${L(UI.ago)}`;
}
export const tickLbl = T => T >= 1 ? num(T) + (state.lang === 'fa' ? ' م' : 'M') : num(T * 1000) + (state.lang === 'fa' ? ' هـ' : 'k');
