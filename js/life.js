// Calculations behind the built-in topics: calories and weight, salary and spending, books, goals, medals.
// No DOM here. Health figures are estimates (Mifflin-St Jeor, 7700 kcal per kg), kept inside safe limits.
import { PRAYERS as FIVE, placeOf, prayerTimes } from './prayer.js?v=8a1df5a795';
import { iso, plus, range, toDate, weekday, weekStart } from './dates.js?v=8a1df5a795';
import { mean } from './score.js?v=8a1df5a795';
import { PRAYERS } from './core.js?v=8a1df5a795';

const KCAL_PER_KG = 7700, ACTIVITY = { low: 1.2, mid: 1.375, high: 1.55 };
/** centimetres lost for each kilo, roughly */
export const CM = { waist: 0.9, belly: 1.05, hips: 0.9, chest: 0.7, thigh: 0.53, arm: 0.24, calf: 0.18 };
/** real weeks fall a little short of the arithmetic: the body burns less as it gets lighter, and portions are never exact */
const REAL = 0.85;
/** the average a month needs before any of its savings can be spent on the list */
export const REWARD = 90;
/** what a meal can also say, all of it optional: grams, and milligrams of sodium */
export const NUTRIENTS = ['fat', 'sat', 'carbs', 'sugar', 'fiber', 'sodium'];
/** the cups that keep the day even: from 8 in the morning to 8 at night */
export const cupsBy = (goal, hour) => Math.round(goal * Math.min(1, Math.max(0, hour - 8) / 12));
/** nobody works more hours than this in a day */
export const DAYMAX = 14;
export const LOWEST = { f: 1200, m: 1500 };       // daily calories the plan never goes under
export function healthPlan(p, kg = p?.weight) {
  if (!p?.height || !kg || !p.age) return null;
  const bmr = 10 * kg + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161), need = Math.round(bmr * ACTIVITY[p.activity || 'low']);
  const bmi = kg / (p.height / 100) ** 2, losing = p.age >= 18 && p.goal < kg && bmi >= 18.5, floor = LOWEST[p.sex === 'm' ? 'm' : 'f'];
  const wanted = losing ? need - (p.pace * KCAL_PER_KG) / 7 : need, limit = losing && p.kcal ? Math.min(need, Math.max(floor, p.kcal)) : Math.round(Math.max(wanted, Math.min(need, floor)) / 10) * 10; // a figure chosen by hand still never goes under the floor
  return { need, limit, floor, protein: p.protein || Math.round((kg * 1.2) / 5) * 5, losing, slowed: losing && !p.kcal && wanted < floor, month: Math.max(0, ((need - limit) * 30) / KCAL_PER_KG) };
}
/** a target weight below the healthy range is never accepted */
export const lowestWeight = (height) => Math.ceil(18.5 * (height / 100) ** 2);

export class Life {
  constructor(store, now) { this.s = store; this.now = now; this.memo = new Map(); }
  keep(key, f) { if (!this.memo.has(key)) this.memo.set(key, f()); return this.memo.get(key); }
  /** plans keep their history, so changing a salary or a weight goal doesn't rewrite past days */
  plan(kind, day = this.now) { const v = this.s.plans[kind]?.versions || []; return v.filter((x) => x.from <= day).at(-1) || v[0] || null; }
  /** the day expectations are counted from: today, or the first day when that is still ahead */
  get base() { const s = this.s.plans?.start?.day; return s && s > this.now ? s : this.now; }
  /** that day's prayer times for the saved place; null where no place is known */
  prayers(day) { const p = this.s.prefs || {}, place = placeOf(p); return place ? this.keep(`pr${day}`, () => prayerTimes(day, place, undefined, p.prayerShift)) : null; }
  value(id, day) { return Math.max(0, this.s.days[day]?.[id] || 0); }
  limit(kind, day) { return kind === 'project' ? this.workOn(day)?.target ?? null : kind === 'books' ? this.readOn(day)?.target ?? null : kind === 'shift' ? this.shiftOn(day)?.target ?? null : kind === 'spare' ? Math.max(0, this.spareOn(day)?.kept || 0) : kind === 'kept' ? Math.max(0, this.shiftOn(day)?.kept || 0) : kind === 'calories' ? this.health(day)?.limit ?? null : kind === 'protein' ? this.health(day)?.protein ?? null : this.money(day)?.limit ?? null; }

  /* ---- body ---- */
  weights() { return this.keep('w', () => Object.values(this.s.weights).sort((a, b) => (a.id < b.id ? -1 : 1))); }
  weightOn(day) { return this.weights().filter((w) => w.id <= day).at(-1)?.kg ?? this.plan('health', day)?.weight; }
  health(day = this.now) { return this.keep(`h${day}`, () => healthPlan(this.plan('health', day), this.weightOn(day))); }
  /** walking may be counted in steps: about a hundred of them make a minute */
  minutes(id, n) { const target = this.s.tasks[id]?.sched?.at(-1)?.target; return id === 'walk' && target >= 1000 ? Math.round(n / 100) : n; }
  moved(day) { return this.value('train', day) + this.value('cardio', day) + this.minutes('walk', this.value('walk', day)); }
  /** extra calories from the day's workout (about 6 MET) and walk (about 3.5 MET), resting part removed */
  burned(day) { return Math.round((((this.weightOn(day) || 0) * (5 * (this.value('train', day) + this.value('cardio', day)) + 2.5 * this.minutes('walk', this.value('walk', day)))) / 60)); }
  /** the same for the planned workouts and steps, at 80% kept: used until there are days to look at */
  burnPlan() { const kg = this.weightOn(this.now) || 0, s = (id) => this.s.tasks[id]?.sched?.at(-1), a = s('train'), c = s('cardio'), b = s('walk'), share = (x) => (x?.kind === 'day' ? 1 : x?.kind === 'week' ? x.days.length / 7 : 0); return Math.round(((kg * (5 * ((a?.target || 0) * share(a) + (c?.target || 0) * share(c)) + 2.5 * this.minutes('walk', b?.target || 0) * share(b))) / 60) * 0.8); }
  outlook() {
    const h = this.health(); if (!h) return null;
    const days = range(plus(this.now, -14), plus(this.now, -1)), ate = days.map((d) => this.value('calories', d)).filter(Boolean), known = days.filter((d) => Object.keys(this.s.days[d] || {}).some((k) => !k.startsWith('off:'))), burn = known.length >= 5 ? mean(known.map((d) => this.burned(d))) || 0 : this.burnPlan(), eaten = ate.length >= 3 ? mean(ate) : null;
    const per = (n) => +(((h.need - n + burn) * 30 * REAL) / KCAL_PER_KG).toFixed(1), kg = this.weightOn(this.now), goal = this.plan('health').goal;
    const month = per(Math.max(eaten ?? h.limit, h.floor)), left = +(kg - goal).toFixed(1);
    return { ...h, burn, eaten, month, kg, goal, left, start: this.plan('health').weight, low: eaten != null && eaten < h.floor, eta: month > 0.1 && left > 0 && h.losing ? plus(this.base, Math.round((left / month) * 30)) : null };
  }

