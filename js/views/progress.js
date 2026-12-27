import { t, cash, dLong, dMonth, dShort, local, num } from '../i18n.js?v=30a662a0ef';
import { iso, plus, range, toDate, weekday, weekStart, WEEK } from '../dates.js?v=30a662a0ef';
import { band, isFinished, mean, scheduleOn } from '../score.js?v=30a662a0ef';
import { CATEGORIES } from '../core.js?v=30a662a0ef';
import { badge, esc, icon, hue, iconButton, heatKey, ring, tip, tone } from '../ui.js?v=30a662a0ef';
import { arcs, bars, bubbles, curve, flower, gauge, lines, outcome, palette, parts, rose, spark, tell, wave } from './charts.js?v=30a662a0ef';
import { board, bodyScene, library, monthsAhead, payPlan, piggy, rings, shop, totalCards, trail } from '../scenes.js?v=30a662a0ef';
export { tell };
export const TABS = ['all', 'deep', 'body', 'money', 'read', 'medals'];
const card = (cls, title, body, side = '') => `<section class="card ${cls}"><header><h2>${title}</h2>${side}</header>${body}</section>`;
const fact = (b, title, value, note = '') => `<section class="fact" data-band="${b}"><h2>${title}</h2><strong><bdi>${value}</bdi></strong><p>${note}</p></section>`;
const nothing = () => `<p class="muted">${t.nothing}</p>`, hint = (x) => `<span class="muted">${x}</span>`;
function buckets(book, length, from) {
  if (length < 365) return range(from, book.now).map((d, i) => ({ ds: [d], label: dLong(d), tick: length === 7 ? t.wdShort[weekday(d)] : i % 5 === 4 ? toDate(d).getDate() : '' }));
  return Array.from({ length: 12 }, (_, i) => { const m = toDate(book.now); m.setDate(1); m.setMonth(m.getMonth() - 11 + i); const a = iso(m), z = iso(new Date(m.getFullYear(), m.getMonth() + 1, 0)); return { ds: range(a, z > book.now ? book.now : z), label: dMonth(a), tick: m.getMonth() + 1 }; });
}
function yearMap(book, picked) {
  let start = plus(book.now, -364); start = weekStart(start); let html = '', month = -1, week = 0;
  for (const d of range(start, plus(weekStart(book.now), 6))) {
    if (weekday(d) === WEEK[0]) { const m = toDate(plus(d, 6)).getMonth(); html += `<span>${m !== month && week < 51 ? t.mo[m] : ''}</span>`; month = m; week++; }
    if (d > book.now) { html += '<i class="off"></i>'; continue; }
    const p = book.day(d); html += `<i data-d="${d}" ${tip(tell(dLong(d), p))} ${tone(p)} class="heat${p == null ? ' none' : ''}${d === picked ? ' on' : ''}"></i>`;
  }
  return html;
}
const planCard = (kind, i, title) => `<section class="card w12 ask">${icon(i)}<h2>${title}</h2><p class="muted">${t.noPlan}</p><button type="button" class="main" data-do="plan" data-kind="${kind}">${t.startPlan}</button></section>`;
const recent = (now, n = 14) => range(plus(now, 1 - n), now);

