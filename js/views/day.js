import { nextPrayer } from '../prayer.js?v=8a1df5a795';
import { elapsed, perUnit } from '../timer.js?v=8a1df5a795';
import { guess } from '../icons.js?v=8a1df5a795';
import { cupsBy } from '../life.js?v=8a1df5a795';
import { clockText, t, lang, cash, dFull, dLong, dShort, local, num } from '../i18n.js?v=8a1df5a795';
import { toDate, plus, range, weekday, weekStart } from '../dates.js?v=8a1df5a795';
import { band, BONUS } from '../score.js?v=8a1df5a795';
import { badge, bloom, esc, WEEK_TINT, icon, iconButton, hue, tip, tone } from '../ui.js?v=8a1df5a795';
import { living, sample, world } from '../world.js?v=8a1df5a795';
import { lineOf } from '../lines.js?v=8a1df5a795';

export const startCard = () => `<section class="start">${badge('leaf', 60, 'huge')}<h2>${t.startTitle}</h2><p>${t.startText}</p><div class="actions"><button type="button" class="main" data-do="new-topic">${t.addTopic}</button><button type="button" class="line" data-do="bulk">${t.startMany}</button></div></section>`;

/* the week as a line, Friday to Thursday, that rises and falls with each day's result */
function garland(book) {
  const from = weekStart(book.now), days = range(from, plus(from, 6)), run = book.greenStreak(), best = Math.max(run, book.records().longest);
  const top = Math.max(40, ...days.filter((d) => d <= book.now).map((d) => book.day(d) || 0)), y = (v) => 18 + (1 - v / top) * 28, /* the best day of the week touches the top, so the ups and downs can be seen */ rtl = document.documentElement.dir !== 'ltr', pts = days.map((d, i) => [rtl ? 700 - (i * 100 + 50) : i * 100 + 50, d > book.now ? null : book.day(d)]).filter(([, v]) => v != null).map(([x, v]) => [x, +y(v).toFixed(1)]), wave = pts.map(([x, h], i) => { if (!i) return `M${x} ${h}`; const [a, b] = pts[i - 1], m = (a + x) / 2; return `C${m} ${b} ${m} ${h} ${x} ${h}`; }).join(''); // it bends softly and never goes past a day's own value
  return `<section class="garland"><header><h2>${t.weekChain}</h2><p>${t.chainOf(run, best)}</p></header><div class="wk-line"><svg viewBox="0 0 700 52" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="M50 46H650"/>${pts.length > 1 ? `<path class="area" d="${wave}L${pts.at(-1)[0]} 46L${pts[0][0]} 46Z"/><path class="go" d="${wave}"/>` : ''}</svg><ol>${days.map((d) => { const later = d > book.now, v = later ? null : book.day(d); return `<li class="${d === book.now ? 'now' : ''}"><button type="button" style="--y:${y(v ?? 0).toFixed(1)}px" ${later ? 'disabled' : `data-do="open" data-day="${d}"`} aria-label="${dLong(d)}${later ? '' : `: ${v ?? 0}%`}" ${tip(`${dLong(d)}${later ? '' : `: ${v ?? 0}%`}`)}><i class="${v == null ? 'wait' : ''}"></i><b dir="ltr">${v == null ? '' : `${v}%`}</b></button><span>${d === plus(book.now, -1) ? t.dayBefore : d === plus(book.now, 1) ? t.dayAfter : t.wdShort[weekday(d)]}</span></li>`; }).join('')}</ol></div></section>`;
}
function nudge(book, life) {
  const c = life.coach(book); if (!c) return `<section class="nudge">${phrase(life, book.now)}</section>`; const p = book.day(book.now) ?? 0, y = book.day(plus(book.now, -1)), v = c.topic ? book.topicOn(c.topic, book.now).share * 100 : 100;
  const text = { all: () => t.co.all, bills: () => t.co.bills(cash(c.sum)), bed: () => t.co.bed, close: () => t.co.close(c.names.join(t.andWord), c.topic.name, c.ok, c.n), start: () => t.co.start, drink: () => t.co.drink, water: () => t.co.water(c.n, c.goal, c.more, c.due), walk: () => (c.steps ? t.co.steps(num(c.left), c.min) : t.co.walk(c.min)), pages: () => t.co.pages(num(c.left), c.min), next: () => t.co.next(c.name), pray: () => t.co.pray(c.name), rest: () => t.co.rest }[c.key]();
  const line = `${badge(c.topic?.icon || 'star', c.topic ? Math.max(v, 30) : 100)}<b>${esc(text)}</b>`;
  return `<section class="nudge">${phrase(life, book.now)}<h2>${t.nearest}</h2>${c.topic ? `<a ${hue(c.topic)} href="#panel-${esc(c.topic.id)}" data-do="jump" data-id="${esc(c.topic.id)}">${line}</a>` : `<p>${line}</p>`}${y && p > y ? `<p class="second">${t.beatDone(p - y)}</p>` : y && y - p > 0 && y - p <= 12 ? `<p class="second">${t.beatGo(y - p)}</p>` : ''}</section>`;
}
/* three quiet hours: what the end of the month looks like if today goes on */
function ahead(life) {
  const a = life.ahead(), row = (ic, v, l) => `<li>${icon(ic)}<b><bdi>${v}</bdi></b><span>${l}</span></li>`;
  return `<section class="ahead"><h2>${t.aheadTitle}</h2><p>${t.aheadText(dShort(a.end))}</p><ul>${a.kg > 0 ? row('heart', `−${num(a.kg, 1)} ${t.kg}`, t.aheadKg) + row('goals', `−${num(a.waist, 1)} ${t.cm}`, t.part.waist) : ''}${a.pages ? row('book', num(a.pages), t.aheadPages) : ''}${a.pay.map((g) => row('coin', cash(g.amount), esc(g.name))).join('')}</ul></section>`;
}
/* before the first day: when it starts and what it holds, with nothing counted yet */
function soon(book, life) {
  const day = life.base, rows = book.active(day).map((p) => [p, book.of(p.id).filter((x) => book.at(x, day)).length]).filter((r) => r[1]);
  return `<section class="soon"><h2>${t.soonTitle(dLong(day))}</h2><p>${t.soonText}</p><ul>${rows.map(([p, n]) => `<li ${hue(p)}>${badge(p.icon, 100)}<div><b>${esc(p.name)}</b><small>${t.soonN(n)}</small></div></li>`).join('')}</ul></section>`;
}
const setup = (life) => { const need = [['health', 'heart', t.healthPlan, life.s.tasks.calories && !life.health()], ['money', 'coin', t.moneyPlan, life.s.tasks.spend && !life.money()], ['book', 'book', t.bookNew, life.s.tasks.pages && !life.books().length]].filter((x) => x[3]); return need.length ? `<section class="setup"><div><h2>${t.setupTitle}</h2><p>${t.setupText}</p></div>${need.map(([k, i, l]) => `<button type="button" id="plan-${k}" data-do="plan" data-kind="${k}">${icon(i)}${l}</button>`).join('')}</section>` : ''; };