  /* ---- meals: saved once, picked by one press, most used first ---- */
  meals() { const n = {}; for (const e of Object.values(this.s.foods)) n[e.meal] = (n[e.meal] || 0) + 1; return Object.values(this.s.meals).map((m) => ({ ...m, uses: n[m.id] || 0 })).sort((a, b) => b.uses - a.uses || b.order - a.order); }
  /** the optional values of a day's food; what was logged before a meal had them reads them from the meal itself */
  nutrients(day) { const out = {}; for (const e of this.eaten(day)) for (const k of NUTRIENTS) { const v = e[k] ?? this.s.meals[e.meal]?.[k]; if (v != null) out[k] = Math.round(((out[k] || 0) + v) * 10) / 10; } return out; }
  eaten(day) { return Object.values(this.s.foods).filter((e) => e.day === day).sort((a, b) => a.order - b.order); }
  /** is the day's food good? ok | protein | near | over | little | none, and the colour that says it */
  verdict(day) {
    const h = this.health(day), kcal = this.value('calories', day), protein = this.value('protein', day), r = { kcal, protein, limit: h?.limit ?? null, target: h?.protein ?? null };
    if (!h || !kcal) return { ...r, key: 'none', band: 0 };
    if (kcal > h.limit * 1.1) return { ...r, key: 'over', band: 'w' }; if (kcal > h.limit) return { ...r, key: 'near', band: 2 };
    if (day < this.now && kcal < h.floor * 0.75) return { ...r, key: 'little', band: 'w' };
    return protein >= h.protein * 0.9 ? { ...r, key: 'ok', band: 5 } : { ...r, key: 'protein', band: 3 };
  }
  /** the saved meal that adds the most protein without passing the limit */
  fits(day) { const v = this.verdict(day); if (!v.limit || v.protein >= v.target) return null; return this.meals().filter((m) => m.protein >= 10 && m.kcal <= v.limit - v.kcal).sort((a, b) => b.protein - a.protein)[0] || null; }
  bills() { return Object.values(this.s.tasks).filter((t) => t.type === 'bill' && !t.saving).sort((a, b) => a.dom - b.dom); }

  /* ---- salary and spending ---- */
  cycle(day) {
    const plan = this.plan('money', day);
    if (plan?.shift) { // a payday on a weekend comes on the working day before it
      const d0 = toDate(day), on = (m) => { let x = iso(new Date(d0.getFullYear(), m, plan.payday, 12)); while ([5, 6].includes(weekday(x))) x = plus(x, -1); return x; }, m0 = d0.getMonth(), k = on(m0) <= day ? m0 : m0 - 1;
      return { start: on(k), end: plus(on(k + 1), -1) };
    }
    const pay = plan?.payday || 1, d = toDate(day), a = new Date(d.getFullYear(), d.getMonth() - (d.getDate() < pay ? 1 : 0), pay, 12), b = new Date(a.getFullYear(), a.getMonth() + 1, pay, 12);
    return { start: iso(a), end: plus(iso(b), -1) };
  }
  money(day = this.now) {
    return this.keep(`m${day}`, () => {
      const p = this.plan('money', day); if (!p?.salary) return null; if (p.daily) return this.flat(p, day);
      const { start, end } = this.cycle(day), first = this.s.plans.money.versions[0].from, open = first > start && first <= end ? first : start;
      const fixed = Object.values(p.fixed || {}).reduce((a, b) => a + (+b || 0), 0), length = range(start, end).length, active = range(open, end).length, free = Math.max(0, p.salary - fixed - p.save), budget = (free * active) / length;
      const before = range(open, plus(day, -1)).reduce((a, d) => a + this.value('spend', d) + this.value('extra', d), 0), days = range(day, end).length, spent = before + this.value('spend', day) + this.value('extra', day);
      return { ...p, fixedTotal: fixed, free, budget, start, open, end, spent, before, left: budget - spent, days, limit: Math.max(0, Math.round(((budget - before) / days) * 2) / 2), even: budget / active };
    });
  }
  /** a fixed amount for each working day; whatever the salary leaves after the bills goes to the list */
  flat(p, day) {
    const { start, end } = this.cycle(day), first = this.s.plans.money.versions[0].from, open = first > start && first <= end ? first : start, all = range(start, end), cost = (d) => (p.days.includes(weekday(d)) ? p.daily : 0) + (p.weekly && weekday(d) === p.weekly.day ? p.weekly.amount : 0), sum = (list, f) => list.reduce((a, d) => a + f(d), 0), out = (d) => this.value('spend', d);
    const fixedTotal = this.bills().reduce((a, b) => a + b.amount, 0), budget = sum(all, cost), mine = range(open, end), before = sum(range(open, plus(day, -1)), out), spent = before + out(day), shown = sum(mine, cost);
    /* the days before the first full salary run on what is in hand: same daily money, and the bills that fall in it */
    const first01 = p.have != null && start < p.starts && end >= first, started = start >= p.starts || first01;
    if (first01) { const due = this.bills().filter((b) => b.from <= end).reduce((a, b) => a + b.amount, 0), save = p.have - shown - due, real = p.have - due - sum(mine, (d) => (this.s.days[d]?.spend == null ? cost(d) : out(d))); return { ...p, salary: p.have, opening: true, fixedTotal: due, free: shown, budget: shown, start: open, open, end, spent, before, left: shown - spent, days: range(day, end).length, limit: cost(day), even: shown / Math.max(1, mine.filter((d) => cost(d)).length), started, save, real }; }
    // a working day nothing was written for counts as fully spent, so the leftover is never too hopeful
    const real = p.salary - fixedTotal - sum(all, (d) => (this.s.days[d]?.spend == null ? cost(d) : out(d)));
    return { ...p, fixedTotal, free: budget, budget: shown, start, open, end, spent, before, left: shown - spent, days: range(day, end).length, limit: cost(day), even: shown / Math.max(1, mine.filter((d) => cost(d)).length), started, save: started ? p.salary - fixedTotal - budget : 0, real: started ? real : 0 };
  }
  /** the same daily money every day: what was left of it, or spent over it, adds up in a running balance until the next salary */
  spareOn(day) {
    const p = this.plan('money', day), m = p?.daily && this.money(day); if (!m) return null; const begin = this.begins(p), from = m.start < begin ? begin : m.start, raw = (d) => this.s.days[d]?.spend, round = (n) => Math.round(n * 1000) / 1000;
    const kept = this.keep(`sp${day}`, () => round(day <= from ? 0 : range(from, plus(day, -1)).reduce((a, d) => (raw(d) >= 0 ? a + this.money(d).limit - raw(d) : a), 0))), v = raw(day), after = round(kept + m.limit - (v || 0)); // a day nothing was written for is left out
    return { kept, balance: v >= 0 && (day < this.now || v > m.limit) ? after : kept };
  }
  begins(p) { return p.have != null ? this.s.plans.money.versions[0].from : p.starts; }
  /** the salary months that are over since the plan began, with what each one really left */
  closed() { return this.keep('closed', () => { const p = this.plan('money'), out = []; if (!p?.daily) return out; for (let d = this.begins(p); ;) { const m = this.money(d); if (m.end >= this.now) return out; out.push(m); d = plus(m.end, 1); } }); }
  /** changes one day's spending to `total`: more is a new amount, less comes off the newest ones. Gives the entries to write, `gone` for the emptied ones */
  respend(day, total, id) {
    const list = Object.values(this.s.expenses).filter((e) => e.day === day).sort((a, b) => (a.order || 0) - (b.order || 0)), round = (n) => Math.round(n * 1000) / 1000, quick = list.find((e) => e.id === id), put = [], gone = []; let by = round(total - Math.max(0, this.value('spend', day)));
    if (by > 0) put.push({ ...(quick || { id, day, cat: 'other', amount: 0, order: Date.now() }), amount: round((quick?.amount || 0) + by) });
    else for (const e of [...(quick ? [quick] : []), ...list.filter((x) => x !== quick).reverse()]) { if (by >= 0) break; const cut = Math.min(e.amount, -by); by = round(by + cut); if (round(e.amount - cut) > 0) put.push({ ...e, amount: round(e.amount - cut) }); else gone.push(e.id); }
    return { put, gone };
  }
  byCategory(from, to) { const out = {}; for (const e of Object.values(this.s.expenses)) if (e.day >= from && e.day <= to) out[e.cat] = (out[e.cat] || 0) + e.amount; return Object.entries(out).sort((a, b) => b[1] - a[1]); }
  saved(from = '0', to = this.now) { return this.closed().reduce((a, m) => (m.end >= from && m.end <= to ? a + Math.max(0, m.real) : a), 0) + Object.keys(this.s.days).reduce((a, d) => (d >= from && d <= to ? a + this.value('extra', d) : a), 0) + Object.values(this.s.tasks).filter((t) => t.saving).reduce((a, t) => a + Object.values(t.paid || {}).reduce((b, p) => (p.day >= from && p.day <= to ? b + p.amount : b), 0), 0); }

