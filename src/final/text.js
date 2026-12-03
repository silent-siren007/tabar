// The dashboard's own words, Persian and English. Words shared with the other pages stay in ../i18n.js.
import { state, L } from '../i18n.js';
const U = {
  title: ['تبار، داشبورد', 'Tabar dashboard'],
  listOf: ['فهرست برای صفحه‌کلید', 'list for the keyboard'], makeMain: ['بزرگ کن', 'Make main'], hide: ['پنهان کن', 'Hide'], view: ['نما', 'View'],
  hideAll: ['فقط پنجره‌ی اصلی', 'Main pane only'], showAll: ['همه‌ی پنجره‌ها', 'All panes'], tray: ['پنجره‌های پنهان', 'Hidden panes'], tabs: ['پنجره‌ها', 'Panes'],
  about: ['درباره‌ی این نما', 'About this view'], ask: ['؟', '?'], aliveN: ['گونه‌ی زنده', 'species alive'], testPane: ['نقاشی آزمایشی', 'test drawing'], loadFail: ['داده بار نشد. صفحه را دوباره باز کن.', 'The data did not load. Please reload the page.'],
  notAlive: ['در این زمان زنده نبود', 'not alive at this time'], unknown: ['نامعلوم', 'unknown'], cc: ['سی‌سی', 'cc'], cm: ['سانتی‌متر', 'cm'],
  M: ['م', 'M'], K: ['هزار', 'k'], gap: ['در این لحظه هیچ فسیلی نداریم', 'No fossil from this moment'],
  lineNote: ['از اندازه‌گیری‌های دو سوی این لحظه درون‌یابی شده', 'Blended between the measurements on both sides of this moment'],
  makerUnknown: ['سازنده نامعلوم است؛ پنجره‌ها تبار ما را نشان می‌دهند.', 'Maker unknown; the panes show our line.'],
  outside: ['این زمان بیرون از بازه‌ی ثبت‌شده‌ی این گونه است', 'This time is outside the listed span of'],
  candidates: ['نامزدها', 'Candidates'], meeting: ['آمیختگی', 'Meeting'], direction: ['جهت ژن‌ها', 'Gene flow']
};
U.seaNow = ['دریا نزدیک امروز', 'Sea near today’s level'];
U.seaLow = [n => `دریا ${n} متر پایین‌تر`, n => `Sea ${n} m lower`];
U.fromTo = [(a, b) => `از ${a} به ${b}`, (a, b) => `from ${a} to ${b}`];
export const tx = k => U[k][state.lang === 'fa' ? 0 : 1];
// A name without its gloss: "هومو ساپینس، انسان هوشمند" becomes "هومو ساپینس".
export const short = o => L(o).split('،')[0];