const CAT_ICON = { clothes: 'star', food: 'food', transport: 'travel', shopping: 'star', fun: 'music', home: 'home', health: 'heart', gifts: 'leaf', other: 'money' };
/* a recurring task as a small card: ring, dots and text all speak about the same last 14 days, in the colours of the year map */
const dayBand = (p) => Math.min(4, Math.max(1, band(p))), hueT = (task, topic) => (task.id === 'water' ? 'data-t="w"' : hue(topic));
function taskCard(book, x) {
  const days = recent(book.now).map((d) => { const a = book.at(x.t, d), open = d === book.now && a && !a.x && a.done < 1; return { d, a, on: a && !a.out && !open, open, p: a ? Math.round(a.done * 100) : 0 }; }), on = days.filter((q) => q.on), p = mean(on.map((q) => q.p)), topic = book.topics.find((q) => q.id === x.t.topic);
  const u = local(x.t.unit || scheduleOn(x.t, book.now)?.unit), money = x.t.limit === 'spend', sum = days.reduce((n, q) => n + Math.max(0, q.a?.value || 0), 0);
  return `<li ${p == null ? '' : `data-heat="${dayBand(p)}"`}>${ring(p, p == null ? '–' : `${p}%`)}<div><b>${esc(x.t.title)}</b><small>${[on.length ? t.full14(on.filter((q) => q.p >= 100).length, on.length) : t.pendingToday, u || money ? (money ? cash(sum) : `${num(sum)} ${esc(u)}`) : ''].filter(Boolean).join(t.comma)}</small><span class="dots">${days.map((q) => `<i ${tip(`${dShort(q.d)}: ${q.open ? t.pendingToday : !q.a || q.a.out ? t.offDay : `${q.p}%`}`)} class="heat ${q.on ? '' : 'none'}" data-band="${q.on ? dayBand(q.p) : 0}"></i>`).join('')}</span></div>${badge(topic?.icon, 100, 'ghost')}</li>`;
}
/* topics as flowers, tallest first: the stem is how well the topic was kept */
const strengths = (list) => `<ol class="strong">${[...list].sort((a, b) => b.avg - a.avg).map((x) => { const v = x.avg ?? 0, r = 15 + v * 0.13; return `<li ${hue(x.p)}><div class="stalk" style="--v:${v}"><svg viewBox="-34 -34 68 68" aria-hidden="true">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cy="${(-r * 0.86).toFixed(1)}" rx="${(r * 0.4).toFixed(1)}" ry="${(r * 0.6).toFixed(1)}" transform="rotate(${a})"/>`).join('')}<circle r="13"/></svg>${badge(x.p.icon, 100)}<i></i></div><strong dir="ltr">${v}%</strong><span>${esc(x.p.name)}</span></li>`; }).join('')}</ol>`;
/* a long project: where it stands, this week's work, the phases with their dates, and the dated errands around it */
function projectPage(book, life, p) {
  const road = life.roadmap(), day = book.now < p.from ? p.from : book.now, w = life.workOn(day), total = road.at(-1).stop, have = life.worked(plus(book.now, 1)), pct = Math.min(100, Math.floor((have / total) * 100)), end = road.at(-1).to, here = life.place(have), now = here ? road[here.i] : null, late = end && end > p.end;
  const phases = p.phases.map((name, k) => { const l = road.filter((x) => x.phase === k), min = l.reduce((a, x) => a + x.min, 0); return { name, k, pct: Math.floor(l.reduce((a, x) => a + (x.pct * x.min) / 100, 0) / min * 100), from: l.find((x) => x.from)?.from, to: l.at(-1).to }; });
  const errands = book.of(p.topic).filter((x) => x.type === 'once' && x.due && !isFinished(x)).sort((a, b) => (a.due < b.due ? -1 : 1));
  return `${card('w3 center', t.projAll, gauge(pct, `${pct}%`, t.projHours(num(Math.floor(have / 60)), num(Math.round(total / 60)))))}
    ${now ? card('w5', t.projNow(now.i + 1, road.length), `<p class="proj-ph">${esc(p.phases[now.phase])}</p><ul class="proj-i">${now.items.map((x, i) => { const m = life.mins(now), start = now.start + m.slice(0, i).reduce((a, b) => a + b, 0), got = Math.max(0, Math.min(m[i], have - start)), v = Math.floor((got / m[i]) * 100), h = (n) => num(Math.round(n / 6) / 10, 1); return `<li class="${v >= 100 ? 'ok' : i === here.item ? 'on' : ''}"><i class="fill" style="height:${v}%"></i><button type="button" id="pi-${i}" data-do="proj-item" data-i="${now.i}" data-item="${i}" data-got="${got}" ${v >= 100 ? 'disabled' : ''}><b dir="auto">${esc(x)}</b><small>${t.ofHours(h(got), h(m[i]))} <bdi dir="ltr">${v}%</bdi></small></button>${v >= 100 ? icon('check') : ''}</li>`; }).join('')}</ul><p class="proj-ok">${t.okWhen(esc(now.ok))}</p>`, `<button type="button" class="line small" id="week-done" data-do="week-done">${t.weekDone}</button>`) : card('w5', t.projDone, '')}
    ${card('w4', t.projEnd, `<p class="proj-end"><strong>${end ? dLong(end) : '–'}</strong><span>${late ? t.projLate(dShort(p.end)) : t.projOn}</span></p><p class="muted">${w ? `${t.projDaily(w.target, book.now < p.from)} ${w.target < w.usual && w.gap < 0 ? t.projLess(w.usual - w.target, -w.gap) : w.target > w.usual && w.gap > 0 ? t.projMore1(w.target - w.usual) : t.projRule}` : ''} ${t.projSlow}</p>`)}
    ${card('w12', t.projPhases, `<ol class="phases">${phases.map((x) => `<li class="${now && x.k === now.phase ? 'on' : ''}"><i class="fill" style="height:${x.pct}%"></i><b>${esc(x.name)}</b><small>${x.pct >= 100 ? t.projDone : `${dShort(x.from)} – ${dShort(x.to)}`}</small><strong dir="ltr">${x.pct}%</strong></li>`).join('')}</ol>`, hint(t.projMoves))}
    ${card('w7', t.projNext, `<ol class="weeks-n">${road.filter((x) => x.pct < 100).slice(1, 7).map((x) => `<li><small>${dShort(x.from)} – ${dShort(x.to)}</small><b dir="auto">${x.items.map((q, k) => `${esc(q)} (${num(Math.round(life.mins(x)[k] / 6) / 10, 1)} ${t.hourShort})`).join(t.comma)}</b><span>${esc(x.ok)}</span></li>`).join('')}</ol>`)}
    ${card('w5', t.projDates, errands.length ? `<ul class="errands">${errands.slice(0, 8).map((x) => `<li><button type="button" id="er-${esc(x.id)}" data-do="edit-task" data-id="${esc(x.id)}"><small>${dShort(x.due)}</small><b dir="auto">${esc(x.title)}</b></button></li>`).join('')}</ul>${errands.length > 8 ? `<p class="muted">${t.projMore(errands.length - 8)}</p>` : ''}` : nothing(), hint(t.projDatesHint))}`;
}
const pages = {
  all({ book, r, list, before, diff, name, picked }) {
    const rec = book.records(), run = book.greenStreak(), best = book.day(r.best), wk = WEEK.map((i) => ({ p: r.weekdays[i], label: t.wd[i] })), most = [...r.tasks].filter((x) => x.done).sort((a, b) => b.done / b.on - a.done / a.on || b.done - a.done).slice(0, 5);
    const mini = (b, ic, v, l, n) => `<li data-band="${b}">${badge(ic, 100)}<div><b><bdi>${v}</bdi></b><span>${l}</span><small>${n}</small></div></li>`;
    return `${card('w3 center', t.dAvg, gauge(r.avg, r.avg == null ? '–' : `${r.avg}%`, diff == null ? '' : `${diff > 0 ? t.up(diff) : diff < 0 ? t.down(-diff) : t.same} ${t.dVs(name)}`))}
    ${card('w6', t.curve, curve('col', list, before), before.length ? hint(t.curveHint) : '')}
    <ul class="minis-v w3">${mini(band(best), 'star', best == null ? '–' : `${best}%`, t.kBest, best == null ? '' : dShort(r.best))}${mini(run ? 4 : 0, 'leaf', run, t.kStreak, t.record(Math.max(run, rec.longest)))}${mini(4, 'heart', num(r.done), t.dDone, t.dPerDay(Math.round((r.done / Math.max(1, list.reduce((n, b) => n + b.ds.filter((d) => book.day(d) != null).length, 0))) * 10) / 10))}</ul>
    ${card('w4', t.flower, r.topics.length ? flower(r.topics, r.avg) : nothing())}${card('w4', t.weekdays, rose(wk))}${card('w4', t.most, most.length ? arcs(most.map((x) => ({ name: x.t.title, hue: hueT(x.t, book.topics.find((q) => q.id === x.t.topic)), p: Math.round((x.done / x.on) * 100), right: `${x.done}/${x.on}` }))) : nothing())}
    ${card('w12', t.yearTitle, `<div class="scroll" id="year-scroll" tabindex="0" role="group" aria-label="${t.yearTitle}"><div class="year" id="year">${yearMap(book, picked)}</div></div>${heatKey()}`, `<p class="tell" id="year-tell"><span>${tell(dLong(picked), book.day(picked))}</span><button type="button" class="text" id="open-day" data-do="open-day">${t.openDay}</button></p>`)}`;
  },
  deep({ book, r, list }) {
    const days = range(r.from, book.now).map((d) => book.day(d)).filter((p) => p != null), miss = [...r.tasks].filter((x) => x.missed).sort((a, b) => b.missed - a.missed).slice(0, 7), rep = r.tasks.filter((x) => x.t.type === 'rep'), move = (a, b) => (b == null ? '' : a === b ? t.same : a > b ? t.up(a - b) : t.down(b - a));
    return `<div class="topics w12">${r.topics.map((x) => `<article ${hue(x.p)} ${tone(x.avg)}><header>${badge(x.p.icon, x.avg)}<div><h3>${esc(x.p.name)}</h3><p>${move(x.avg, x.was)}</p></div><strong dir="ltr">${x.avg ?? 0}%</strong></header>${spark(list.map((b) => mean(b.ds.map((d) => book.topicPct(x.p, d)))), x.was)}</article>`).join('')}</div>
    ${card('w7', t.strong, r.topics.length ? strengths(r.topics) : nothing(), hint(t.strongHint))}${card('w5', t.miss, miss.length ? bubbles(miss.map((x) => ({ name: x.t.title, hue: hueT(x.t, book.topics.find((q) => q.id === x.t.topic)), v: x.missed, right: x.t.type === 'rep' ? t.of(x.missed, x.on) : t.postponed(x.missed), b: band(100 - (x.missed / x.on) * 100) || 1 }))) : nothing(), hint(t.bubbles))}
    ${card('w5', t.outcome, outcome(list))}${card('w3', t.palette, days.length ? palette([0, 1, 2, 3, 4].map((b) => days.filter((p) => p != null && Math.min(4, Math.max(1, band(p))) === b).length)) : nothing())}${card('w4', t.gains, `<div class="gauges">${r.gains.map((g) => `<div ${hue(g.p)}>${gauge(g.avg, `+${g.gain}`)}<b>${esc(g.p.name)}</b></div>`).join('') || nothing()}</div>`)}
    ${card('w12', t.numbers, rep.length ? `<ul class="task-cards">${rep.map((x) => taskCard(book, x)).join('')}</ul>${heatKey()}` : nothing(), hint(t.cardsHint))}`;
  },
  body({ book, life }) {
    const o = life.outlook(); if (!o) return planCard('health', 'heart', t.healthPlan);
    const all = [{ id: '', kg: o.start }, ...life.weights()].slice(-12), v = life.verdict(book.now), w = life.wins(book), text = { protein: () => t.v.protein(num(v.target - v.protein)), over: () => t.v.over(num(v.kcal - v.limit)) }[v.key]?.() ?? t.v[v.key], win = (ic, n, l, on) => (on ? `<li>${icon(ic)}<div><b><bdi>${n}</bdi></b><small>${l}</small></div></li>` : '');
    const small = (l, n, s) => `<div><dt>${l}</dt><dd><bdi>${n}</bdi></dd><small>${s}</small></div>`;
    return `${card('w5', t.hRings, `${rings(life.vital(book, book.now), life)}<p class="verdict" data-band="${v.band}">${text}</p>`, `<button type="button" class="line small" id="open-meals" data-do="log" data-id="calories">${t.meals}</button>`)}
    ${card('w7 way-c', t.hWay, `${trail(o)}${bodyScene(life, book)}`, `<button type="button" class="line small" id="my-body" data-do="plan" data-kind="health">${t.bEdit}</button>`)}
    ${card('w8', t.hBoard, board(book, life, recent(book.now, 7)), hint(t.hBoardHint))}
    ${card('w4', t.hWins, `<ul class="wins">${[win('trophy', `${num(w.lost, 1)} ${t.kg}`, t.wLost, w.lost > 0), win('fire', t.daysN(w.run), t.wRun, w.run > 1), win('shoe', `${num(w.minutes)} ${t.minW}`, t.wMove, w.minutes > 0), win('drop', t.daysN(w.water), t.wWater, w.water > 0), win('egg', t.daysN(w.protein), t.wProtein, w.protein > 0)].filter(Boolean).slice(0, 4).join('') || `<li>${t.wNone}</li>`}</ul>`)}
    ${card('w8', t.hCurve, all.length > 1 ? wave('kg', all.map((x) => ({ v: x.kg, label: x.id ? dShort(x.id) : t.hWeight })), o.goal, ` ${t.kg}`) : nothing(), `<button type="button" class="line small" id="weigh" data-do="weigh">${t.weigh}</button>`)}
    ${card('w4', t.hNumbers, `<dl class="small-n">${small(t.hEat, o.eaten == null ? '–' : num(o.eaten), t.hLimit(num(o.limit)))}${small(t.hBurn, num(o.burn), t.hBurnNote)}${small(t.hMonth, `${t.loss(o.month)} ${t.kg}`, o.eta ? t.weightEta(dShort(o.eta)) : t.weightKeep)}</dl>${o.low ? `<p class="note">${t.tooLow(num(o.floor))}</p>` : ''}`)}${card('w12', t.monthsTitle, monthsAhead(life), `<button type="button" class="line small" id="add-sizes" data-do="sizes">${t.sizes}</button>`)}<p class="muted w12">${t.estimate}</p>`;
  },
  money({ book, life }) {
    const m = life.money(), debt = life.debt(), split = m?.daily && !m.started ? life.money(m.starts) : m, bills = life.bills(); if (!m) return planCard('money', 'coin', t.moneyPlan);
    const days = range(m.open, m.end), past = days.filter((d) => d <= book.now), saveGoal = life.goals().find((g) => g.kind === 'save')?.target; let run = 0;
    const path = days.map((d) => { if (d > book.now) return { v: null, label: dShort(d) }; run += life.value('spend', d); return { v: +run.toFixed(1), label: dShort(d) }; }), plan = days.map((_, i) => +(((i + 1) / days.length) * m.budget).toFixed(1)), today = life.value('spend', book.now), avg = run / past.length, spend = book.tasks.find((x) => x.id === 'spend'), saved = life.held(life.window('year').from);
    const billRow = (b) => { const a = book.at(b, book.now), paidNow = Object.keys(b.paid || {}).sort().at(-1), due = a?.bill; return `<li class="${a && !a.done ? (a.late ? 'late' : 'soon') : 'paid'}"><button type="button" class="bill-m" data-do="bill" data-id="${esc(b.id)}"><b>${esc(local(b.title))}</b><small>${a && !a.done ? (a.late ? t.billLate(dShort(due)) : t.billDue(dShort(due))) : paidNow ? `${t.billPaid}${t.comma}${dShort(b.paid[paidNow].day)}` : t.monthly(b.dom)}</small></button><strong><bdi>${cash(b.amount)}</bdi></strong>${a ? `<button type="button" class="line small" data-do="pay-bill" data-id="${esc(b.id)}">${a.done ? t.undo : t.payIt}</button>` : ''}</li>`; };
    const cat = (r) => (r.bill ? { name: local(r.bill.title), icon: 'home' } : { name: local(CATEGORIES[r.cat] || life.s.cats?.[r.cat]?.name || CATEGORIES.other), icon: CAT_ICON[r.cat] || 'star' }), totals = life.totals(), month = life.saved(m.start);
    return `${debt ? card('w4 pig-c', t.debtTitle, piggy(life.paid(debt), debt.price, 0, `data-do="pay" data-id="${esc(debt.id)}"`, t.debtTap)) : card('w4 pig-c', t.pigTitle, piggy(m.daily ? life.purse(book).have : saved, m.daily ? life.money(m.start).save : saveGoal, m.daily ? 0 : month, undefined, m.daily ? t.pigFlat(dShort(m.end)) : undefined))}${card('w8 shop-c', t.shop, shop(life, book), `<button type="button" class="line small" id="add-wish" data-do="edit-wish">${t.addWish}</button>`)}${m.daily ? card('w12', t.payPlan, `${payPlan(life)}<p class="muted">${m.started ? '' : t.planFrom(dShort(m.starts))} ${t.payPlanNote}</p>`) : ''}${card('w12', t.totTitle, totals.length ? totalCards(totals, cat) : `<p class="muted">${t.nothingSpent}</p>`, `<button type="button" class="line small" id="add-spend" data-do="log" data-id="spend">${t.addSpend}</button>`)}${fact(today > m.limit ? 'w' : 4, t.mLimit, cash(m.limit), t.mSpentToday(cash(today)))}${fact(m.left < 0 ? 'w' : m.left < m.budget * 0.15 ? 2 : 4, t.mLeft, cash(m.left), t.mDays(m.days))}${fact(avg <= m.even ? 4 : 2, t.mAvg, cash(avg), t.mPlan(cash(m.even)))}${fact(4, t.bills, cash(bills.reduce((a, b) => a + b.amount, 0)), t.billsMonth)}
    ${card('w5', t.mPath, lines('mp', path, plan, ` ${t.currency}`), hint(t.mPathHint))}
    ${card('w7', m.opening ? t.mHand(cash(m.salary)) : t.mSplit, parts([{ c: 'a', name: t.sFixed, v: split.fixedTotal, right: cash(split.fixedTotal) }, { c: 'b', name: t.sSave, v: split.save, right: cash(split.save) }, { c: 'c', name: t.sSpend, v: split.free, right: cash(split.free) }], num(m.salary), t.currency), iconButton('edit', t.editPlan, 'data-do="plan" data-kind="money"'))}
    ${card('w5', t.bills, bills.length ? `<ul class="bills">${bills.map(billRow).join('')}</ul><p class="muted">${t.billsMonth}: <b>${cash(bills.reduce((a, b) => a + b.amount, 0))}</b></p>` : `<p class="muted">${t.noBills}</p>`, `<button type="button" class="line small" id="add-bill" data-do="bill">${t.newBill}</button>`)}
    ${card('w7', t.mCal, `<div class="days-grid">${days.map((d) => { const a = d <= book.now && spend ? book.at(spend, d) : null, p = a ? Math.round(a.done * 100) : null; return `<i data-band="${a?.logged ? (a.over ? 'w' : band(Math.max(1, p))) : 0}" ${tip(`${dShort(d)}: ${a?.logged ? cash(a.value) : t.noRecord}`)}>${toDate(d).getDate()}</i>`; }).join('')}</div><ul class="heat-key"><li><i class="k-full"></i><span>${t.calIn}</span></li><li><i class="k-over"></i><span>${t.calOver}</span></li><li><i class="k-zero"></i><span>${t.noRecord}</span></li></ul>`)}`;
  },
  read({ book, life }) {
    const ds = recent(book.now), y = life.window('year').from, total = range(y, book.now).reduce((a, d) => a + life.value('pages', d), 0), target = scheduleOn(book.tasks.find((x) => x.id === 'pages') || {}, book.now)?.target;
    const year = life.yearBooks();
    return `${library(life, life.value('pages', book.now), target)}
    ${card('w4 center', t.yearGoal, year.list.length ? `${gauge(year.pct, `${year.pct}%`, t.of(year.done, year.list.length) + ` ${t.booksW}`)}<p class="muted">${year.left ? [t.bookLeft(num(year.left)), year.need <= life.pace() * 3 && t.needDaily(year.need), year.eta && t.yearEta(dShort(year.eta))].filter(Boolean).join(t.comma) : t.st.reached}</p>` : nothing())}
    ${card('w8', t.rPages, bars('pg', ds.map((d) => { const v = life.value('pages', d); return { v, label: dShort(d), b: band(target ? Math.min(100, (v / target) * 100) : v ? 100 : 0) }; }), target), hint(`${t.rTotal} <b>${num(total)}</b>${t.comma}${t.rPace} <b>${num(life.pace(), 1)}</b>`))}`;
  },
  /* a topic without a scene of its own: its month, its days and its tasks */
  room({ book, life, room }) {
    const proj = life.project(); if (proj && room === proj.topic) return projectPage(book, life, proj);
    const p = book.topics.find((x) => x.id === room) || book.topics[0], r = book.report(30), ds = recent(book.now, 30), rows = r.tasks.filter((x) => x.t.topic === p.id && x.t.type === 'rep'), v = life.habit(book, book.of(p.id).filter((x) => x.type !== 'bill'));
    return `${card('w3 center', t.thisMonth, `${gauge(v, `${v ?? 0}%`)}`)}${card('w9', t.curve, bars('tp', ds.map((d) => { const n = Math.round(book.topicPct(p, d) ?? 0); return { v: n, label: dShort(d), b: band(n) }; }), 0, '%'))}
    ${card('w12', t.numbers, rows.length ? `<ul class="task-cards">${rows.map((x) => taskCard(book, x)).join('')}</ul>${heatKey()}` : nothing(), hint(t.cardsHint))}`;
  },
  medals({ book, life }) {
    const list = life.medals(book), n = (k) => list.filter((m) => m.tier >= k).length, f = (m) => (m.key === 'save' ? cash : m.key === 'weight' ? (x) => `${num(x)}%` : (x) => num(x)), topic = (g) => book.topics.find((x) => x.id === g), soon = list.filter((m) => m.tier < 3).sort((a, b) => b.pct - a.pct).slice(0, 3);
    const one = (m) => `<li class="t${m.tier}" ${hue(topic(m.group))} ${tip(m.tier === 3 ? t.allTiers : t.nextTier(f(m)(m.have), f(m)(m.next), t.tier[m.tier + 1]))} tabindex="0"><span class="medal" style="--v:${m.tier === 3 ? 100 : m.pct}%"><b>${badge(topic(m.group)?.icon || 'star', 100)}</b></span><b>${t.medal[m.key]}</b><small>${m.tier === 3 ? t.tier[3] : `<bdi>${f(m)(m.have)}</bdi> / <bdi>${f(m)(m.next)}</bdi>`}</small></li>`;
    return `<section class="card w12 medal-top"><ul>${[[3, n(3)], [2, n(2) - n(3)], [1, n(1) - n(2)]].map(([k, c]) => `<li><i class="m${k}"></i><b>${c}</b>${t.tier[k]}</li>`).join('')}</ul>${soon.length ? `<div><h2>${t.soonM}</h2>${soon.map((m) => `<p ${hue(topic(m.group))}><span>${t.medal[m.key]}</span><i><u style="width:${m.pct}%"></u></i><b>${t.tier[m.tier + 1]}</b></p>`).join('')}</div>` : ''}</section>
    ${[...new Set(list.map((m) => m.group))].map((g) => `<section class="card w12 medal-g"><header><h2>${g === 'all' ? t.medalAll : esc(topic(g)?.name || '')}</h2></header><ul class="medals">${list.filter((m) => m.group === g).map(one).join('')}</ul></section>`).join('')}`;
  },
};
export function progressView(book, life, { length, tab, picked, room }) {
  const name = { 7: t.nWeek, 30: t.nMonth, 365: t.nYear }[length], r = book.report(length), diff = r.avg != null && r.was != null ? r.avg - r.was : null;
  const find = !r.days ? t.findFirst(r.avg ?? 0) : diff == null ? t.findAlone(r.avg) : diff > 0 ? t.findUp(r.avg, diff, name) : diff < 0 ? t.findDown(r.avg, -diff, name) : t.findSame(r.avg, name);
  const list = buckets(book, length, r.from).map((b) => { const c = b.ds.map((d) => book.tally(d)).reduce((a, x) => ({ done: a.done + x.done, x: a.x + x.x, open: a.open + x.open }), { done: 0, x: 0, open: 0 }); return { ...b, ...c, p: mean(b.ds.map((d) => book.day(d))) }; });
  const prev = length === 365 ? [] : range(plus(r.from, -length), plus(r.from, -1)).map((d) => book.day(d)), before = prev.some((x) => x != null) ? prev : [], timed = tab === 'all' || tab === 'deep';
  const lead = !timed ? `<h1 class="sr">${tab === 'room' ? esc(book.topics.find((x) => x.id === room)?.name) : t.tabs[tab]}</h1>` : `<header class="lead" ${tone(r.avg)}><h1>${find}</h1>${timed ? `<div class="seg" role="group" aria-label="${t.period}">${[[7, t.week], [30, t.month], [365, t.year]].map(([n, l]) => `<button type="button" id="len-${n}" data-do="length" data-n="${n}" aria-pressed="${n === length}">${l}</button>`).join('')}</div>` : ''}<button type="button" class="line small recap-b" id="recap-now" data-do="recap" data-kind="${{ 7: 'week', 30: 'month', 365: 'year' }[length]}" data-day="${book.now}">${t.rc[{ 7: 'week', 30: 'month', 365: 'year' }[length]]}</button></header>`;
  return `${lead}
  <div class="tabs" role="tablist">${TABS.map((k) => `<button type="button" role="tab" id="tab-${k}" data-do="tab" data-tab="${k}" aria-selected="${k === tab}">${t.tabs[k]}</button>`).join('')}${tab === 'room' ? `<button type="button" role="tab" id="tab-room" aria-selected="true">${esc(book.topics.find((x) => x.id === room)?.name)}</button>` : ''}</div>
  <div class="bento b-${tab}" ${{ body: 'data-t="1"', money: 'data-t="6"', read: 'data-t="3"' }[tab] || (tab === 'room' ? hue(book.topics.find((x) => x.id === room)) : '')}>${pages[tab]({ book, life, r, list, before, diff, name, picked, room })}</div>`;
}