  /* ---- the shopping list goes by results, never by dates: a month of 90% opens 90% of what that month saved, 95% opens 95% ---- */
  wishes() { return Object.values(this.s.wishes || {}).sort((a, b) => a.order - b.order); }
  /** what is still in the piggy bank: saved, minus the rewards bought with it */
  held(from = '0', to = this.now) { return Math.max(0, this.saved(from, to) - this.wishes().reduce((a, w) => a + this.pays(w).reduce((b, x) => (x.day >= from && x.day <= to ? b + x.amount : b), 0), 0)); }
  /* a listed thing is bought at once, or paid bit by bit: `step` for equal sessions, `steps` for a fixed monthly schedule, `rest` for whatever is left */
  pays(w) { return [...(w.bought ? [w.bought] : []), ...(w.pays || [])]; }
  paid(w) { return this.pays(w).reduce((a, x) => a + x.amount, 0); }
  over(w) { return !w.rest && (!!w.bought || this.paid(w) >= w.price); }
  next(w) { const left = w.price - this.paid(w); return w.steps ? w.steps[(w.pays || []).length] || left : w.step ? Math.min(w.step, left) : left; }
  debt() { const d = this.wishes().find((w) => w.debt); return d && !this.over(d) ? d : null; }
  waits(w) { const a = w.after && this.s.wishes[w.after]; return a && !this.over(a) ? a : null; }
  paidThisMonth(w) { const c = this.cycle(this.now); return (w.pays || []).some((x) => x.day >= c.start); }
  /** `must`: a payment for every month once the debt is behind; it comes off the savings first, whatever the score was */
  mustDue(w) { const debt = this.wishes().find((x) => x.debt); return !!w.must && !this.over(w) && !this.debt() && !this.paidThisMonth(w) && !(debt && (this.pays(debt).at(-1)?.day || '') >= this.cycle(this.now).start); }
  canPay(book, w) { return w.must ? this.mustDue(w) : !this.over(w) && !this.debt() && !this.waits(w) && !(w.steps && this.paidThisMonth(w)) && (w.rest ? this.purse(book).have > 0 : this.next(w) <= this.purse(book).have); }
  /** the debt month by month, until it is paid; nothing on the list has a date */
  forecast() {
    return this.keep('forecast', () => {
      const p = this.plan('money'), debt = this.debt(), rows = []; if (!p?.daily || !debt) return rows; const begin = this.begins(p);
      let left = debt.price - this.paid(debt), pot = this.held(), d = this.now < begin ? begin : this.now;
      for (let i = 0; i < 24 && left > 0; i++) { const m = this.money(d); pot = Math.max(0, pot + m.save); const amount = Math.min(pot, left); pot -= amount; left -= amount; rows.push({ from: m.start, end: m.end, save: m.save, got: amount > 0 ? [{ id: debt.id, name: debt.name, amount, n: 1 }] : [], opening: !!m.opening }); d = plus(m.end, 1); }
      return rows;
    });
  }
  /** when a listed thing, or the whole list, is expected to be paid off */
  payDate(ref) { const rows = this.forecast(), row = ref === '*' ? null : [...rows].reverse().find((r) => r.got.some((g) => g.id === ref)); return row?.end || null; }
  /** what a result opens: 90% opens 90% of the month's savings, and less than 90% keeps all of it in the piggy bank */
  opens(pct, saved) { return pct >= REWARD ? Math.floor(((saved * Math.min(100, pct)) / 100) * 2) / 2 : 0; }
  /** every salary month since the plan began: what it saved after the debt took its part, how well it went, and what that opened */
  results(book) {
    const p = this.plan('money'); if (!p) return { past: [], now: null }; const begin = p.daily ? this.begins(p) : this.s.plans.money.versions[0].from, debt = this.wishes().find((w) => w.debt), past = [], mark = (from, to) => { const known = from > to ? [] : range(from, to).map((d) => book.day(d)).filter((x) => x != null); return known.length ? Math.round(mean(known)) : null; };
    let owe = debt && !debt.bought ? debt.price : 0; if (this.now < begin) return { past, now: null, owe };
    for (let d = begin; ;) {
      const c = this.cycle(d), from = c.start < begin ? begin : c.start, over = c.end < this.now, daily = p.daily && this.money(d), extra = Object.keys(this.s.days).reduce((a, x) => (x >= from && x <= c.end ? a + this.value('extra', x) : a), 0), all = over ? this.saved(from, c.end) : daily ? (daily.started ? Math.max(0, daily.real) : 0) + extra : this.saved(from, c.end), took = Math.min(owe, all), must = this.wishes().filter((w) => w.must).reduce((a, w) => a + (this.pays(w).some((x) => x.day >= from && x.day <= c.end) ? this.pays(w).reduce((b, x) => (x.day >= from && x.day <= c.end ? b + x.amount : b), 0) : !over && this.mustDue(w) ? this.next(w) : 0), 0), saved = Math.max(0, all - took - must); owe -= took;
      const pct = mark(from, over ? c.end : plus(this.now, -1)) ?? (over ? 0 : mark(this.now, this.now) ?? 0), row = { from, end: c.end, saved, pct, must, amount: this.opens(pct, saved) }; if (!over) return { past, now: row, owe }; past.push(row); d = plus(c.end, 1);
    }
  }
  /** what may be spent on the list now: everything the finished months opened, minus what was bought */
  purse(book) {
    const r = this.results(book), start = this.cycle(this.now).start, used = this.wishes().filter((w) => !w.debt && !w.must).reduce((a, w) => a + this.paid(w), 0), early = this.wishes().filter((w) => w.must).reduce((a, w) => a + this.pays(w).reduce((b, x) => (x.day >= start ? b + x.amount : b), 0), 0); // this month's payment comes from this month's salary
    return { ...r, have: Math.max(0, Math.min(r.past.reduce((a, x) => a + x.amount, 0) - used, this.held() + early)) };
  }
  /** the dearest things an amount covers, one after the other; whatever is left goes to `rest` */
  picks(amount, fresh = false) {
    const got = []; let left = amount; if (!(amount > 0)) return got;
    for (const w of this.wishes().filter((w) => !w.debt && !w.rest && !w.must && !this.over(w) && !this.waits(w) && (fresh || !(w.steps && this.paidThisMonth(w)))).sort((a, b) => this.next(b) - this.next(a) || a.order - b.order)) { const n = this.next(w); if (n > 0 && n <= left) { got.push({ id: w.id, name: w.name, amount: n, part: !!(w.step || w.steps) }); left -= n; } }
    const rest = this.wishes().find((w) => w.rest); if (rest && left > 0) got.push({ id: rest.id, name: rest.name, amount: left, rest: true }); return got;
  }
  /** a month's savings to show what each result would open: this month's, or a usual month while the debt still takes them */
  usual(book) { const r = this.purse(book).now, p = this.plan('money'); if (r?.saved > 0) return { saved: r.saved, must: r.must, now: true }; if (!p?.daily) return null; let d = this.now < p.starts ? p.starts : this.now; for (let i = 0; i < 12 && this.debt() && d <= (this.payDate(this.debt().id) || ''); i++) d = plus(this.money(d).end, 1); const must = this.wishes().filter((w) => w.must && !this.over(w)).reduce((a, w) => a + this.next(w), 0); return { saved: Math.max(0, this.money(d).save - must), must, now: false }; }

