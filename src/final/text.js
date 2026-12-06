// The dashboard's own words, Persian and English. Words shared with the other pages stay in ../i18n.js.
import { state, L } from '../i18n.js';
const U = {
  title: ['تبار، داشبورد', 'Tabar dashboard'],
  listOf: ['فهرست برای صفحه‌کلید', 'list for the keyboard'], makeMain: ['بزرگ کن', 'Make main'], hide: ['پنهان کن', 'Hide'], view: ['نما', 'View'],
  hideAll: ['فقط پنجره‌ی اصلی', 'Main pane only'], showAll: ['همه‌ی پنجره‌ها', 'All panes'], tray: ['پنجره‌های پنهان', 'Hidden panes'], tabs: ['پنجره‌ها', 'Panes'],
  about: ['درباره‌ی این نما', 'About this view'], ask: ['؟', '?'], aliveN: ['گونه‌ی زنده', 'species alive'], loadFail: ['داده بار نشد. صفحه را دوباره باز کن.', 'The data did not load. Please reload the page.'],
  notAlive: ['در این زمان زنده نبود', 'not alive at this time'], unknown: ['نامعلوم', 'unknown'], cc: ['سی‌سی', 'cc'], cm: ['سانتی‌متر', 'cm'],
  M: ['م', 'M'], K: ['هزار', 'k'], gap: ['هیچ‌یک از این ۲۴ گونه در این زمان ثبت نشده', 'None of these 24 species is listed at this time'],
  makerUnknown: ['سازنده نامعلوم است؛ پنجره‌ها تبار ما را نشان می‌دهند.', 'Maker unknown; the panes show our line.'],
  outside: ['این زمان بیرون از بازه‌ی ثبت‌شده‌ی این گونه است', 'This time is outside the listed span of'],
  candidates: ['نامزدها', 'Candidates'], meeting: ['آمیختگی', 'Meeting'], direction: ['جهت ژن‌ها', 'Gene flow']
};
U.sound = ['صدا هنگام حرکت زمان؛ نت‌ها ساختگی‌اند', 'Sound while time moves; the notes are invented'];
U.invented = ['نت‌ها ساختگی‌اند', 'The notes are invented'];
U.noHeight = ['قد نامعلوم', 'height unknown'];
U.noShape = ['داده‌ای از شکل نیست', 'no shape data'];
U.turnL = ['چرخش به چپ', 'Turn left'];
U.turnR = ['چرخش به راست', 'Turn right'];
U.keys = ['کلیدهای جهت می‌چرخانند؛ کلیدهای + و − یا چرخِ موس بزرگ و کوچک می‌کنند', 'arrow keys turn it; the + and − keys or the wheel zoom'];
U.turnKeys = ['کلیدهای جهت می‌چرخانند', 'arrow keys turn it'];
U.size = ['اندازه', 'Size'];
U.shapeBig = ['شکل (اغراق‌شده)', 'Shape (exaggerated)'];
U.voices = ['حوزه‌ی ذهن', 'areas of mind'];
U.hush = ['سکوت', 'silence'];
U.aboutSrc = ['درباره و منبع‌ها', 'About and sources'];
U.layers = ['لایه‌ها', 'Layers'];
U.options = ['گزینه‌ها: سرعت، نما، لایه‌ها، منابع', 'Options: speed, view, layers, sources'];
U.fromTo = [(a, b) => `از ${a} به ${b}`, (a, b) => `from ${a} to ${b}`];
U.bn = ['میلیارد نورون (برآورد مدل)', 'billion neurons (model estimate)'];
U.lately = ['تازه‌ترین نشانه‌های ذهن', 'Latest signs of mind'];
export const tx = k => U[k][state.lang === 'fa' ? 0 : 1];
// A name without its gloss: "هومو ساپینس، انسان هوشمند" becomes "هومو ساپینس".
export const short = o => L(o).split('،')[0];
U.popAf = ['آفریقایی‌های امروز', 'Africans today'];
U.popOut = ['غیرآفریقایی‌ها', 'Non-Africans'];
U.popPapua = ['پاپوآ و ملانزی', 'Papua and Melanesia'];
U.genesBefore = ['پیش از این آمیختگی؛ هنوز ژنی نیامده', 'Before this mixing: no genes have come in yet'];
U.prevView = ['حالت قبلی', 'Previous view'];
U.nextView = ['حالت بعدی', 'Next view'];
U.repeat = ['تکرار', 'Repeat'];
U.soundOn = ['صدا روشن است', 'Sound is on'];
U.soundOff = ['صدا خاموش است', 'Sound is off'];
U.language = ['زبان', 'Language'];
U.popAfS = ['آفریقا', 'Africa'];
U.popOutS = ['بیرون آفریقا', 'Outside Africa'];
U.popPapuaS = ['پاپوآ', 'Papua'];
