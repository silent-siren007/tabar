// Lesson: the long chase. One scene, five steps: meet, sprint, chase (a model you steer), why, check.
// The chase numbers are a model tuned to the range Liebenberg (2006) reported; they are not measurements.
import { state as lang, num } from './i18n.js';
import { sound } from './sound.js';

const X = {
  eyebrow: ['درس ۱ · بدنی برای دویدن', 'Lesson 1 · A body built to run'], title: ['تعقیب طولانی', 'The long chase'],
  s0: ['ببین', 'Meet'], s1: ['بدو', 'Sprint'], s2: ['تعقیب', 'Chase'], s3: ['چرا', 'Why'], s4: ['آزمون', 'Check'],
  withSound: ['شروع با صدا', 'Start with sound'], quiet: ['بی‌صدا', 'Without sound'], soundOn: ['صدا روشن', 'Sound on'], soundOff: ['صدا خاموش', 'Sound off'],
  h0: ['دو دونده، دو راه برای خنک‌شدن', 'Two runners, two ways to cool down'],
  p0: ['ظهر تابستان در ساوانا. تو روی دو پا ایستاده‌ای و آن‌طرف‌تر یک کودوی نر. بدن هر دوی شما با دویدن داغ می‌شود؛ فرق در این است که این گرما را چطور بیرون می‌دهید.', 'Midsummer noon on the savanna. You stand on two legs; ahead of you, a kudu bull. Running heats both your bodies. The difference is how each of you gets rid of that heat.'],
  c0: ['روی هر کدام بزن.', 'Tap each of them.'],
  tapH: ['تو عرق می‌کنی. پوستِ کم‌مو با میلیون‌ها غدهٔ عرق، با تبخیر خنک می‌شود؛ حتی وسط دویدن.', 'You sweat. Nearly hairless skin with millions of sweat glands cools by evaporation, even in mid-run.'],
  tapK: ['کودو له‌له می‌زند و گرما را با نفس‌های تند بیرون می‌دهد. اما در چهارنعل هر گام با یک نفس قفل است؛ پس تا نایستد نمی‌تواند له‌له بزند.', 'The kudu pants, dumping heat with fast shallow breaths. But at a gallop each stride is locked to one breath, so it cannot pant until it stops.'],
  who: ['کی', 'Who'], how: ['چطور خنک می‌شود', 'Cools by'], while: ['وسط دویدن تند؟', 'While running hard?'],
  you: ['تو', 'You'], kudu: ['کودو', 'Kudu'], sweat: ['عرق', 'sweating'], panting: ['له‌له', 'panting'], yes: ['بله', 'yes'], no: ['نه', 'no'],
  h1: ['اول، راه ساده', 'First, the obvious way'], p1: ['بدو و بگیرش.', 'Run and catch it.'], c1: ['دکمه را بزن و تماشا کن.', 'Press the button and watch.'],
  go: ['بدو!', 'Run!'], again: ['دوباره', 'Again'],
  r1: ['در ۸ ثانیه {m} متر عقب افتادی. در دوی سرعت هیچ شانسی نداری.', 'In 8 seconds you fell {m} m behind. In a sprint you have no chance.'],
  h2: ['حالا عجله نکن', 'Now, do not hurry'],
  p2: ['کودو هر بار که نزدیک شوی می‌تازد و دور می‌شود؛ بعد می‌ایستد تا له‌له بزند و خنک شود. تو فقط ردش را بگیر و نگذار خنک شود.', 'Each time you come close the kudu gallops off, then stops to pant and cool. Just follow its tracks, and do not let it cool.'],
  c2: ['ساعت روز و سرعتت را انتخاب کن، شروع کن و نمودار را ببین.', 'Pick the time of day and your pace, start, and watch the chart.'],
  noon: ['ظهر · ۴۰ درجه', 'Noon · 40 °C'], morning: ['صبح · ۲۵ درجه', 'Morning · 25 °C'], pace: ['سرعت تو', 'Your pace'], kmh: ['کیلومتر در ساعت', 'km/h'],
  w0: ['قدم‌زدن', 'walking'], w1: ['دوی نرم', 'easy jog'], w2: ['دوی پیوسته', 'steady run'], w3: ['دوی تند', 'hard run'],
  start: ['شروع تعقیب', 'Start the chase'], stop: ['توقف', 'Stop'],
  gH: ['گرمای تو', 'Your heat'], gW: ['آب بدن تو', 'Your water'], gK: ['گرمای کودو', 'Kudu heat'], limit: ['حد تحمل', 'limit'], hours: ['ساعت', 'hours'],
  air: ['هوا', 'Air'], dist: ['مسافت', 'Distance'], time: ['زمان', 'Time'], result: ['نتیجه', 'Result'], km: ['کیلومتر', 'km'], h: ['س', 'h'], min: ['د', 'min'], m: ['متر', 'm'],
  o_win: ['کودو از گرما ایستاد', 'The kudu stopped, overheated'], o_heat: ['خودت زیادی داغ شدی', 'You overheated'], o_water: ['آب بدنت ته کشید', 'You ran out of water'],
  o_cool: ['هر بار کاملاً خنک شد', 'It cooled off every time'], o_time: ['شب شد', 'Night fell'], o_stop: ['نیمه‌کاره', 'stopped'],
  t_win: ['کودو دیگر نمی‌تواند بدود. هیچ‌وقت از او تندتر نبودی.', 'The kudu can run no more. You were never faster than it.'],
  t_heat: ['زیادی تند رفتی و مجبور شدی در سایه بایستی. کمی آهسته‌تر.', 'You went too fast and had to stop in the shade. A little slower.'],
  t_water: ['پیش از آن‌که کودو از پا بیفتد، آب بدنت ته کشید. کمی تندتر.', 'Your water ran out before the kudu gave in. A little faster.'],
  t_cool: ['هر بار که به او رسیدی، خنک شده بود. این‌طوری تا شب هم نمی‌رسی.', 'Every time you caught up it had cooled off. You will not get there by nightfall.'],
  t_time: ['شب شد و کودو هنوز سرپاست.', 'Night fell and the kudu is still on its feet.'],
  h3: ['چه شد؟', 'What just happened'],
  p3a: ['هر تاخت کودو را کمی داغ‌تر کرد و هر مکث، کمتر از آن خنکش کرد. دندانه‌های نمودار همین است: گرما پله‌پله بالا می‌رود تا به حد تحمل برسد.', 'Each gallop made the kudu a little hotter, and each pause cooled it by less than that. That is the sawtooth on the chart: heat climbing step by step to the limit.'],
  p3b: ['در هوای خنک این ترفند کار نمی‌کند، چون کودو در هر مکث کاملاً خنک می‌شود. برای همین شکارچی داغ‌ترین ساعت روز را انتخاب می‌کند.', 'In cool air the trick fails, because the kudu cools completely at every pause. That is why the hunter picks the hottest hour of the day.'],
  f1h: ['اندازه‌گیری‌شده', 'Measured'], f1: ['در کالاهاری، شکارچیان در گرمای ۳۹ تا ۴۲ درجه، ۲۵ تا ۳۵ کیلومتر را در ۲ تا ۵ ساعت دنبال کودو رفته‌اند (Liebenberg 2006).', 'In the Kalahari, hunters have followed kudu for 25 to 35 km over 2 to 5 hours in 39 to 42 °C heat (Liebenberg 2006).'],
  f2h: ['رد پا', 'Tracks'], f2: ['بیشتر راه، کودو را نمی‌بینی. باید از روی رد پا بفهمی کجا رفته و چقدر خسته است؛ یعنی چیزی را که نمی‌بینی در ذهن بسازی.', 'For most of the way you cannot see the kudu. You must read from its tracks where it went and how tired it is: building in your mind what you cannot see.'],
  f3h: ['هنوز محل بحث', 'Still debated'], f3: ['بدن ما از حدود ۲ میلیون سال پیش نشانه‌های سازگاری با دوی طولانی دارد (Bramble و Lieberman 2004). این‌که نیاکان ما چقدر واقعاً این‌طور شکار می‌کردند روشن نیست (Pickering و Bunn 2007).', 'From about 2 million years ago our bodies show adaptations to long-distance running (Bramble & Lieberman 2004). How much our ancestors actually hunted this way is unclear (Pickering & Bunn 2007).'],
  tryMorning: ['هنوز صبح خنک را امتحان نکرده‌ای. به قدم «تعقیب» برگرد و ببین.', 'You have not tried the cool morning yet. Go back to “Chase” and see.'],
  tryNoon: ['هنوز ظهر موفق نشده‌ای. به قدم «تعقیب» برگرد و سرعتت را عوض کن.', 'You have not succeeded at noon yet. Go back to “Chase” and change your pace.'],
  h4: ['آزمون', 'Check'], of: ['از', 'of'],
  q0: ['روی کسی بزن که می‌تواند وسط دویدن تند خنک شود.', 'Tap the one who can cool down while running hard.'], q0h: ['روی خود تصویر جواب بده.', 'Answer on the picture itself.'],
  q1: ['این شکار را کی شروع می‌کنی؟', 'When do you start this hunt?'], q1a: ['خنکای صبح', 'Cool of the morning'], q1b: ['داغ‌ترین ساعت روز', 'Hottest hour of the day'],
  q2: ['کودو چرا می‌بازد؟', 'Why does the kudu lose?'], q2a: ['چون از تو کندتر است', 'It is slower than you'], q2b: ['چون فرصت خنک‌شدن پیدا نمی‌کند', 'It never gets time to cool down'],
  a0: ['تو. عرق‌کردن وسط دویدن هم کار می‌کند؛ له‌له‌زدن نه.', 'You. Sweating works in mid-run; panting does not.'],
  a1: ['ظهر. گرما به نفع کسی است که عرق می‌کند.', 'Noon. Heat favours the one who sweats.'],
  a2: ['کودو خیلی تندتر است. چیزی که ندارد، وقت برای خنک‌شدن است.', 'The kudu is far faster. What it lacks is time to cool.'],
  right: ['درست', 'Right'], wrong: ['نه', 'No'], doneT: ['تمام شد', 'Done'], score: ['امتیاز', 'Score'], next: ['بعدی', 'Next'], back: ['قبلی', 'Back'], home: ['خانه', 'Home'],
  gap: ['فاصله', 'gap'],
  honest: ['دونده‌ها و منظره طراحی ما هستند. اعداد تعقیب یک مدل است که با بازهٔ گزارش‌شده از کالاهاری تنظیم شده، نه اندازه‌گیری؛ سرعت‌های مسابقه هم اعداد مدل‌اند (تو ۲۵ و کودو ۶۰ کیلومتر در ساعت). روایت از قسمت ۲ پادکست «خداحافظ آفریقا».',
    'The runners and the landscape are our drawings. The chase numbers are a model tuned to the range reported from the Kalahari, not measurements; the sprint speeds are model numbers too (you 25, kudu 60 km/h). Story from episode 2 of the podcast “Khodahafez Africa”.'],
  src: ['منابع: Bramble و Lieberman 2004، Nature · Liebenberg 2006، Current Anthropology · Bramble و Carrier 1983، Science · Pickering و Bunn 2007، Journal of Human Evolution', 'Sources: Bramble & Lieberman 2004, Nature · Liebenberg 2006, Current Anthropology · Bramble & Carrier 1983, Science · Pickering & Bunn 2007, Journal of Human Evolution']
};
const tx = k => X[k][lang.lang === 'fa' ? 0 : 1];