  /* ---- books: pages go to the book being read, one entry per book and day ---- */
  reads() { return Object.values(this.s.reads || {}); }
  books() {
    return this.keep('b', () => {
      const list = Object.values(this.s.books).sort((a, b) => a.order - b.order).map((b) => { const read = Math.min(b.pages, b.already || 0); return { ...b, read, finished: read >= b.pages ? b.from : null }; }), by = Object.fromEntries(list.map((b) => [b.id, b]));
      for (const r of this.reads().sort((a, b) => (a.day < b.day ? -1 : 1))) { const b = by[r.book]; if (!b || b.finished || !r.n) continue; b.read = Math.min(b.pages, b.read + r.n); b.last = r.day; if (b.read >= b.pages) b.finished = r.day; }
      return list;
    });
  }
  /** pages a day over the last 7 days (14 when the week was empty), so the forecast follows real reading */
  pace() { const of = (n) => range(plus(this.now, -n), plus(this.now, -1)).reduce((a, d) => a + this.value('pages', d), 0) / n; return +(of(7) || of(14)).toFixed(1); }
  etaFor(pages) { const pace = this.pace(); return pace && pages > 0 ? plus(this.now, Math.ceil(pages / pace)) : null; }
  /** the chosen book, else the one opened last, else the first on the shelf */
  book() { const open = this.books().filter((x) => !x.finished), b = open.find((x) => x.id === this.s.prefs?.reading) || open.filter((x) => x.last).sort((a, c) => (a.last < c.last ? 1 : -1))[0] || open[0]; if (!b) return null; const left = b.pages - b.read; return { ...b, left, pace: this.pace(), eta: this.etaFor(left) }; }
  /** how a day's page total is shared: new pages go to the current book then the next ones, removed pages leave the last entries */
  allot(day, total) {
    const mine = this.reads().filter((r) => r.day === day && this.s.books[r.book]).sort((a, b) => a.order - b.order), out = {}; let d = total - mine.reduce((a, r) => a + r.n, 0), order = Date.now();
    if (d < 0) for (const r of [...mine].reverse()) { const take = Math.min(r.n, -d); if (!take) continue; out[r.id] = { ...r, n: r.n - take }; d += take; }
    else { const now = this.book(); for (const b of now ? [now, ...this.books().filter((x) => !x.finished && x.id !== now.id)] : []) { const take = Math.min(d, b.pages - b.read), id = `${day}-${b.id}`; if (take > 0) out[id] = { id, day, book: b.id, order: order++, n: (this.s.reads?.[id]?.n || 0) + take }; d -= take; if (d <= 0) break; } }
    return Object.values(out);
  }
  /* ---- every book on the list by one date: what is left, shared by the days that are left ---- */
  readOn(day) {
    const p = this.s.plans?.reading; if (!p || day < p.from) return null;
    return this.keep(`rd${day}`, () => { const list = Object.values(this.s.books).filter((b) => !b.skip), size = Object.fromEntries(list.map((b) => [b.id, b.pages])), got = {}; for (const b of list) got[b.id] = Math.min(b.pages, b.already || 0); const total = list.reduce((a, b) => a + b.pages - got[b.id], 0); let read = 0; for (const r of this.reads()) if (r.day < day && size[r.book]) { const n = Math.min(r.n, size[r.book] - got[r.book]); got[r.book] += n; read += n; }
      const left = total - read, days = range(day, day > p.end ? plus(day, 29) : p.end).length, all = range(p.from, p.end).length, due = Math.min(total, (total / all) * (range(p.from, day).length - 1)); return left > 0 ? { left, days, total, target: Math.ceil(left / days), gap: Math.round(read - due) } : null; });
  }
  /* ---- working hours: the task is the same every day; hours over or under it add up in a running balance,
     and extra hours already in it cover a shorter day so its score isn't lowered ---- */
  shiftOn(day) {
    const task = Object.values(this.s.tasks).find((x) => x.flex === 'shift'), from = task?.sched?.[0]?.from; if (!task || day < from) return null; const off = this.s.topics[task.topic]?.off || [], base = task.hours || 8, free = off.includes(weekday(day));
    const kept = this.keep(`sh${day}`, () => { let sum = task.bank || 0; /* hours kept from before the site */ for (let d = from; d < day; d = plus(d, 1)) { const v = this.s.days[d]?.[task.id]; if (v > 0 && !this.s.days[d][`off:${task.id}`]) sum += Math.min(DAYMAX, v) - (off.includes(weekday(d)) ? 0 : base); } return Math.round(sum * 100) / 100; }); // a day with no hours written is left out
    const v = Math.max(0, this.s.days[day]?.[task.id] || 0), after = Math.round((kept + v - (free ? 0 : base)) * 100) / 100; // today joins once it is a full day; a shorter one is settled when it is over
    return { base, kept, free, target: free ? null : base, balance: v > 0 && (free || day < this.now || v >= base) ? after : kept };
  }
  /** this year's reading: every book that isn't left out and wasn't finished in an earlier year */
  yearBooks() {
    const { from, to: last } = this.window('year'), to = this.s.plans?.reading?.end > last ? this.s.plans.reading.end : last, list = this.books().filter((b) => !b.skip && !(b.finished && b.finished < from)), total = list.reduce((a, b) => a + b.pages, 0), read = list.reduce((a, b) => a + b.read, 0), left = total - read;
    return { list, total, read, left, done: list.filter((b) => b.finished).length, pct: total ? Math.min(100, Math.floor((read / total) * 100)) : 0, eta: this.etaFor(left), need: Math.ceil(left / range(this.now, to).length), end: to };
  }