/* a counted task: press minus or plus, or write the number; the card fills as it grows */
const stepOf = (target) => (target >= 1000 ? 500 : target >= 100 ? 30 : target >= 50 ? 15 : target >= 25 ? 5 : 1);
const stepper = (task, a) => { const money = task.limit === 'spend', free = money || task.flex === 'shift', id = esc(task.id), by = money ? 0.5 : stepOf(a.plan.target), u = money ? t.currency : esc(local(a.plan.unit)); return `<span class="step">${iconButton('minus', `${t.less}: ${task.title}`, `id="s-${id}" data-do="step" data-id="${id}" data-by="-${by}"`)}<label><input id="q-${id}" data-count="${id}" ${free ? 'type="text" inputmode="decimal" autocomplete="off"' : 'type="number" inputmode="numeric" min="0"'} value="${Math.max(0, a.value)}" aria-label="${esc(task.title)}${t.comma}${u}"><i>${a.plan.target ? `/ ${num(a.plan.target, 2)} ` : ''}${u}</i></label>${iconButton('plus', `${t.moreOne}: ${task.title}`, `id="a-${id}" data-do="step" data-id="${id}" data-by="${by}"`)}</span>`; };
const gap = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
function sub(task, a, book, life, day) {
  if (a.x) return a.out ? t.xOut : t.xZero;
  if (task.clock) return a.at != null ? `${clockText(a.at)}${t.comma}<bdi dir="ltr">${Math.round(a.done * 100)}%</bdi>` : a.done >= 1 ? '' : t.clockTap;
  if (task.topic === 'pray' && life.prayers(day)?.[task.id] != null) { const now = new Date(), near = day === book.now ? nextPrayer(life.prayers(day), now.getHours() * 60 + now.getMinutes()) : null; return `${clockText(life.prayers(day)[task.id])}${near?.key === task.id && a.done < 1 ? `<em class="near" data-np="${life.prayers(day)[task.id]}">${t.inTime(gap(near.left))}</em>` : ''}`; }
  if (a.bill) return `${cash(a.amount)}${t.comma}${a.done ? t.billPaid : a.last ? t.billUntil(dShort(a.last)) : a.late ? t.billLate(dShort(a.bill)) : t.billDue(dShort(a.bill))}`;
  if (a.plan?.auto) return a.plan.target == null ? t.setPlan : `<bdi dir="ltr">${num(a.value)} / ${num(a.plan.target)}</bdi> ${esc(local(a.plan.unit))}`;
  if (task.limit) { const money = task.limit === 'spend', f = money ? cash : num; if (a.plan.target == null) return t.setPlan; if (money) return stepper(task, a); return a.over ? t.overBy(f(a.value - a.plan.target)) : `<bdi dir="ltr">${num(a.value, 1)} / ${num(a.plan.target, 1)}</bdi> ${money ? t.currency : esc(local(a.plan.unit))}`; }
  if (a.plan?.unit) return stepper(task, a);
  const late = task.type === 'once' && a.done < 1 ? Math.round((toDate(day) - toDate(a.run.from)) / 864e5) : 0, streak = task.type === 'rep' && day === book.now ? book.streak(task) : 0;
  if (task.due && a.done < 1) return task.due < book.now ? t.overdue(dShort(task.due)) : t.until(dShort(task.due));
  return late ? t.carried(late) : streak > 1 ? t.rowShort(streak) : '';
}
/* each built-in task carries its own small picture */
const MARK = { bed: 'moon', wake: 'dawn', fajr: 'dawn', dhuhr: 'sun', asr: 'haze', maghrib: 'dusk', isha: 'moon', baqara: 'book', calories: 'fire', protein: 'egg', train: 'lift', walk: 'shoe', spend: 'coin', extra: 'heart' };
/* the picture someone chose, or the built-in one, or the one that fits the words of the title */
export const picture = (task) => task.icon || MARK[task.id] || guess(task.title);
const mark = (task, a, card) => { const k = task.icon || (a.bill ? guess(task.title) || 'bill' : picture(task)) || (card ? 'circle-check' : ''); return k ? `<span class="glyph">${icon(k)}</span>` : ''; };
/* water: a glass that takes one more cup with every press */
function glass(task, a, id, name, isNow) {
  const goal = a.plan.target || 10, n = Math.max(0, a.value), p = Math.min(100, (n / goal) * 100), due = isNow && !a.x && a.done < 1 ? cupsBy(goal, new Date().getHours()) : 0, y = (74 - 62 * Math.min(1, due / goal)).toFixed(1); // a dashed line on the glass: where the water should be by now
  return `<li class="tile water ${a.x ? 'is-x' : a.done >= 1 ? 'is-full' : ''}" data-t="w"><i class="fill" data-glide="fill-${id}" data-g="${a.x ? 0 : p}" style="--g:${a.x ? 0 : p}"></i><button type="button" class="face" id="c-${id}" data-do="cup" data-id="${id}" aria-label="${name}: ${t.of(n, goal)}${t.comma}${t.cupAdd}"></button>
    <svg class="glass-w" viewBox="0 0 64 76" aria-hidden="true"><defs><clipPath id="gl-${id}"><path d="M8 6h48l-6 62a5 5 0 0 1-5 4H19a5 5 0 0 1-5-4Z"/></clipPath></defs><g clip-path="url(#gl-${id})"><rect class="empty" width="64" height="76"/><g class="water-l" data-glide="cup-${id}" data-g="${p}" style="--g:${p}"><path class="wave w2" d="M-64 6q16-7 32 0t32 0 32 0 32 0 32 0V90H-64Z"/><path class="wave" d="M-64 6q16 7 32 0t32 0 32 0 32 0 32 0V90H-64Z"/></g></g><path class="rim-w" d="M8 6h48l-6 62a5 5 0 0 1-5 4H19a5 5 0 0 1-5-4Z"/>${[0.25, 0.5, 0.75].map((k) => `<path class="tick-w" d="M${(12.5 + (1 - k) * -4).toFixed(1)} ${(70 - 62 * k).toFixed(1)}h5"/>`).join('')}${due ? `<path class="due-w" d="M5 ${y}h54"/>` : ''}</svg>
    <div class="txt"><b>${name}</b><small>${a.x ? t.xZero : a.done >= 1 ? t.cupFull : t.cupHint}</small><span class="cups"><b data-n="${n}">${n}</b> / ${goal} <span class="u">${esc(local(a.plan.unit))}</span></span>${due ? `<span class="by-now ${n >= due ? 'ok' : ''}"><i></i>${n >= due ? t.cupsOk : t.cupsBy(due)}</span>` : ''}</div>${iconButton('minus', `${t.less}: ${name}`, `id="s-${id}" data-do="step" data-id="${id}" data-by="-1"`, 'less')}${iconButton('more', `${t.details}: ${name}`, `id="n-${id}" data-do="details" data-id="${id}"`, 'dots')}</li>`;
}
/* the pages left and the days left for them */
const pagesWhy = (life, day) => { const r = life.readOn(day); return r ? t.pagesLeft(num(r.left), num(r.days)) : ''; };
/* the money left from other days, or spent over them */
function spareWhy(life, day) { const b = life.spareOn(day)?.balance || 0; return b > 0 ? `<b class="bal up">${t.spareUp(cash(b))}</b>` : b < 0 ? `<b class="bal down">${t.spareDown(cash(-b))}</b>` : ''; }
/* the hours kept from longer days */
function hoursWhy(life, day) { const b = life.shiftOn(day)?.balance || 0; return b > 0 ? `<b class="bal up">${t.hoursOver(num(b, 2))}</b>` : b < 0 ? `<b class="bal down">${t.hoursUnder(num(-b, 2))}</b>` : ''; }
/* work longer than one day: how much of the whole thing is behind, today's minutes included */
function wholeOf(life, w, task, day) {
  const today = life.value(task.id, day), done = Math.min(w.need, w.done + today), p = Math.floor((done / w.need) * 100), over = w.done + today >= w.need && life.place(w.before + today);
  return `<span class="whole"><span>${t.ofHours(num(Math.round(done / 6) / 10, 1), num(Math.round(w.need / 6) / 10, 1))} <b dir="ltr">${p}%</b></span><i><u style="width:${p}%"></u></i>${over ? `<span>${t.thenNext(esc(over.week.items[over.item]))}</span>` : ''}</span>`;
}
/* why the project asks for more or less than usual, and what extra work today takes off tomorrow */
function shift(life, w, task, day) {
  const next = day === life.now && life.value(task.id, day) > w.target ? life.workOn(plus(day, 1)) : null, by = w.target - w.usual;
  if (next && next.target < w.target) return t.projTmrw(next.target);
  return by < 0 && w.gap < 0 ? t.projLess(-by, -w.gap) : by > 0 && w.gap > 0 ? t.projMore1(by) : '';
}
/* a vitamin: a capsule that fills with one press */
const capsule = (task, a, id, name) => `<li class="tile vit is-${a.x ? 'x' : a.done >= 1 ? 'done' : 'open'}"><i class="fill" style="width:${a.done >= 1 && !a.x ? 100 : 0}%"></i><button type="button" class="face" id="c-${id}" data-do="tap" data-id="${id}" aria-pressed="${a.done >= 1 && !a.x}" aria-label="${name}: ${t.state[a.x ? 'x' : a.done >= 1 ? 'done' : 'open']}"></button>${task.look === 'powder' ? '<svg class="cap jar-p" viewBox="0 0 60 30" aria-hidden="true"><rect x="19" y="1.500" width="22" height="6" rx="2" class="half"/><path d="M20.500 8.500h19c1.500 1.500 2 3 2 5V25a3.500 3.500 0 0 1-3.500 3.500H22a3.500 3.500 0 0 1-3.500-3.500V13.500c0-2 .5-3.500 2-5Z" class="case"/><path d="M18.500 18c4-3 7 1.500 11.500 0s7-3 11.500 0v7a3.500 3.500 0 0 1-3.500 3.500H22a3.500 3.500 0 0 1-3.500-3.500Z" class="half"/></svg>' : `<svg class="cap" viewBox="0 0 60 30" aria-hidden="true"><rect x="2" y="3" width="56" height="24" rx="12" class="case"/><path d="M30 3H14a12 12 0 0 0 0 24h16Z" class="half"/><path d="M12 9h12M38 9h9" class="gloss"/></svg>`}<b>${name}</b>${iconButton('more', `${t.details}: ${name}`, `id="n-${id}" data-do="details" data-id="${id}"`, 'dots')}</li>`;
function tile(book, life, task, day) {
  const a = book.at(task, day), id = esc(task.id), name = esc(task.title);
  if (task.id === 'water' && a.plan?.unit) return glass(task, a, id, name, day === book.now);
  if (task.topic === 'vits' && !task.icon && task.type === 'rep' && !a.plan?.unit) return capsule(task, a, id, name);
  const eating = !!task.limit && a.logged && !a.over && a.plan.target > 0 && a.value < a.plan.target && !(task.limit === 'spend' && !a.value); // every card with a number colours exactly as far as its number goes
  const state = a.x || (a.at != null && a.done <= 0) ? 'x' : a.done >= 1 && !eating ? 'done' : a.over ? 'over' : 'open';
  const card = task.card && !a.plan?.unit && !a.bill, square = card || ((task.topic === 'pray' || task.topic === 'sleep' || task.topic === 'vits') && task.type === 'rep' && !a.plan?.unit);
  const counted = !!a.plan?.unit && !a.plan.auto && !a.plan.limit && !a.x, part = state === 'done' ? 100 : eating ? Math.round((a.value / a.plan.target) * 100) : a.plan?.limit ? (a.over ? 100 : 0) : Math.round(a.done * 100), used = a.plan?.limit && !eating && a.logged && a.plan.target ? Math.min(100, Math.round((a.value / a.plan.target) * 100)) : null;
  const per = a.x || a.bill ? 0 : perUnit(task), run = per && day === book.now ? life.s.plans.timers?.runs?.[task.id] : null;
  return `<li class="tile is-${state} ${a.bonus ? 'is-bonus' : a.bill ? 'is-bill' : counted || (task.limit === 'spend' && a.plan?.target != null && !a.x) ? `is-count${task.limit === 'spend' || task.flex === 'project' || task.flex === 'shift' ? ' is-long' : ''}` : square ? `is-square${task.clock ? ' is-clock' : ''}${task.topic === 'pray' && life.prayers(day) ? ' is-clock is-pray' : ''}${card ? ' is-card' : ''}` : ''}" data-band="${a.over ? 'w' : band(part)}"><i class="fill" data-glide="fill-${id}" data-g="${part}" style="--g:${part}"></i>
    <button type="button" class="face" id="c-${id}" data-do="tap" data-id="${id}" aria-pressed="${state === 'done'}" aria-label="${name}: ${t.state[state === 'over' ? 'x' : state]}" title="${esc(local(task.note) || t.tapDone)}"></button>
    ${task.id === 'pages' && !task.icon ? '' : mark(task, a, card)}${task.id === 'pages' && !task.icon ? `<svg class="open-book" viewBox="0 0 44 32" aria-hidden="true"><path class="cv" d="M2 6c8-3 15-2 20 2 5-4 12-5 20-2v22c-8-3-15-2-20 2-5-4-12-5-20-2Z"/><path class="pg" d="M22 8c-5-4-11-4.500-17-2.500v18.500c6-2 12-1.500 17 2.500 5-4 11-4.500 17-2.500V5.500C33 3.500 27 4 22 8Z"/><path class="flip" d="M22 8c5-4 11-4.500 17-2.500v18.500c-6-2-12-1.500-17 2.500Z"/><path class="mid" d="M22 8v18.500"/></svg>` : ''}<div class="txt"><b>${name}</b><small>${sub(task, a, book, life, day)}</small>${task.whole || ''}${run ? `<span class="tm-run" data-tm="${run.start}" data-base="${Math.max(0, a.value || 0)}" data-per="${per}" data-target="${run.day === day ? a.plan?.target || 0 : 0}"><button type="button" id="tm-${id}" data-do="timer" data-id="${id}" aria-label="${t.tm.edit}: ${name}">${icon('timer')}<b dir="ltr">0:00:00</b><small>${t.tm.since(clockText(new Date(run.start).getHours() * 60 + new Date(run.start).getMinutes()))}</small></button>${iconButton('stop', `${t.tm.stop}: ${task.title}`, `id="ts-${id}" data-do="timer-stop" data-id="${id}"`, 'tm-stop')}</span>` : ''}${task.why ? `<span class="why">${task.why}</span>` : ''}${task.limit === 'spend' && a.over && !task.spare ? `<span class="why">${t.overBy(cash(a.value - a.plan.target))}</span>` : ''}</div>
    ${task.type === 'once' && !card && day === book.now && state === 'open' ? `<span class="grip" data-grip="${id}" title="${t.drag}">${icon('grip')}</span>` : ''}${a.bonus || a.bill || a.plan?.auto ? '' : iconButton('cross', `${a.x ? t.unmark : t.markX}: ${task.title}`, `id="x-${id}" data-do="x" data-id="${id}" aria-pressed="${a.x}"`, 'cross')}${per && !run ? iconButton('play', `${t.tm.start}: ${task.title}`, `id="tm-${id}" data-do="timer" data-id="${id}"`, 'tm-go') : ''}${iconButton('more', `${t.details}: ${task.title}`, `id="n-${id}" data-do="details" data-id="${id}"`, 'dots')}${used == null ? '' : `<span class="used" aria-hidden="true"><i data-band="${a.over ? 'w' : 4}" style="width:${used}%"></i></span>`}</li>`;
}
/* what is left of today, moving with the clock; a mark shows bedtime until it is kept */
const BED = 22;
const DAYBAR = (bed) => `<section class="daybar" id="daybar"><p>${t.dayLeft} <b dir="ltr" id="left-clock">--:--:--</b>${bed ? `<small id="left-bed"></small>` : ''}</p><div class="track" aria-hidden="true"><i id="left-bar"></i>${bed ? `<em class="bed-m" ${tip(t.bedAt)}></em>` : ''}<span id="left-sun">${icon('sun')}</span></div><p class="now-t" id="left-now" dir="ltr"></p></section>`;
export function tick() {
  const ms = Date.now(); document.querySelectorAll('[data-tm]').forEach((e) => { const gone = ms - e.dataset.tm; e.querySelector('b').textContent = elapsed(gone); const goal = +e.dataset.target, fill = e.closest('.tile')?.querySelector('.fill'); if (goal && fill) { const g = Math.min(100, ((+e.dataset.base + gone / 6e4 / e.dataset.per) / goal) * 100); fill.style.setProperty('--g', g.toFixed(1)); } }); // the card keeps filling while the clock runs
  document.querySelectorAll('[data-np]').forEach((e) => { const d = new Date(), left = e.dataset.np - d.getHours() * 60 - d.getMinutes(); if (left >= 0) e.innerHTML = t.inTime(gap(left)); });
  const c = document.getElementById('left-clock'); if (!c) return; const d = new Date(), end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), s = Math.max(0, Math.floor((end - d) / 1000)), two = (n) => String(n).padStart(2, '0'), gone = (1 - s / 86400) * 100, day = d.getHours() >= 6 && d.getHours() < 18;
  c.textContent = `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; document.getElementById('left-bar').style.width = `${gone.toFixed(2)}%`; const k = document.getElementById('left-sun'); k.style.insetInlineStart = `${gone.toFixed(2)}%`; if (k.dataset.k !== String(day)) { k.dataset.k = day; k.innerHTML = icon(day ? 'sun' : 'moon'); }
  const bed = document.getElementById('left-bed'); if (bed) { const m = Math.ceil((BED * 3600 - (86400 - s)) / 60); bed.textContent = m > 0 ? t.toBed(`${Math.floor(m / 60)}:${two(m % 60)}`) : t.bedNow; }
  document.getElementById('left-now').textContent = `${two(d.getHours())}:${two(d.getMinutes())}`;
}
/* the sentence of the day, with a pencil to write your own instead */
const phrase = (life, day) => { const own = life.s.prefs?.lines || {}; return `<div class="phrase"><p dir="auto">${esc(lineOf(day, lang, own))}</p>${day === life.now ? iconButton('edit', t.lineEdit, 'id="line-edit" data-do="line"') : ''}</div>`; };
function waiting(book) {
  const list = book.topics.flatMap((p) => book.of(p.id).filter((x) => book.waiting(x)).map((x) => [p, x]));
  return `<aside class="waiting" data-drop="waiting"><h2>${t.waitingN(list.length)}</h2>${list.length ? `<ul>${list.map(([p, x]) => `<li><span class="grip" data-grip="${esc(x.id)}" title="${t.drag}">${icon('grip')}</span><button type="button" class="name" id="w-${esc(x.id)}" data-do="edit-task" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc(p.name)}</small></button>${iconButton('plus', `${t.toToday}: ${x.title}`, `id="g-${esc(x.id)}" data-do="to-today" data-id="${esc(x.id)}"`, 'round')}</li>`).join('')}</ul>` : `<p>${t.nothingWaiting}</p>`}</aside>`;
}
/* a topic of plain tasks shows them as cards; one with amounts, bills or long work keeps its rows */
const asCards = (topic, book) => !['pray', 'sleep', 'vits', 'food', 'sport', 'read', 'money'].includes(topic.id) && !book.of(topic.id).some((x) => x.flex || x.limit || x.reach || x.type === 'bill' || x.sched?.at(-1)?.unit);
export function dayView(book, life, day, preview) {
  const isNow = day === book.now, p = preview ?? book.day(day) ?? 0, topics = book.active(day), load = preview == null ? living(book, day) : sample(preview), alive = load.items.length + load.big.length;
  const left = book.tasks.filter((x) => book.open(x, day)).length, did = book.tally(day).done, empty = topics.filter((x) => !x.later && !book.freeOn(x.id, day) && !book.topicOn(x, day).tasks).length;
  const wait = isNow && life.base > day, quiet = !wait && isNow && preview == null && life.idle(), msg = wait && preview == null ? t.soonMsg : p === 100 ? t.allDone : preview == null && isNow && empty ? t.emptyTopics(empty) : !alive ? t.landBare : isNow && preview == null && left ? (did ? t.didOf(did, did + left) : t.dayStart(left)) : t.landNow(p);
  const head = (isNow ? DAYBAR(book.tasks.some((x) => x.id === 'bed' && book.at(x, day) && !(book.at(x, day).done >= 1 || book.at(x, day).at != null))) : '') + (isNow && !wait && book.topics.length ? '' : phrase(life, day)) + world(p, load, `<div class="when"><div class="day-row"><h1>${t.wd[toDate(day).getDay()]}</h1><div class="days">${iconButton('prev', t.prevDay, 'id="d-prev" data-do="day" data-by="-1"')}${isNow ? '' : `${iconButton('next', t.nextDay, 'id="d-next" data-do="day" data-by="1"')}<button type="button" id="d-now" data-do="go" data-to="today">${t.backToday}</button>`}</div></div><p>${dFull(day)}</p><p class="msg">${msg}</p></div><div class="score" dir="ltr" data-n="${p}" aria-label="${t.dayScore} ${p}%">${p}<small>%</small></div>`);
  if (!book.topics.length) return head + startCard();
  if (wait) return head + soon(book, life);
  /* bills paid together show as one card with their total */
  const grouped = (list) => { const same = (k) => list.filter((b) => b.group === k.group); return list.filter((k) => !k.group || same(k)[0] === k).map((k) => (k.group && same(k).length > 1 ? { ...k, title: t.billsOne, note: same(k).map((b) => `${b.title} ${cash(b.amount)}`).join(t.comma), amount: same(k).reduce((a, b) => a + b.amount, 0) } : k)); };
  const rank = (k) => { const a = book.at(k, day); return a.bonus ? 3 : k.type === 'bill' ? 1 : k.type === 'rep' ? 0 : 2; };
  const panels = topics.map((x) => {
    const s = book.topicOn(x, day), v = Math.round(s.share * 100), list = grouped(book.of(x.id).map((k) => { const w = k.flex === 'project' && life.workOn(day); return w ? { ...k, title: w.title, note: t.okWhen(w.week.ok), why: shift(life, w, k, day), whole: wholeOf(life, w, k, day) } : k.flex === 'books' ? { ...k, why: pagesWhy(life, day) } : k.flex === 'shift' ? { ...k, why: hoursWhy(life, day) } : k.limit === 'spend' && life.spareOn(day) ? { ...k, why: spareWhy(life, day), spare: true } : k; }).filter((k) => book.at(k, day)).sort((a, b) => rank(a) - rank(b))), cards = asCards(x, book); if (cards) list.forEach((k, i) => { list[i] = { ...k, card: true }; });
    return `<section class="panel-t" ${hue(x)} id="panel-${esc(x.id)}" ${tone(v)}><header><h2><button type="button" class="room" id="room-${esc(x.id)}" data-do="room" data-id="${esc(x.id)}" title="${t.openTopic}">${badge(x.icon, v)}<span>${esc(x.name)}</span>${icon('next')}</button></h2><strong dir="ltr">${v}%</strong>${isNow ? iconButton('plus', `${t.addToday}: ${x.name}`, `id="add-${esc(x.id)}" data-do="new-task" data-topic="${esc(x.id)}" data-now="1"`, 'round') : ''}</header>${book.freeOn(x.id, day) ? `<p class="muted">${v ? t.freeDone(BONUS) : t.freeDay(BONUS)}</p>` : x.later && !s.tasks ? `<p class="muted">${t.notYet}</p>` : !s.tasks ? `<p class="warn">${isNow ? t.noTaskToday : t.noTaskThen}</p>` : !s.counted ? `<p class="warn">${t.allX}</p>` : ''}<ul class="tiles ${x.id === 'vits' ? 'caps' : x.id === 'pray' ? 'squares' : x.id === 'sleep' ? 'squares two' : cards ? 'squares cards' : ''}">${list.map((k) => tile(book, life, k, day)).join('')}</ul></section>`;
  }).join('');
  return `${head}${isNow ? `<div class="push">${garland(book)}${nudge(book, life)}</div>${quiet ? ahead(life) : ''}${setup(life)}` : ''}<div class="panels" data-drop="today">${panels || `<p class="muted">${t.noTopicsThen}</p>`}</div>${isNow ? waiting(book) : ''}`;
}
