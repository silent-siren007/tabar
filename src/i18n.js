export const state = { lang: 'fa' };
try { const l = localStorage.getItem('tabar-lang'); if (l === 'en' || l === 'fa') state.lang = l; } catch (e) {}
export const setLang = l => { state.lang = l; try { localStorage.setItem('tabar-lang', l); } catch (e) {} };
export const L = o => o ? (o[state.lang] ?? o.en ?? '') : '';
export const num = (n, d = 0) => Number(n).toLocaleString(state.lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const U = {
  brand: ['تبار', 'Tabar'],
  stories: ['قصه‌های کشف', 'Discovery stories'], compare: ['مقایسه کن', 'Compare'], compareUs: ['با ما مقایسه کن', 'Compare with us'], morph: ['اسلایدر را بکش تا یکی به دیگری تبدیل شود', 'Drag the slider to turn one into the other'],
  p_vault: ['ارتفاع کاسه‌ی سر', 'Vault height'], p_forehead: ['پیشانی راست', 'Upright forehead'], p_brow: ['برآمدگی ابرو', 'Brow ridge'], p_prognathism: ['جلوآمدگی صورت', 'Projecting face'], p_jaw: ['فک سنگین', 'Heavy jaw'], p_chin: ['چانه', 'Chin'], p_crest: ['تاج روی سر', 'Skull crest'], p_bun: ['برآمدگی پس‌سر', 'Occipital bun'],
  shape: ['شکل جمجمه (شماتیک)', 'Skull shape (schematic)'], began: ['شروع', 'Appeared'], pick: ['انتخاب گونه', 'Choose species'],
  to: ['تا', 'to'], home: ['خانه', 'Home'], back: ['برگشت', 'Back'], moments: ['لحظه‌ها', 'Moments'], myths: ['باور یا واقعیت؟', 'Myth or fact?'],
  ago: ['سال پیش', 'years ago'], mil: ['میلیون', 'million'], tho: ['هزار', 'thousand'], today: ['امروز', 'today'], years: ['سال', 'years'],
  chapter: ['فصل', 'Chapter'], aliveNow: ['در این لحظه روی زمین', 'On Earth at this moment'], nobody: ['هنوز هیچ‌کس', 'No one yet'],
  drag: ['زمان را بکش', 'Drag through time'], dragSub: ['۷ میلیون سال، زیر انگشت تو', '7 million years under your finger'],
  line: ['تبار ما', 'Our line'], overlay: ['ما را روی هم بینداز', 'Overlay us'], profile: ['نیم‌رخ', 'Profile'], front: ['روبه‌رو', 'Front'], rotate: ['بچرخان', 'Drag to rotate'],
  where: ['کجا بودند؟', 'Where were they?'], whereSub: ['روی هر جای خشکی بزن', 'Tap anywhere on land'],
  who: ['چه کسانی هم‌زمان بودند؟', 'Who lived at the same time?'], whoSub: ['روی هر شاخه بزن یا زمان را روی نمودار بکش', 'Tap a branch, or drag time on the chart'],
  together: ['گونه هم‌زمان', 'species alive'], turning: ['لحظه‌های سرنوشت‌ساز', 'Defining moments'], notYet: ['هنوز نرسیده', 'Not yet'],
  mythsTitle: ['۱۲ باور رایج. چندتاش درسته؟', '12 common beliefs. How many are true?'], play: ['شروع', 'Play'],
  routes: ['مسیرها', 'Routes'], sites: ['مکان‌ها', 'Sites'], ice: ['یخ (شماتیک)', 'Ice (schematic)'],
  here: ['چه کسانی اینجا بودند؟', 'Who lived here?'], hereNone: ['تا جایی که می‌دانیم، هیچ انسانی به اینجا نرسیده بود.', 'As far as we know, no human had reached here.'], rough: ['محدوده‌ها تقریبی‌اند', 'Ranges are approximate'],
  brain: ['مغز', 'Brain'], height: ['قد', 'Height'], mass: ['وزن', 'Mass'], lasted: ['دوام آورد', 'Lasted'], us: ['ما', 'us'], you: ['تو', 'you'], yourHeight: ['قد خودت', 'Your height'],
  estimated: ['تخمینی؛ داده‌ی مستقیم نداریم', 'Estimated; no direct measurement'], kg: ['کیلوگرم', 'kg'],
  isNew: ['چه چیزی تازه بود', 'What was new'], kept: ['چه چیزی از قبل مانده بود', 'What it kept'], fate: ['چه بر سرش آمد؟', 'What happened to it?'],
  f_extinct: ['منقرض شد', 'Went extinct'], f_evolved: ['به گونه‌ای دیگر تبدیل شد', 'Evolved into another species'], f_absorbed: ['در جمعیتی دیگر حل شد', 'Absorbed into another population'], f_survives: ['هنوز هست', 'Still here'],
  support: ['پشتوانه', 'Support'], s_weak: ['ضعیف', 'weak'], s_moderate: ['متوسط', 'moderate'], s_strong: ['قوی', 'strong'],
  family: ['خویشاوندان', 'Relatives'], ancestor: ['نیای پیشنهادی', 'Proposed ancestor'], descendants: ['شاخه‌های بعدی', 'Later branches'], neighbours: ['هم‌عصرها', 'Contemporaries'],
  foundAt: ['کجا پیدا شد', 'Where it was found'], photos: ['فسیل واقعی', 'The real fossil'], facts: ['شناسنامه', 'Key facts'],
  deeper: ['عمیق‌تر', 'Deeper'], fossils: ['فسیل‌های کلیدی', 'Key fossils'], debates: ['بحث‌های باز', 'Open debates'], refs: ['منابع', 'References'], showRefs: ['نمایش منابع', 'Show references'],
  certainty: ['میزان اطمینان', 'Certainty'], ledTo: ['به چه انجامید', 'What it led to'], tapChain: ['بزن تا ادامه‌اش را ببینی', 'Tap to see what came next'],
  why: ['چرا مهم بود', 'Why it mattered'], sure: ['از کجا می‌دانیم؟', 'How do we know?'], outputs: ['دستاوردهای همین دوره', 'From the same period'], aliveThen: ['چه کسانی آن زمان زنده بودند', 'Who was alive then'],
  prev: ['قبلی', 'Previous'], next: ['بعدی', 'Next'], onGlobe: ['روی کره ببین', 'See it on the globe'], atTime: ['برو به این زمان', 'Go to this time'],
  whyMatters: ['چرا مهم است', 'Why it matters'], speciesHere: ['گونه‌ها', 'Species'],
  v_true: ['درست', 'True'], v_false: ['نادرست', 'False'], v_half: ['نیمه‌درست', 'Half true'], v_simplified: ['ساده‌شده', 'Oversimplified'], v_not: ['کاملاً درست نیست', 'Not quite right'],
  right: ['درست گفتی', 'You got it'], wrong: ['این‌طور نیست', 'Not quite'], more: ['بیشتر بگو', 'Tell me more'], nextCard: ['بعدی', 'Next'], score: ['امتیاز', 'Score'], again: ['دوباره', 'Again'],
  done: ['تمام شد', 'Done'], found: ['کشف‌شده', 'Found'], loading: ['در حال بارگذاری', 'Loading'], placeholderNote: ['شکل جمجمه و بدن شماتیک است، نه بازسازی دقیق.', 'Skull and body shapes are schematic, not exact reconstructions.'],
  layersT: ['روی کره', 'On the globe'], areasT: ['ذهن و فرهنگ', 'Mind and culture'], speciesN: ['گونه', 'species'], momentT: ['لحظه‌ی سرنوشت‌ساز', 'Defining moment'], ofN: ['از', 'of'], prevM: ['قبلی', 'Back'], nextM: ['بعدی', 'Next'], whyM: ['چرا مهم بود؟', 'Why did it matter?'], aliveCount: ['گونه در این لحظه روی زمین', 'species on Earth at this moment'], openBranch: ['بزن تا گونه‌هایش باز شود', 'Click to open its species'], closeBranch: ['بزن تا بسته شود', 'Click to close'], who2: ['چه کسی', 'Who'], borders: ['مرزهای امروز', 'Modern borders'], speed: ['سرعت', 'Speed'], playL: ['پخش', 'Play'], pauseL: ['مکث', 'Pause'],
  tip_routes: ['مسیرهای تقریبی پخش‌شدن گونه‌ها. خط‌چین یعنی مسیر محل بحث است.', 'Approximate routes of dispersal. A dashed line means the route is debated.'],
  tip_sites: ['جاهایی که فسیل، ابزار یا اثر پیدا شده. هر نشان از زمان خودش به بعد دیده می‌شود.', 'Places where fossils, tools or traces were found. Each mark appears from its own time onward.'],
  tip_ice: ['پیشروی و پسروی یخ قطب‌ها به شکل شماتیک. بازسازی اقلیمی نیست.', 'Polar ice advancing and retreating, as a schematic. Not a climate reconstruction.'],
  tip_borders: ['مرز کشورهای امروز، فقط برای پیدا کردن جاها. در آن زمان وجود نداشتند.', 'Today\'s country borders, only to help you find places. They did not exist then.'],
  fullPage: ['صفحه‌ی کامل', 'Full page'], close: ['بستن', 'Close'], source: ['منبع', 'Source'], ofModern: ['انسان امروزی', 'of a modern human'], modern: ['انسان امروزی', 'Modern human'],
  openBrain: ['مغز را بزرگ کن', 'Open the brain'], openBody: ['بدن‌ها را کنار هم ببین', 'See the bodies side by side'], backGlobe: ['برگشت به کره', 'Back to the globe'],
  noData: ['داده‌ی مستقیم نداریم', 'No direct data'], d_dated: ['تاریخ‌گذاری‌شده', 'Dated'], d_estimated: ['تاریخ برآوردی', 'Estimated date'], d_debated: ['تاریخ محل بحث', 'Debated date'],
  where2: ['کجا', 'Where'], fateShort: ['سرنوشت', 'Fate'], brainT: ['مغز در گذر زمان', 'The brain through time'], bodyT: ['بدن در تبار ما', 'Bodies along our line'],
  neuronsNote: ['نقطه‌ها و اتصال‌ها شماتیک‌اند و با حجم مغز کم و زیاد می‌شوند.', 'Dots and links are schematic. Their number follows brain volume.'],
  bodyNote: ['شکل بدن‌ها شماتیک است و فقط قد، جثه و حالت ایستادن را مقایسه می‌کند.', 'Body shapes are schematic. They compare only height, build and posture.'],
  hint: ['نوار پایین را بکش تا زمان جابه‌جا شود. روی هر چیز بزن تا بیشتر ببینی.', 'Drag the band below to move through time. Click anything to see more.'],
  nearest: ['نزدیک‌ترین اندازه‌گیری', 'Nearest measurement'],
  zoomIn: ['نزدیک‌تر', 'Zoom in'], zoomOut: ['دورتر', 'Zoom out'], time: ['زمان', 'Time'],
  note: ['مقیاس زمان فشرده شده: هرچه به امروز نزدیک‌تر، کشیده‌تر', 'Time scale is stretched toward today'], explore: ['بازش کن', 'Open'], scroll: ['پایین‌تر: کره، درخت و لحظه‌ها', 'Below: the globe, the tree and the moments']
};
export const sep = () => state.lang === 'fa' ? '، ' : ' · ';
export const t = k => U[k] ? U[k][state.lang === 'fa' ? 0 : 1] : k;
export function fmtT(T) {
  if (T <= 0) return t('today');
  if (T >= 1) return `${num(T, T % 1 ? (T * 10 % 1 ? 2 : 1) : 0)} ${t('mil')} ${t('ago')}`;
  const k = T * 1000, v = k >= 100 ? Math.round(k / 5) * 5 : k >= 20 ? Math.round(k) : Math.round(k * 2) / 2;
  return `${num(v, v % 1 ? 1 : 0)} ${t('tho')} ${t('ago')}`;
}
export function fmtDur(T) { return T >= 1 ? `${num(T, 1)} ${t('mil')} ${t('years')}` : `${num(Math.round(T * 1000))} ${t('tho')} ${t('years')}`; }
export function yearParts(T) {
  if (T >= 1) return [num(T, T % 1 ? (T * 10 % 1 ? 2 : 1) : 0), `${t('mil')} ${t('ago')}`];
  const k = T * 1000, v = k >= 100 ? Math.round(k / 5) * 5 : k >= 20 ? Math.round(k) : Math.round(k * 2) / 2;
  return [num(v, v % 1 ? 1 : 0), `${t('tho')} ${t('ago')}`];
}
export const tickLbl = T => T >= 1 ? num(T) + (state.lang === 'fa' ? ' م' : 'M') : num(T * 1000) + (state.lang === 'fa' ? ' هـ' : 'k');
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