  /* ---- the body, month by month: what the plan expects and how much of the month was kept ---- */
  /* past months, this one, then a few steps along the same road as the monthly table, the last one always being the goal */
  figures(book) {
    const o = this.outlook(); if (!o) return null;
    const p = this.plan('health'), ids = ['calories', 'protein', 'water', 'train', 'cardio', 'walk'], first = Object.keys(this.s.days).sort()[0] || this.now, start = this.s.plans?.start?.day > first ? this.s.plans.start.day : first, d = toDate(this.now), out = [], bmi = (kg) => kg / (p.height / 100) ** 2;
    for (let i = -2; i <= 0; i++) {
      const from = iso(new Date(d.getFullYear(), d.getMonth() + i, 1, 12)), to = iso(new Date(d.getFullYear(), d.getMonth() + i + 1, 0, 12)); if (i && to < start) continue;
      const days = range(from < start ? start : from, to), kept = days.filter((x) => x <= this.now).reduce((a, x) => a + (this.kept(book, ids, x, x) || 0), 0) / Math.max(1, days.length), kg = i < 0 ? this.weightOn(to) : o.kg;
      out.push({ i, from, kg, fill: Math.round(kept), bmi: bmi(kg), goal: false, cm: this.shape(i < 0 ? to : this.now) });
    }
    const road = this.months(), n = Math.min(4, road.length), steps = [...new Set(Array.from({ length: n }, (_, k) => Math.round(((k + 1) * road.length) / n) - 1))];
    for (const k of steps) out.push({ i: k + 1, from: road[k].end, kg: road[k].kg, fill: 0, bmi: bmi(road[k].kg), goal: road[k].goal, cm: this.shape(this.now, o.kg - road[k].kg) });
    return { list: out, height: p.height, sex: p.sex, age: p.age, ...o };
  }

  /** the measured body on a day, or after losing some kilos; null until it was measured */
  shape(day, lost = 0) { const all = this.sizes(), seen = all.filter((x) => x.id <= day), out = {}; for (const k of Object.keys(CM)) { const v = (seen.filter((x) => x[k]).at(-1) || all.find((x) => x[k]))?.[k]; if (v) out[k] = v - lost * CM[k]; } return out.hips && out.waist ? out : null; }

  /* ---- body measurements: the last ones written, and what each month is expected to change ---- */
  sizes() { return Object.values(this.s.sizes || {}).sort((a, b) => (a.id < b.id ? -1 : 1)); }
  size(part) { return this.sizes().filter((x) => x[part]).at(-1)?.[part] ?? null; }
  /** month ends from this one to the goal; centimetres follow the kilos by CM, a rough average that differs from body to body */
  months() {
    const o = this.outlook(); if (!o || !o.losing || o.left <= 0 || o.month <= 0.1) return [];
    const d = toDate(this.now), out = []; for (let i = 0; i < 18; i++) { const end = iso(new Date(d.getFullYear(), d.getMonth() + i + 1, 0, 12)), n = range(this.base, end).length - 1; if (n < 7 && !i) continue; const kg = +Math.max(o.goal, o.kg - (o.month * n) / 30).toFixed(1), lost = o.kg - kg; out.push({ end, kg, goal: kg <= o.goal, cm: Object.fromEntries(Object.entries(CM).map(([k, c]) => [k, { less: +(lost * c).toFixed(1), at: this.size(k) == null ? null : +(this.size(k) - lost * c).toFixed(1) }])) }); if (kg <= o.goal) break; }
    return out;
  }
  /** three daytime hours without a single mark */
  idle() { const h = new Date().getHours(), last = this.s.prefs?.touched; return !!last && h >= 8 && h < 22 && Date.now() - last >= 3 * 36e5; }
  /**
   * One line that fits this hour: only what can be done now, in the order it matters. A topic is only called nearly
   * complete when it has several tasks, some are done, and the time of every remaining one has come.
   */
  coach(book, hour = new Date().getHours() + new Date().getMinutes() / 60) { // the hour also decides where the line on the glass sits
    const day = this.now, winter = [9, 10, 11, 0, 1, 2].includes(toDate(day).getMonth()), from = { wake: 4, fajr: 5, dhuhr: 12, asr: 15, maghrib: winter ? 17 : 20, isha: winter ? 18 : 21, bed: 21, spend: 20, calories: 20, protein: 20, extra: 99 }, until = { wake: 10 }, today = this.prayers(day); if (today) for (const k of FIVE) if (today[k] != null) from[k] = today[k] / 60;
    const at = (id) => { const x = book.tasks.find((q) => q.id === id), a = x && book.at(x, day); return a ? { x, a, left: !a.x && !a.out && a.done < 1 && a.at == null } : null; }, now = (x) => hour >= (x.at ?? from[x.id] ?? 0) && hour < (x.till ?? until[x.id] ?? 24), rows = book.active(day).map((p) => ({ p, all: book.of(p.id).map((x) => ({ x, a: book.at(x, day) })).filter((q) => q.a && !q.a.out) })), open = rows.flatMap((r) => r.all.filter((q) => !q.a.x && q.a.done < 1 && q.a.at == null).map((q) => ({ ...q, p: r.p }))), done = rows.reduce((n, r) => n + r.all.filter((q) => q.a.done >= 1).length, 0);
    if (!rows.some((r) => r.all.length)) return null; if (!open.length) return { key: 'all' };
    const bills = open.filter((q) => q.a.bill && day >= q.a.bill); if (bills.length) return { key: 'bills', topic: bills[0].p, n: bills.length, sum: bills.reduce((a, q) => a + q.a.amount, 0) };
    const bed = at('bed'); if (bed?.left && hour >= from.bed) return { key: 'bed', topic: book.topics.find((p) => p.id === bed.x.topic) };
    const close = rows.map((r) => ({ p: r.p, left: r.all.filter((q) => !q.a.x && q.a.done < 1 && q.a.at == null), n: r.all.length, ok: r.all.filter((q) => q.a.done >= 1).length })).filter((r) => r.n >= 3 && r.ok >= r.n / 2 && r.left.length && r.left.length <= 2 && r.ok + r.left.length === r.n && r.left.every((q) => now(q.x))).sort((a, b) => a.left.length - b.left.length)[0];
    if (close) return { key: 'close', topic: close.p, names: close.left.map((q) => q.x.title), ok: close.ok, n: close.n };
    if (!done && hour < 12) return { key: 'start', topic: rows[0].p };
    const water = at('water'), goal = water?.a.plan?.target; if (water?.left && goal) { const due = cupsBy(goal, Math.floor(hour)), n = Math.max(0, water.a.value); if (due - n >= 2 && hour < 20) return { key: due - n > 3 ? 'drink' : 'water', topic: book.topics.find((p) => p.id === water.x.topic), n, goal, due, more: Math.min(2, goal - n) }; }
    const walk = at('walk'); if (walk?.left && hour >= 15 && walk.a.plan?.target) { const left = walk.a.plan.target - Math.max(0, walk.a.value), min = this.minutes('walk', left); if (min <= 45) return { key: 'walk', topic: book.topics.find((p) => p.id === walk.x.topic), left, min, steps: min !== left }; }
    const pages = at('pages'); if (pages?.left && pages.a.plan?.target && hour >= 17) { const left = pages.a.plan.target - Math.max(0, pages.a.value); return { key: 'pages', topic: book.topics.find((p) => p.id === pages.x.topic), left, min: Math.max(5, Math.round((left * 1.5) / 5) * 5) }; }
    const soft = open.filter((q) => now(q.x) && !q.a.plan?.auto && !q.a.plan?.limit && !q.a.bill), prayer = { fajr: today?.sunrise ? today.sunrise / 60 : 7, dhuhr: from.asr, asr: from.maghrib, maghrib: from.isha, isha: 24 }, fits = soft.filter((q) => prayer[q.x.id] == null || hour < prayer[q.x.id]), next = fits.find((q) => prayer[q.x.id]) || fits.find((q) => q.a.done > 0) || fits[0]; if (next) return { key: !done ? 'start' : prayer[next.x.id] ? 'pray' : 'next', topic: next.p, name: next.x.title };
    return { key: 'rest', done };
  }
  /** what keeping the plan brings by the end of the month, or of the next one when this one is nearly over */
  ahead() {
    const d = toDate(this.now), endOf = (k) => iso(new Date(d.getFullYear(), d.getMonth() + k + 1, 0, 12)), end = range(this.now, endOf(0)).length > 7 ? endOf(0) : endOf(1), n = range(this.base, end).length - 1, o = this.outlook(), kg = o?.losing && o.left > 0 ? +Math.min(o.left, (o.month * n) / 30).toFixed(1) : 0, pages = ((this.s.tasks.pages?.flex === 'books' ? this.readOn(this.base)?.target : this.s.tasks.pages?.sched?.at(-1)?.target) || 0) * n, rows = this.forecast().filter((r) => r.from <= end);
    return { end, n, kg, waist: +(kg * CM.waist).toFixed(1), pages, pay: rows.flatMap((r) => r.got).filter((g) => !this.s.wishes[g.id]?.rest).slice(0, 2) };
  }