// ---------- the model ----------
export const M = { near: 60, far: 1200, kSpeed: 12, kGain: .0017, coolHot: .00034, coolMild: .0012, safeHot: 2.8, safeMild: 3.6, hGain: .001, hCool: .0004, day: 6 * 3600 };
export const newRun = (pace, air) => ({ pace, air, t: 0, dist: 0, g: 400, kH: .05, hH: 0, water: 1, k: 'rest', target: M.far, peak: 0, out: null, hist: [[0, .05, 0]], mark: 0 });
export function stepRun(r, h) {
  if (r.out) return; const hot = r.air === 40, v = r.pace;
  if (r.k === 'rest') { r.g -= v * h; r.kH = Math.max(0, r.kH - (hot ? M.coolHot : M.coolMild) * h);
    if (r.g <= M.near) { r.k = 'flee'; r.target = M.far * (1 - .4 * r.kH); mark(r); } }
  else if (r.k === 'flee') { r.g += (M.kSpeed - v) * h; r.kH += M.kGain * h;
    if (r.kH >= 1) { r.kH = 1; r.k = 'spent'; mark(r); } else if (r.g >= r.target) { r.k = 'rest'; mark(r); } }
  else { r.g -= v * h; if (r.g <= 8) { r.g = 8; r.out = 'win'; } }
  const safe = hot ? M.safeHot : M.safeMild;
  r.hH = Math.max(0, r.hH + (v > safe ? (v - safe) * M.hGain : -M.hCool) * h);
  r.water -= (.000026 + .000017 * v) * (hot ? 1 : .6) * h;
  r.t += h; r.dist += v * h; r.peak = Math.max(r.peak * (1 - h / 3600), r.kH);
  if (r.out) return;
  if (r.hH >= 1) r.out = 'heat'; else if (r.water <= 0) r.out = 'water';
  else if (r.t > 2.5 * 3600 && r.peak < .3) r.out = 'cool'; else if (r.t >= M.day) r.out = 'time';
  if (r.out) mark(r);
}
const mark = r => r.hist.push([r.t, r.kH, r.hH]);

