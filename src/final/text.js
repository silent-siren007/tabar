// The dashboard's own words, Persian and English. Words shared with the other pages stay in ../i18n.js.
import { state, L } from '../i18n.js';
const U = {
  title: ['تبار، داشبورد', 'Tabar dashboard'],
  listOf: ['فهرست برای صفحه‌کلید', 'list for the keyboard'], makeMain: ['بزرگ کن', 'Make main'], hide: ['پنهان کن', 'Hide'], view: ['نما', 'View'],
  hideAll: ['فقط پنجره‌ی اصلی', 'Main pane only'], showAll: ['همه‌ی پنجره‌ها', 'All panes'], tray: ['پنجره‌های پنهان', 'Hidden panes'], tabs: ['پنجره‌ها', 'Panes'],
  testPane: ['نقاشی آزمایشی', 'test drawing'], loadFail: ['داده بار نشد. صفحه را دوباره باز کن.', 'The data did not load. Please reload the page.'],
  notAlive: ['در این زمان زنده نبود', 'not alive at this time'], unknown: ['نامعلوم', 'unknown'], cc: ['سی‌سی', 'cc'], cm: ['سانتی‌متر', 'cm']
};
export const tx = k => U[k][state.lang === 'fa' ? 0 : 1];
// A name without its gloss: "هومو ساپینس، انسان هوشمند" becomes "هومو ساپینس".
export const short = o => L(o).split('،')[0];