  /* ---- what each thing has cost so far ---- */
  totals() {
    const c = this.cycle(this.now), by = {}, add = (id, o, day, n) => { const x = (by[id] ||= { id, ...o, total: 0, month: 0, months: new Set() }); x.total += n; x.months.add(day.slice(0, 7)); if (day >= c.start && day <= c.end) x.month += n; };
    for (const e of Object.values(this.s.expenses)) add(e.cat, { cat: e.cat }, e.day, e.amount);
    for (const b of this.bills()) for (const p of Object.values(b.paid || {})) add(`bill-${b.id}`, { bill: b }, p.day, p.amount);
    return Object.values(by).map((x) => ({ ...x, avg: x.total / x.months.size })).sort((a, b) => b.total - a.total);
  }
  /** how well tasks were kept today, this month or this year; a day that isn't over only counts what is already done, except in the view of the day itself */
  since(span) { return span === 'day' ? this.now : span === 'year' ? `${this.now.slice(0, 4)}-01-01` : `${this.now.slice(0, 7)}-01`; }
  habit(book, tasks, span = 'month') { const v = []; for (const d of range(this.since(span), this.now)) for (const t of tasks) { const a = book.at(t, d); if (a && !a.out && !a.bonus && (span === 'day' || d < this.now || a.done >= 1)) v.push(a.done * 100); } return mean(v); }
  /** the four things the health page follows, 0-100 for one day; null when nothing was asked that day */
  vital(book, day) {
    const at = (id) => { const x = book.tasks.find((q) => q.id === id); return x ? book.at(x, day) : null; }, pct = (a) => (a && !a.out ? Math.round(a.done * 100) : null), move = [at('train'), at('cardio'), at('walk')].filter((a) => a && !a.out), kcal = at('calories');
    return { calories: kcal ? { p: kcal.logged ? pct(kcal) : 0, v: this.value('calories', day), over: !!kcal.over, logged: !!kcal.logged } : null, protein: at('protein') && { p: pct(at('protein')), v: this.value('protein', day) }, water: at('water') && { p: pct(at('water')), v: this.value('water', day), goal: at('water').plan?.target }, move: move.length ? { p: Math.round((move.reduce((a, x) => a + x.done, 0) / move.length) * 100), v: this.moved(day), goal: move.reduce((a, x) => a + (x.plan?.target >= 1000 ? x.plan.target / 100 : x.plan?.target || 0), 0) } : null };
  }
  /** encouraging facts: how far the weight came, the run inside the calories, movement this month */
  wins(book) {
    const o = this.outlook(), days = range(this.since('month'), this.now), task = book.tasks.find((x) => x.id === 'calories'), full = (id) => { const x = book.tasks.find((q) => q.id === id); return x ? days.filter((d) => (book.at(x, d)?.done || 0) >= 1).length : 0; };
    return { lost: o && o.losing ? +(o.start - o.kg).toFixed(1) : null, run: task ? book.streak(task) : 0, minutes: days.reduce((a, d) => a + this.moved(d), 0), water: full('water'), protein: full('protein') };
  }

  /* ---- a long project: weeks of work in order, moved forward by the minutes put in, not by the calendar ---- */
  project() { return this.s.plans?.project || null; }
  pace01(day) { const p = this.project(); return p.slow.find((x) => day >= x.from && day <= x.to)?.rate ?? 1; }
  /** minutes behind us at the start of a day; `skip` moves the place by hand */
  worked(before) { const p = this.project(); return this.keep(`pw${before}`, () => Object.entries(this.s.days).reduce((a, [d, v]) => (d < before && d >= p.from ? a + Math.max(0, v[p.task] || 0) : a), p.skip || 0)); }
  /** the minutes each thing in a week needs; shared equally when they were never set */
  mins(w) { return w.mins?.length === w.items.length ? w.mins : w.items.map(() => w.min / w.items.length); }
  /** a thing of the week done sooner, or needing more or fewer hours than planned */
  retime(i, item, min) { const p = this.project(), weeks = p.weeks.map((w, k) => { if (k !== i) return w; const mins = this.mins(w).map((m, j) => (j === item ? min : m)); return { ...w, mins, min: mins.reduce((a, b) => a + b, 0) }; }); return { ...p, weeks }; }
  /** where a number of minutes lands: the week, the thing to do in it, and the minutes already put in that thing */
  place(min) { const p = this.project(); let left = min; for (let i = 0; i < p.weeks.length; i++) { const w = p.weeks[i]; if (left < w.min) { const mins = this.mins(w); let item = 0, done = left; while (item < mins.length - 1 && done >= mins[item]) done -= mins[item++]; return { i, week: w, item, done, need: mins[item] }; } left -= w.min; } return null; }
  /** the whole plan in figures: the usual minutes a day, and the weight of the days before any date */
  course() {
    return this.keep('course', () => { const p = this.project(), total = p.weeks.reduce((a, w) => a + w.min, 0), sums = new Map(); let sum = 0;
      for (const d of range(p.from, plus(p.end, 1))) { sums.set(d, sum); sum += this.pace01(d); }
      const room = sums.get(plus(p.end, 1)); return { total, room, usual: Math.ceil(total / room / 5) * 5, upTo: (d) => sums.get(d) ?? room }; });
  }
  /** the minutes to ask for on a day: the usual ones, less after extra work and more after missed work.
      The difference is spread over about a week, with a limit, and someone behind is never asked for less than the end date needs. */
  ask(day, before) {
    const p = this.project(), c = this.course(), rate = this.pace01(day), gap = Math.min(c.total, c.usual * c.upTo(day)) - before, five = (n) => Math.round(n / 5) * 5;
    const even = (c.total - before) / Math.max(1, day > p.end ? 14 : c.room - c.upTo(day)), extra = Math.max(-c.usual / 2, Math.min(c.usual / 4, gap / 7)), want = Math.min(240, Math.max(gap > 0 ? even : 0, c.usual + extra));
    return { gap: Math.round(gap), base: five(want), usual: Math.max(15, five(c.usual * rate)), target: Math.max(15, five(want * rate)) };
  }
  /** today's work: the thing to do and its minutes */
  workOn(day) {
    const p = this.project(); if (!p || day < p.from) return null;
    return this.keep(`pd${day}`, () => { const { total } = this.course(), before = this.worked(day), at = this.place(before); return at && { ...at, title: at.week.items[at.item], total, before, left: total - before, ...this.ask(day, before) }; });
  }
  /** the days each week is expected to take when the daily minutes are kept */
  roadmap() {
    return this.keep('road', () => { const p = this.project(), out = p.weeks.map((w, i) => ({ ...w, i, from: null, to: null, pct: 0 })), start = this.now < p.from ? p.from : this.now; let min = this.worked(start) + (start === this.now ? this.value(p.task, this.now) : 0), sum = 0;
      for (const w of out) { w.pct = Math.max(0, Math.min(100, Math.round(((min - sum) / w.min) * 100))); w.start = sum; sum += w.min; w.stop = sum; }
      // d is the last day already counted; minutes left over from one week go into the next
      let d = start === this.now && this.value(p.task, this.now) > 0 ? start : plus(start, -1), m = min;
      for (const w of out) { if (w.pct >= 100) continue; w.from = m > w.start && d >= start ? d : plus(d, 1); while (m < w.stop && d < '2030-01-01') { d = plus(d, 1); m += this.ask(d, m).target; } w.to = d; }
      return out; });
  }