// ---------- lesson state (kept across re-renders, e.g. a language switch) ----------
const st = { step: 0, started: false, tap: { h: false, k: false }, said: null, sprint: null, sprintDone: null, pace: 1.8, air: 40, run: null, prev: null, runs: [], q: 0, res: [], answered: null };
let token = 0;
const fmtDur = s => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return (h ? `${num(h)} ${tx('h')} ` : '') + `${num(m)} ${tx('min')}`; };
const paceWord = v => tx(v < 1.8 ? 'w0' : v < 2.6 ? 'w1' : v < 3.3 ? 'w2' : 'w3');

export function renderLesson(root, api) {
  const my = ++token, $ = s => root.querySelector(s);
  root.innerHTML = `<div class="wrap lesson">
    <span class="eyebrow">${tx('eyebrow')}</span><h1>${tx('title')}</h1>
    <nav class="steps" id="lsSteps"></nav>
    <div class="say" id="lsSay"></div>
    <div class="pane lstage"><canvas id="lsCv"></canvas><div class="cap" id="lsCap" aria-live="polite"></div>
      <button class="pill snd" id="lsSnd"></button>
      <div class="gate" id="lsGate"><button class="go" data-s="1">${tx('withSound')}</button><button class="pill" data-s="0">${tx('quiet')}</button></div></div>
    <div class="ctl" id="lsCtl"></div>
    <div class="note" id="lsNote"></div>
    <div class="lnav"><button class="pill" id="lsBack">${tx('back')}</button><button class="go" id="lsNext">${tx('next')}</button></div>
    <p class="sub">${tx('honest')}</p><p class="sub">${tx('src')}</p></div>`;
  const cv = $('#lsCv'), g = cv.getContext('2d'), fa = lang.lang === 'fa';
  let W = 0, H = 0, hit = {}, A = { hp: 0, kp: 0, scroll: 0, drops: [], puffs: [], hr: 0, kr: 0, beat: 0, pantT: 0, breath: 0, flash: null };

  // ---------- panels ----------
  function steps() {
    const done = [st.tap.h && st.tap.k, !!st.sprintDone, st.runs.some(r => r.out === 'win'), st.step > 3, st.res.length === 3];
    $('#lsSteps').innerHTML = [0, 1, 2, 3, 4].map(i => `<button data-i="${i}" class="${i === st.step ? 'cur' : ''} ${done[i] ? 'done' : ''}">${done[i] ? '✓' : num(i + 1)} ${tx('s' + i)}</button>`).join('');
    $('#lsBack').disabled = st.step === 0; $('#lsNext').hidden = st.step === 4;
  }
  function say() {
    const i = st.step; let h = `<h2>${tx('h' + i)}</h2>`;
    if (i < 3) h += `<p>${tx('p' + i)}</p><p class="cue">${tx('c' + i)}</p>`;
    if (i === 3) h += `<p>${tx('p3a')}</p><p>${tx('p3b')}</p>`;
    if (i === 4) h = `<h2>${tx('h4')} ${st.q < 3 ? `${num(st.q + 1)} ${tx('of')} ${num(3)}` : ''}</h2>` + (st.q < 3 ? `<p class="q">${tx('q' + st.q)}</p>${st.q === 0 ? `<p class="cue">${tx('q0h')}</p>` : ''}` : `<p class="q">${tx('doneT')}. ${tx('score')}: ${num(st.res.filter(Boolean).length)} / ${num(3)}</p>`);
    $('#lsSay').innerHTML = h;
  }
  const bar = (k, v, warn) => `<div class="gauge"><span>${tx(k)}</span><div class="track ${warn ? 'warn' : ''}"><i id="b_${k}" style="width:${Math.round(v * 100)}%"></i></div></div>`;
  function ctl() {
    const el = $('#lsCtl'), i = st.step;
    if (i === 0 || i === 3) el.innerHTML = '';
    if (i === 1) el.innerHTML = `<button class="go" id="lsGo" ${st.sprint ? 'disabled' : ''}>${tx(st.sprintDone ? 'again' : 'go')}</button>`;
    if (i === 2) { const r = st.run, live = r && !r.out;
      el.innerHTML = `<div class="row"><button class="pill" data-air="40" aria-pressed="${st.air === 40}" ${live ? 'disabled' : ''}>${tx('noon')}</button><button class="pill" data-air="25" aria-pressed="${st.air === 25}" ${live ? 'disabled' : ''}>${tx('morning')}</button></div>
        <label class="pace"><span>${tx('pace')}: <b id="lsPaceV"></b></span><input type="range" id="lsPace" min="1.2" max="4" step="0.1" value="${st.pace}" aria-label="${tx('pace')}"></label>
        <div class="gauges">${bar('gK', r ? r.kH : 0, 1)}${bar('gH', r ? r.hH : 0, 1)}${bar('gW', r ? Math.max(0, r.water) : 1)}</div>
        <button class="go" id="lsRun">${tx(live ? 'stop' : 'start')}</button>`;
      paceLbl(); }
    if (i === 4) el.innerHTML = st.q === 1 || st.q === 2 ? `<div class="opts">${['a', 'b'].map(o => `<button data-o="${o}" class="${st.answered ? (o === 'b' ? 'ok' : st.answered === o ? 'no' : '') : ''}" ${st.answered ? 'disabled' : ''}>${tx('q' + st.q + o)}</button>`).join('')}</div>${fb()}`
      : st.q === 0 ? fb() : `<div class="row"><button class="pill" id="lsRedo">${tx('again')}</button><a class="go" href="#home">${tx('home')}</a></div>`;
  }
  const fb = () => st.answered ? `<p class="fb ${st.res[st.q] ? 'ok' : 'no'}"><b>${tx(st.res[st.q] ? 'right' : 'wrong')}.</b> ${tx('a' + st.q)}</p><button class="go" id="lsQNext">${tx('next')}</button>` : '';
  function paceLbl() { const el = $('#lsPaceV'); if (el) el.textContent = `${num(st.pace * 3.6, 1)} ${tx('kmh')}${fa ? '، ' : ' · '}${paceWord(st.pace)}`; }
  function chart() {
    const w = 300, h = 120, x = t => 26 + t / M.day * (w - 34), y = v => h - 20 - Math.min(1, v) * (h - 36);
    const line = (hs, k) => hs.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[k]).toFixed(1)}`).join('');
    let o = `<line x1="26" x2="${w - 8}" y1="${y(1)}" y2="${y(1)}" class="lim"/><text x="${w - 8}" y="${y(1) - 4}" text-anchor="end">${tx('limit')}</text><line x1="26" x2="${w - 8}" y1="${y(0)}" y2="${y(0)}" class="ax"/>`;
    for (let k = 0; k <= 4; k += 2) o += `<text x="${x(k * 3600)}" y="${h - 5}" text-anchor="middle">${num(k)}</text>`;
    o += `<text x="${w - 8}" y="${h - 5}" text-anchor="end">${tx('hours')}</text>`;
    if (st.prev) o += `<path d="${line(st.prev.hist, 1)}" class="k prev"/>`;
    if (st.run) { const r = st.run, hs = r.out ? r.hist : [...r.hist, [r.t, r.kH, r.hH]]; o += `<path d="${line(hs, 2)}" class="hh"/><path d="${line(hs, 1)}" class="k"/>`; }
    return `<div class="chart"><svg viewBox="0 0 ${w} ${h}" direction="ltr" role="img" aria-label="${tx('gK')}">${o}</svg><div class="key"><span><i class="k"></i>${tx('gK')}</span><span><i class="hh"></i>${tx('gH')}</span></div></div>`;
  }
  const table = (head, rows) => `<table><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  function note() {
    const el = $('#lsNote'), i = st.step, q = '<span class="qm">?</span>';
    if (i === 0) el.innerHTML = table([tx('who'), tx('how'), tx('while')], [[tx('you'), st.tap.h ? tx('sweat') : q, st.tap.h ? tx('yes') : q], [tx('kudu'), st.tap.k ? tx('panting') : q, st.tap.k ? tx('no') : q]]);
    if (i === 1) el.innerHTML = st.sprintDone ? `<p class="fb no">${tx('r1').replace('{m}', num(st.sprintDone))}</p>` : '';
    if (i === 2) el.innerHTML = chart() + (st.run && st.run.out && st.run.out !== 'stop' ? `<p class="fb ${st.run.out === 'win' ? 'ok' : 'no'}">${tx('t_' + st.run.out)}</p>` : '') +
      (st.runs.length ? table([tx('air'), tx('pace'), tx('dist'), tx('time'), tx('result')], st.runs.slice(-5).map(r => [`${num(r.air)}°`, num(r.pace * 3.6, 1), `${num(r.dist / 1000, 1)} ${tx('km')}`, fmtDur(r.t), tx('o_' + r.out)])) : '');
    if (i === 3) { const won = st.runs.some(r => r.air === 40 && r.out === 'win'), mor = st.runs.some(r => r.air === 25);
      el.innerHTML = (st.run ? chart() : '') + (!won ? `<p class="fb">${tx('tryNoon')}</p>` : !mor ? `<p class="fb">${tx('tryMorning')}</p>` : '') +
        `<div class="facts3">${[1, 2, 3].map(k => `<div><b>${tx('f' + k + 'h')}</b><p>${tx('f' + k)}</p></div>`).join('')}</div>`; }
    if (i === 4) el.innerHTML = '';
  }
  function cap(s) { st.said = s; $('#lsCap').textContent = s || ''; $('#lsCap').hidden = !s; }
  function all() { steps(); say(); ctl(); note(); $('#lsSnd').textContent = tx(sound.on ? 'soundOn' : 'soundOff'); $('#lsSnd').setAttribute('aria-pressed', String(sound.on)); $('#lsGate').hidden = st.started; }
  function setStep(i) { if (st.run && !st.run.out) endRun('stop'); st.sprint = null; st.step = Math.max(0, Math.min(4, i)); cap(null); all(); sound.tap(); }
  function endRun(force) { const r = st.run; if (!r) return; if (force && !r.out) r.out = force; st.runs.push({ air: r.air, pace: r.pace, dist: r.dist, t: r.t, out: r.out });
    if (r.out === 'win') { sound.good(); api.seen('lesson:chase'); } else if (r.out !== 'stop') sound.bad(); ctl(); note(); steps(); }

  // ---------- events ----------
  root.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { st.started = true; sound.set(b.dataset.s === '1'); sound.wind(true, st.air === 40); sound.tap(); return all(); }
    if (b.id === 'lsSnd') { sound.set(!sound.on); sound.wind(sound.on, st.air === 40); return all(); }
    if (b.dataset.i) return setStep(+b.dataset.i);
    if (b.id === 'lsNext') return setStep(st.step + 1);
    if (b.id === 'lsBack') return setStep(st.step - 1);
    if (b.id === 'lsGo') { st.sprint = { t: 0, g: 30 }; st.sprintDone = null; ctl(); note(); return; }
    if (b.dataset.air) { st.air = +b.dataset.air; sound.wind(sound.on, st.air === 40); sound.tap(); return ctl(); }
    if (b.id === 'lsRun') { if (st.run && !st.run.out) return endRun('stop'); if (st.run && st.run.hist.length > 3) st.prev = st.run; st.run = newRun(st.pace, st.air); sound.tap(); ctl(); note(); return; }
    if (b.dataset.o) return answer(b.dataset.o === 'b', b.dataset.o);
    if (b.id === 'lsQNext') { st.q++; st.answered = null; cap(null); if (st.q === 3) api.seen('lesson:chase-check'); return all(); }
    if (b.id === 'lsRedo') { st.q = 0; st.res = []; st.answered = null; return all(); }
  };
  root.oninput = e => { if (e.target.id === 'lsPace') { st.pace = +e.target.value; if (st.run && !st.run.out) st.run.pace = st.pace; paceLbl(); } };
  function answer(ok, tag) { if (st.answered) return; st.res[st.q] = ok; st.answered = tag || 'x'; ok ? sound.good() : sound.bad(); say(); ctl(); steps(); }
  cv.onpointerdown = e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, inb = b => b && x >= b[0] - 14 && x <= b[2] + 14 && y >= b[1] - 14 && y <= b[3] + 14;
    const who = inb(hit.h) ? 'h' : inb(hit.k) ? 'k' : null; if (!who || !st.started) return;
    if (st.step === 0) { st.tap[who] = true; A.flash = { who, t: 3.5 }; cap(tx(who === 'h' ? 'tapH' : 'tapK')); who === 'k' ? sound.pant() : sound.breath(true, .6); note(); steps(); }
    if (st.step === 4 && st.q === 0) { A.flash = { who, t: 2 }; answer(who === 'h'); }
  };

  // ---------- drawing ----------
  const hex = (a, b, f) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`; };
  function human(x, G, s, p, r, heat) {
    const L1 = s * .25, L2 = s * .26, hipY = G - (L1 + L2) * (1 - .06 * r) + Math.abs(Math.sin(p)) * s * .02 * r, lean = .22 * r;
    g.strokeStyle = '#3b2a22'; g.lineWidth = s * .075; g.lineCap = 'round'; g.lineJoin = 'round';
    const limb = (ox, oy, a, bend, l1, l2) => { const kx = ox + Math.sin(a) * l1, ky = oy + Math.cos(a) * l1, a2 = a - bend; g.beginPath(); g.moveTo(ox, oy); g.lineTo(kx, ky); g.lineTo(kx + Math.sin(a2) * l2, ky + Math.cos(a2) * l2); g.stroke(); };
    const sx = x + Math.sin(lean) * s * .3, sy = hipY - Math.cos(lean) * s * .3;
    for (const o of [Math.PI, 0]) { g.globalAlpha = o ? .55 : 1; limb(x, hipY, Math.sin(p + o) * .85 * r, (.1 + Math.max(0, -Math.cos(p + o)) * 1.3) * r + .02, L1, L2); limb(sx, sy, Math.sin(p + o + Math.PI) * .9 * r + (o ? -.14 : .14) * (1 - r), -(.25 + 1.15 * r), s * .15, s * .14); }
    g.globalAlpha = 1; g.beginPath(); g.moveTo(x, hipY); g.lineTo(sx, sy); g.stroke();
    const hx = sx + Math.sin(lean) * s * .1, hy = sy - s * .11; g.fillStyle = hex('#3b2a22', '#8a3524', heat * .7); g.beginPath(); g.arc(hx, hy, s * .075, 0, 7); g.fill();
    return { box: [x - s * .2, hy - s * .1, x + s * .25, G], head: [hx, hy] };
  }
  function kuduDraw(x, G, s, p, r, heat, pant) {
    const leg = s * .34, by = G - leg - s * .13 + Math.sin(p * 2) * s * .012 * r, col = hex('#9c7c58', '#b5553c', heat), dk = hex('#6f573d', '#7f3526', heat);
    g.lineCap = 'round'; g.strokeStyle = dk; g.lineWidth = s * .05;
    [[-.3, 0], [-.24, Math.PI], [.26, Math.PI * .5], [.32, Math.PI * 1.5]].forEach(([dx, o]) => { const a = Math.sin(p + o) * .75 * r, kx = x + dx * s + Math.sin(a) * leg * .5, ky = by + s * .08 + Math.cos(a) * leg * .5, a2 = a - (dx < 0 ? -1 : 1) * Math.max(0, Math.cos(p + o)) * .9 * r;
      g.beginPath(); g.moveTo(x + dx * s, by + s * .06); g.lineTo(kx, ky); g.lineTo(kx + Math.sin(a2) * leg * .56, Math.min(G, ky + Math.cos(a2) * leg * .56)); g.stroke(); });
    g.fillStyle = col; g.beginPath(); g.ellipse(x, by, s * .4, s * (.15 + (pant ? Math.sin(A.pantT * 9) * .008 : 0)), 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = s * .012; for (let i = -2; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * s * .09, by - s * .13); g.lineTo(x + i * s * .09 - s * .02, by + s * .08); g.stroke(); }
    const nx = x + s * .34, ny = by - s * .06, hx = nx + s * .16, hy = ny - s * .3 + (pant ? s * .04 : 0);
    g.strokeStyle = col; g.lineWidth = s * .11; g.beginPath(); g.moveTo(nx, ny); g.lineTo(hx, hy); g.stroke();
    g.fillStyle = col; g.beginPath(); g.ellipse(hx + s * .07, hy + s * .02, s * .1, s * .055, .35, 0, 7); g.fill();
    g.beginPath(); g.ellipse(hx - s * .04, hy - s * .05, s * .05, s * .025, -.6, 0, 7); g.fill();
    g.strokeStyle = dk; g.lineWidth = s * .022; for (const k of [0, 1]) { g.beginPath(); g.moveTo(hx, hy - s * .04); for (let i = 1; i <= 12; i++) g.lineTo(hx - i * s * .012 - k * s * .03 + Math.sin(i * .9 + k) * s * .03, hy - s * .04 - i * s * .028); g.stroke(); }
    g.strokeStyle = dk; g.lineWidth = s * .02; g.beginPath(); g.moveTo(x - s * .39, by - s * .04); g.lineTo(x - s * .45, by + s * .12); g.stroke();
    const mx = hx + s * .15, my = hy + s * .06; if (pant) { g.fillStyle = '#d9788a'; g.beginPath(); g.ellipse(mx, my + s * .02, s * .018, s * .035, .2, 0, 7); g.fill(); }
    return { box: [x - s * .47, hy - s * .4, x + s * .52, G], mouth: [mx, my] };
  }
  function tree(x, G, s) { g.strokeStyle = 'rgba(70,52,30,.55)'; g.lineWidth = s * .06; g.beginPath(); g.moveTo(x, G); g.lineTo(x + s * .04, G - s * .6); g.stroke(); g.fillStyle = 'rgba(92,110,60,.6)'; g.beginPath(); g.ellipse(x + s * .04, G - s * .66, s * .5, s * .13, 0, 0, 7); g.fill(); }
  function draw(dt) {
    const dpr = Math.min(2, devicePixelRatio || 1), cw = cv.clientWidth, ch = Math.round(Math.max(210, Math.min(400, cw * .56)));
    if (cw !== W || ch !== H) { W = cw; H = ch; cv.style.height = H + 'px'; cv.width = W * dpr; cv.height = H * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const hot = st.air === 40 || st.step !== 2, G = H * .8, r = st.run, live = st.step === 2 && r && !r.out;
    const sky = g.createLinearGradient(0, 0, 0, G); hot ? (sky.addColorStop(0, '#f1dca6'), sky.addColorStop(1, '#f5c98b')) : (sky.addColorStop(0, '#a9cbe0'), sky.addColorStop(1, '#f2d7c2'));
    g.fillStyle = sky; g.fillRect(0, 0, W, G);
    const sx = hot ? W * .7 : W * .16, sy = hot ? H * .16 : G - H * .1, sr = H * (hot ? .06 : .075), glow = g.createRadialGradient(sx, sy, sr * .4, sx, sy, sr * 4);
    glow.addColorStop(0, hot ? 'rgba(255,255,240,.95)' : 'rgba(255,196,120,.9)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, G);
    g.fillStyle = hot ? '#fffdf0' : '#ffb872'; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
    g.fillStyle = hot ? 'rgba(170,140,95,.5)' : 'rgba(120,130,140,.45)'; g.beginPath(); g.moveTo(0, G);
    for (let i = 0; i <= 24; i++) { const px = i / 24 * W; g.lineTo(px, G - H * (.06 + .035 * Math.sin((px + A.scroll * .08) * .012) + .02 * Math.sin((px + A.scroll * .08) * .031))); } g.lineTo(W, G); g.fill();
    for (let i = 0; i < 5; i++) { const sp = W * .55 + 60, px = (((i * sp * .8 - A.scroll * .35) % (sp * 4)) + sp * 4) % (sp * 4) - sp * .5; tree(px, G, H * (.3 + (i % 3) * .06)); }
    g.fillStyle = hot ? '#caa462' : '#b9a374'; g.fillRect(0, G, W, H - G);
    g.strokeStyle = 'rgba(90,70,30,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const px = (((i * 53.7 - A.scroll) % (W + 60)) + W + 60) % (W + 60) - 30, py = G + 6 + (i * 37 % (H - G - 10)); g.beginPath(); g.moveTo(px, py); g.lineTo(px - 2, py - 7); g.moveTo(px, py); g.lineTo(px + 3, py - 6); g.stroke(); }

    // where everyone is
    let gap = 110, hr = 0, kr = 0, kHeat = .1, hHeat = 0, pant = false;
    if (st.step === 1 && st.sprint) { gap = st.sprint.g; hr = 1; kr = 1; hHeat = .3; }
    else if (st.step === 1 && st.sprintDone) { gap = st.sprintDone + 30; pant = true; kHeat = .3; hHeat = .5; }
    else if (st.step === 2 && r) { gap = r.g; kHeat = r.kH; hHeat = r.hH; hr = r.out ? 0 : Math.min(1, r.pace / 3); kr = r.k === 'flee' && !r.out ? 1 : 0; pant = r.k !== 'flee' && r.kH > .12; }
    if (A.flash) { A.flash.t -= dt; if (A.flash.who === 'k') pant = true; if (A.flash.t <= 0) A.flash = null; }
    A.hr += (hr - A.hr) * Math.min(1, dt * 6); A.kr += (kr - A.kr) * Math.min(1, dt * 6);
    const hp0 = A.hp, kp0 = A.kp; A.hp += dt * Math.PI * (1.4 + 1.6 * hr) * (A.hr > .05 ? 1 : 0); A.kp += dt * 15 * (A.kr > .05 ? 1 : 0); A.pantT += dt; A.scroll += dt * 150 * A.hr;
    const hx = W * .17, far = Math.min(1, Math.sqrt(Math.max(0, gap) / 1250)), kx = hx + W * .13 + far * W * .58, ks = H * (.5 - .3 * far), hs = H * .42;
    if (st.step === 2 && r) { g.fillStyle = 'rgba(70,50,25,.5)'; for (let px = hx + 26; px < kx - ks * .5; px += 17) { g.beginPath(); g.ellipse(px, G + 9 + (Math.round(px / 17) % 2) * 5, 2.6, 1.5, 0, 0, 7); g.fill(); } }
    const kb = kuduDraw(kx, G, ks, A.kp, A.kr, kHeat, pant), hb = human(hx, G, hs, A.hp, A.hr, hHeat); hit = { h: hb.box, k: kb.box };
    if (A.flash && (st.step === 0 || st.step === 4)) { const b = hit[A.flash.who]; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.setLineDash([5, 5]); g.strokeRect(b[0] - 6, b[1] - 6, b[2] - b[0] + 12, b[3] - b[1] + 12); g.setLineDash([]); }
    // sweat and breath
    const sweating = A.hr > .2 || (A.flash && A.flash.who === 'h');
    if (sweating && Math.random() < dt * (10 + 30 * hHeat)) A.drops.push({ x: hb.head[0] + (Math.random() - .5) * hs * .2, y: hb.head[1] + Math.random() * hs * .3, vx: -30 - Math.random() * 40 * A.hr, vy: 10, a: 1 });
    if (pant && Math.random() < dt * 9) A.puffs.push({ x: kb.mouth[0], y: kb.mouth[1], r: 2, a: .7 });
    g.fillStyle = '#4f9ed1'; A.drops = A.drops.filter(d => { d.x += d.vx * dt; d.vy += 300 * dt; d.y += d.vy * dt; d.a -= dt * 1.6; if (d.a <= 0 || d.y > G) return false; g.globalAlpha = d.a; g.beginPath(); g.ellipse(d.x, d.y, 1.6, 2.6, 0, 0, 7); g.fill(); return true; });
    g.fillStyle = '#fff'; A.puffs = A.puffs.filter(d => { d.x += 26 * dt; d.y -= 8 * dt; d.r += 14 * dt; d.a -= dt * 1.3; if (d.a <= 0) return false; g.globalAlpha = d.a * .6; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); return true; }); g.globalAlpha = 1;
    if ((st.step === 1 && (st.sprint || st.sprintDone)) || (st.step === 2 && r)) { g.font = `700 13px Vazirmatn, system-ui, sans-serif`; g.textAlign = 'center'; g.direction = fa ? 'rtl' : 'ltr'; const lbl = `${tx('gap')} ${num(Math.round(gap / 5) * 5)} ${tx('m')}`, mx = (hx + kx) / 2, tw = g.measureText(lbl).width + 16;
      g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.roundRect(mx - tw / 2, G - hs - 28, tw, 22, 11); g.fill(); g.fillStyle = '#2b2118'; g.fillText(lbl, mx, G - hs - 12); }
    // sound, tied to what the bodies are doing
    if (A.hr > .3 && Math.floor(A.hp / Math.PI) !== Math.floor(hp0 / Math.PI)) { sound.step(hr > .8); if (Math.floor(A.hp / Math.PI) % 2 === 0) { A.breath ^= 1; sound.breath(!!A.breath, Math.max(hHeat, hr * .5)); } }
    if (A.kr > .3 && gap < 450 && Math.floor(A.kp / 2.2) !== Math.floor(kp0 / 2.2)) sound.hoof();
    if (pant && gap < 400 && Math.floor(A.pantT * 4.5) !== Math.floor((A.pantT - dt) * 4.5)) sound.pant();
    if (live || st.sprint) { A.beat -= dt; if (A.beat <= 0) { sound.heart(); A.beat = 60 / (75 + 100 * Math.max(hHeat, hr * .6)); } }
  }

  // ---------- loop ----------
  let last = performance.now(), ui = 0;
  (function tick(now) {
    if (my !== token || !cv.isConnected || root.hidden) { if (my === token) { sound.wind(false); if (st.run && !st.run.out) st.run.out = 'stop'; st.sprint = null; } return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (st.step === 1 && st.sprint) { st.sprint.t += dt; st.sprint.g += (60 - 25) / 3.6 * dt; if (st.sprint.t >= 8) { st.sprintDone = Math.round(st.sprint.g - 30); st.sprint = null; sound.bad(); ctl(); note(); steps(); } }
    const r = st.run;
    if (st.step === 2 && r && !r.out) { let left = dt * 300; while (left > 0 && !r.out) { const h = Math.min(3, left); stepRun(r, h); left -= h; }
      if (r.out) endRun(); else if ((ui += dt) > .2) { ui = 0; for (const [k, v] of [['gK', r.kH], ['gH', r.hH], ['gW', Math.max(0, r.water)]]) { const b = root.querySelector('#b_' + k); if (b) b.style.width = Math.round(v * 100) + '%'; } note(); } }
    draw(dt); requestAnimationFrame(tick);
  })(last);
  all(); cap(st.said);
}