  /* ---- goals ---- */
  goals() { return Object.values(this.s.goals).sort((a, b) => a.order - b.order); }
  window(period, day = this.now) {
    const d = toDate(day), y = d.getFullYear(), m = d.getMonth(), at = (a, b) => ({ from: iso(new Date(y, a, 1, 12)), to: iso(new Date(y, b + 1, 0, 12)) });
    return period === 'year' ? at(0, 11) : period === 'quarter' ? at(m - (m % 3), m - (m % 3) + 2) : at(m, m);
  }
  /** how well the linked tasks were kept, 0-100 */
  kept(book, ids, from, to) { const tasks = ids.map((id) => book.tasks.find((t) => t.id === id)).filter(Boolean), v = []; for (const d of range(from, to)) for (const t of tasks) { const a = book.at(t, d); if (a && !a.out) v.push(a.done * 100); } return mean(v); }
  goal(book, g) {
    const w = this.window(g.period), from = w.from < g.from ? g.from : w.from, now = this.now, passed = range(from, now).length, all = Math.max(1, range(from, w.to).length), kept = (a) => this.kept(book, g.tasks, a < g.from ? g.from : a, now);
    const r = { today: this.kept(book, g.tasks, now, now), month: kept(this.window('month').from), year: kept(this.window('year').from), from, to: w.to, due: Math.round((passed / all) * 100) };
    if (g.kind === 'commit') { const have = this.kept(book, g.tasks, from, now) ?? 0; Object.assign(r, { have, need: g.target, unit: '%', pct: Math.min(100, Math.round((have / g.target) * 100)), due: 100 }); }
    else if (g.kind === 'sum') { const have = range(from, now).reduce((a, d) => a + g.tasks.reduce((b, id) => b + this.value(id, d), 0), 0); Object.assign(r, { have, need: g.target, pct: Math.min(100, Math.round((have / g.target) * 100)) }); }
    else if (g.kind === 'save') { const have = this.held(from); Object.assign(r, { have, need: g.target, money: true, pct: Math.min(100, Math.round((have / g.target) * 100)) }); }
    else if (g.kind === 'book') { const y = this.yearBooks(); Object.assign(r, y.list.length ? { have: y.done, need: y.list.length, books: y, pct: y.pct } : { pct: 0, setup: 'book' }); }
    else if (g.kind === 'weight') { const o = this.outlook(); Object.assign(r, o ? { have: o.kg, need: o.goal, body: o, due: null, pct: o.left <= 0 ? 100 : Math.max(0, Math.min(100, Math.round(((o.start - o.kg) / Math.max(0.1, o.start - o.goal)) * 100))) } : { pct: 0, setup: 'health' }); }
    else if (g.kind === 'project') { const p = this.project(); if (p) { const total = p.weeks.reduce((a, w) => a + w.min, 0), have = this.worked(plus(this.now, 1)); Object.assign(r, { have: Math.floor(have / 60), need: Math.round(total / 60), due: null, pct: Math.min(100, Math.floor((have / total) * 100)), eta: this.roadmap().at(-1).to }); } else Object.assign(r, { have: 0, need: 0, pct: 0, due: null }); }
    else if (g.kind === 'pay') { const list = this.wishes().filter((w) => !w.rest && (g.ref === '*' ? !w.debt : w.id === g.ref)), need = list.reduce((a, w) => a + w.price, 0), have = list.reduce((a, w) => a + Math.min(w.price, this.paid(w)), 0); Object.assign(r, { have, need, money: true, due: null, pct: need ? Math.min(100, Math.round((have / need) * 100)) : 0, eta: have < need ? this.payDate(g.ref) : null }); }
    if (g.kind === 'save' && !this.money()) r.setup = 'money';
    r.state = r.pct >= 100 ? 'reached' : r.due == null ? 'moving' : r.pct >= r.due - 5 ? 'on' : 'behind';
    return r;
  }

  /** the goal's fair share of today, this month or this year: totals are spread evenly over their period, books become pages, weight follows the plan */
  share(book, g, span) {
    const whole = this.goal(book, g); if (whole.setup || g.kind === 'pay' || g.kind === 'project') return { ...whole, part: whole.setup ? undefined : 'all' };
    const now = this.now, win = span === 'day' ? { from: now, to: now } : this.window(span), from = win.from < g.from ? g.from : win.from, pct = (have, need) => Math.max(0, Math.min(100, need > 0 ? Math.round((have / need) * 100) : 100)), kept = () => { const have = this.kept(book, g.tasks, from, now) ?? 0; return { have, unit: '%' }; };
    if (g.kind === 'commit') { const k = kept(); return { ...whole, ...k, need: g.target, pct: pct(k.have, g.target) }; }
    if (g.kind === 'weight') {
      if (span === 'year') return whole;
      if (span === 'day') { const k = kept(); return { ...whole, ...k, need: 100, pct: Math.round(k.have), part: 'kept' }; }
      const o = whole.body, was = this.weightOn(plus(win.from, -1)) ?? o.start, have = Math.max(0, +(was - o.kg).toFixed(1)), need = +Math.min(whole.body.month || this.health().month, Math.max(0, was - o.goal)).toFixed(1); return { ...whole, have, need, pct: pct(have, need), part: 'lost' };
    }
    if (g.kind === 'book') { if (span === 'year') return whole; const need = Math.max(1, Math.ceil(whole.books.total / (span === 'day' ? 365 : 12))), have = range(win.from, now).reduce((a, d) => a + this.value('pages', d), 0); return { ...whole, have, need, pct: pct(have, need), part: 'pages' }; }
    const p = this.window(g.period), even = (g.target * range(from, win.to).length) / range(p.from, p.to).length, raw = g.period === span ? g.target : even, need = g.kind === 'save' ? Math.ceil(raw * 2) / 2 : Math.ceil(raw);
    const have = g.kind === 'save' ? this.held(from) : range(from, now).reduce((a, d) => a + g.tasks.reduce((b, id) => b + this.value(id, d), 0), 0); return { ...whole, have, need, pct: pct(have, need) };
  }

  /* ---- what a finished week, month or year looked like ---- */
  period(kind, day) {
    if (kind === 'week') { const from = weekStart(day); return { from, to: plus(from, 6) }; }
    const d = toDate(day), y = d.getFullYear(), m = d.getMonth(); return kind === 'month' ? { from: iso(new Date(y, m, 1, 12)), to: iso(new Date(y, m + 1, 0, 12)) } : { from: iso(new Date(y, 0, 1, 12)), to: iso(new Date(y, 11, 31, 12)) };
  }
  recap(book, kind, day) {
    const { from, to } = this.period(kind, day), last = to < this.now ? to : this.now, days = range(from, last), known = days.filter((d) => book.day(d) != null), before = this.period(kind, plus(from, -1)), prev = range(before.from, before.to).map((d) => book.day(d)), sum = (id) => days.reduce((a, d) => a + this.value(id, d), 0);
    const topics = book.active(last).map((p) => ({ p, avg: mean(known.map((d) => book.topicPct(p, d))) })).filter((x) => x.avg != null).sort((a, b) => b.avg - a.avg), w = this.weights().filter((x) => x.id <= to), a = w.filter((x) => x.id < from).at(-1) || w.find((x) => x.id >= from), b = w.at(-1);
    return { kind, from, to: last, days: known, avg: mean(known.map((d) => book.day(d))), was: mean(prev), best: [...known].sort((x, y) => book.day(y) - book.day(x))[0], green: known.filter((d) => book.day(d) >= 75).length, done: days.reduce((n, d) => n + book.tally(d).done, 0), topics, pages: sum('pages'), minutes: days.reduce((a, d) => a + this.moved(d), 0), spent: sum('spend'), saved: this.saved(from, last), kg: a && b && a !== b ? +(b.kg - a.kg).toFixed(1) : null, books: this.books().filter((x) => x.finished >= from && x.finished <= last).length };
  }
  /** recaps to show on opening: periods that ended lately and weren't seen */
  waiting(seen = {}) {
    const first = Object.keys(this.s.days).sort()[0], out = []; if (!first) return out;
    for (const [kind, fresh] of [['year', 31], ['month', 7], ['week', 7]]) { const end = plus(this.period(kind, this.now).from, -1); const from = this.period(kind, end).from, used = Object.keys(this.s.days).filter((d) => d >= from && d <= end).length; if (used < { week: 1, month: 10, year: 60 }[kind]) continue; if (end >= first && (seen[kind] || '') < end && range(end, this.now).length - 1 <= fresh) out.push([kind, end]); }
    return out;
  }

  /* ---- medals: bronze, silver, gold ---- */
  medals(book) {
    return this.keep('medals', () => {
      const first = Object.keys(this.s.days).sort()[0] || this.now, days = range(first, this.now), task = (id) => book.tasks.find((t) => t.id === id);
      const good = (ids) => (d) => { const a = ids.map(task).filter(Boolean).map((t) => book.at(t, d)).filter(Boolean); return a.length ? a.every((x) => x.done >= 1) : null; };
      const run = (f) => { let n = 0, best = 0; for (const d of days) { const v = f(d); if (v) best = Math.max(best, ++n); else if (v === false && d !== this.now) n = 0; } return best; }, total = (f) => days.filter(f).length;
      const rec = book.records(), goal = Object.values(this.s.goals).find((g) => g.kind === 'save')?.target || 1200, M = (key, have, steps) => { const tier = steps.filter((x) => have >= x).length, next = steps[tier] ?? steps[2]; return { key, have: Math.floor(have), steps, tier, next, pct: Math.min(100, Math.round((have / next) * 100)) }; };
      const kept = (id, n) => (d) => this.value(id, d) >= n, sum = (id) => days.reduce((a, d) => a + this.value(id, d), 0), vits = book.tasks.filter((x) => x.topic === 'vits' && x.type === 'rep').map((x) => x.id), whole = (id) => (d) => { const p = book.topics.find((x) => x.id === id), s = p && p.from <= d ? book.topicOn(p, d) : null; return s?.tasks ? s.share >= 1 : null; };
      const weeks = {}; for (const d of days) { const k = weekStart(d); (weeks[k] ||= []).push(book.day(d)); } const strong = Object.values(weeks).filter((w) => w.length === 7 && (mean(w) ?? 0) >= 75).length;
      const o = this.outlook(), way = o && o.start > o.goal ? ((o.start - o.kg) / (o.start - o.goal)) * 100 : 0, bills = Object.values(this.s.tasks).filter((t) => t.type === 'bill').flatMap((t) => Object.entries(t.paid || {})).filter(([due, p]) => p.day <= due).length, back = days.filter((d, n) => n && (book.day(days[n - 1]) ?? 100) < 50 && (book.day(d) ?? 0) >= 75).length;
      const list = [['pray', 'pray', run(good(PRAYERS)), [7, 30, 90]], ['fajr', 'pray', run(good(['fajr'])), [7, 30, 90]], ['baqara', 'pray', total(good(['baqara'])), [7, 40, 120]], ['food', 'food', total(good(['calories'])), [7, 30, 90]], ['protein', 'food', total(good(['protein'])), [7, 30, 90]], ['water', 'food', total(good(['water'])), [7, 30, 90]], ['meals', 'food', Object.keys(this.s.meals || {}).length, [3, 10, 25]],
        ['sport', 'sport', total(good(['train'])), [10, 40, 120]], ['walk', 'sport', total(good(['walk'])), [10, 40, 120]], ['minutes', 'sport', days.reduce((a, d) => a + this.moved(d), 0), [600, 3000, 10000]], ['weight', 'sport', way, [25, 50, 100]], ['vits', 'vits', total(good(vits)), [7, 30, 90]],
        ['book', 'read', this.books().filter((b) => b.finished).length, [1, 5, 12]], ['pages', 'read', sum('pages'), [300, 1500, 5000]], ['readrun', 'read', run(kept('pages', 1)), [7, 30, 90]], ['save', 'money', this.saved(), [goal * 0.25, goal * 0.5, goal]], ['spend', 'money', total(good(['spend'])), [7, 30, 90]], ['bills', 'money', bills, [3, 12, 36]],
        ['green', 'all', rec.longest, [3, 7, 30]], ['full', 'all', rec.full, [1, 10, 50]], ['weeks', 'all', strong, [1, 8, 26]], ['tasks', 'all', rec.done, [100, 500, 1000]], ['days', 'all', days.filter((d) => Object.keys(this.s.days[d] || {}).length).length, [7, 60, 365]], ['back', 'all', back, [1, 5, 15]], ['wholes', 'all', book.topics.reduce((a, p) => a + total(whole(p.id)), 0), [10, 100, 400]]];
      return list.map(([key, group, have, steps]) => ({ ...M(key, have, steps), group }));
    });
  }
}
