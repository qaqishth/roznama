// The rules of the score. No DOM and no storage here, so they can be tested alone.
//
// Recurring task: sched = [{ from, kind: day|week|month|none, days?, dom?, unit?, target? }]
//                 its value for a day lives in days[date][taskId]; -1 means X.
// One-off task:   runs = [{ from, to, end: null|done|x|back }], the spans it sat on "today".
// Every topic is worth the same share of the day; inside it, the day's tasks share equally.
import { plus, range, toDate, lastOfMonth, weekday, iso } from './dates.js?v=8a1df5a795';

export const BONUS = 5; // points a day gets for work nobody asked for
/** the bill date a day belongs to: shown from 3 days before, until the next one comes up */
export function billDue(t, day, lead = 3) {
  const d = toDate(plus(day, lead)), make = (y, m) => { const last = new Date(y, m + 1, 0).getDate(); return iso(new Date(y, m, Math.min(t.dom, last), 12)); };
  let due = make(d.getFullYear(), d.getMonth()); if (due > iso(d)) due = make(d.getFullYear(), d.getMonth() - 1);
  return due >= t.from ? due : null;
}

export const band = (p) => (p == null || p <= 0 ? 0 : p < 25 ? 1 : p < 50 ? 2 : p < 75 ? 3 : p < 100 ? 4 : 5);
export const mean = (list) => { const v = list.filter((x) => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };

export function scheduleOn(task, day) {
  let hit = null;
  for (const s of task.sched || []) if (s.from <= day && (!hit || s.from >= hit.from)) hit = s;
  return hit;
}
export function dueOn(task, day) {
  const s = scheduleOn(task, day);
  if (!s || s.kind === 'none') return null;
  if (s.kind === 'week') return (s.days || []).includes(weekday(day)) ? s : null;
  if (s.kind === 'month') return Math.min(s.dom || 1, lastOfMonth(day)) === toDate(day).getDate() ? s : null;
  return s;
}
export const lastRun = (t) => (t.runs || []).at(-1);
export const isFinished = (t) => t.type === 'once' && lastRun(t)?.end === 'done';
export const isLive = (t, now) => (t.type === 'bill' ? true : t.type === 'rep' ? (scheduleOn(t, now)?.kind || 'none') !== 'none' : !isFinished(t));

export class Book {
  constructor({ topics, tasks, days }, now, limitOf = () => null) {
    this.limitOf = limitOf;
    this.topics = [...topics].sort((a, b) => a.order - b.order);
    this.tasks = tasks.filter((t) => !t.bonus).sort((a, b) => a.order - b.order);
    this.days = days; this.now = now; this.memo = new Map();
    this.off = Object.fromEntries(this.topics.filter((p) => p.off?.length).map((p) => [p.id, p.off]));
  }
  of(topicId) { return this.tasks.filter((t) => t.topic === topicId); }
  runOn(t, day) { return (t.runs || []).find((r) => r.from <= day && day <= (r.to || this.now)); }
  onToday(t) { return t.type === 'once' && !!this.runOn(t, this.now) && lastRun(t).end !== 'back'; }
  waiting(t) { return t.type === 'once' && !isFinished(t) && !this.runOn(t, this.now) && !(lastRun(t)?.from > this.now); }

  /** a day off for a topic: its tasks cost nothing there, and doing any of them adds to the day */
  freeOn(topicId, day) { return !!this.off[topicId]?.includes(weekday(day)); }
  at(t, day) { const a = this.asked(t, day); return a && this.freeOn(t.topic, day) ? { ...a, out: true, free: true } : a; }
  /** null when the task isn't on that day; else { done: 0..1, x, out } where out = left out of the score */
  asked(t, day) {
    if (this.days[day]?.[`off:${t.id}`]) return null; // taken off this day only
    if (t.type === 'bill') {
      // a bill with days of grace: a task on its own day, waiting a few more, and never a point lost
      if (t.grace) { const due = billDue(t, day, 0), last = due && plus(due, t.grace), paid = due && t.paid?.[due]; if (!due || (paid ? paid.day !== day : day > last)) return null; return { bill: due, last, amount: t.amount, late: false, x: false, done: paid ? 1 : 0, out: !paid, bonus: false }; }
      const due = billDue(t, day), paid = due && t.paid?.[due]; if (!due || (paid && paid.day !== day && paid.day < day)) return null;
      const done = paid && paid.day === day ? 1 : 0; return { bill: due, amount: t.amount, late: day > due, x: false, done, out: !!t.saving || (!done && day < due), bonus: !!t.saving };
    }
    if (t.type === 'rep') {
      let plan = dueOn(t, day);
      if (!plan) return null;
      if (t.flex) plan = { ...plan, target: this.limitOf(t.flex, day) }; // a target worked out for each day
      const raw = this.days[day]?.[t.id], value = raw || 0, x = value < 0;
      if (t.clock) { // an hour to keep: the time itself is stored, in minutes; full marks up to `full`, then a little less every minute until `zero`
        const at = value >= 60 ? value : null; return { plan, value, x, out: false, at, done: value <= 0 ? 0 : at == null ? 1 : Math.max(0, Math.min(1, 1 - (at - t.clock.full) / (t.clock.zero - t.clock.full))) };
      }
      if (t.reach) { const target = this.limitOf(t.reach, day); return { plan: { ...plan, unit: t.unit, target, auto: true }, value: Math.max(0, value), x, out: false, done: value <= 0 ? 0 : target ? Math.min(1, value / target) : 1 }; }
      if (t.limit) { // staying under a limit: full marks inside it, fading to nothing at one and a half times
        const target = this.limitOf(t.limit, day), logged = raw != null && !x, room = target == null ? null : target + (t.limit === 'spend' ? this.limitOf('spare', day) || 0 : 0); // money left over from earlier days covers a dearer one
        return { plan: { ...plan, unit: t.unit, target, limit: true }, value, logged, x, out: false, over: logged && target != null && value > room + 1e-6, done: !logged ? 0 : target == null || value <= room + 1e-6 ? 1 : target <= 0 ? 0 : Math.max(0, 1 - (value - room) / (target * 0.5)) };
      }
      const real = (more) => (value <= 0 ? 0 : plan.unit && plan.target ? Math.min(1, (value + more) / plan.target) : 1), a = { plan, value, x, out: false, done: real(0) };
      return t.flex === 'shift' ? { ...a, score: real(this.limitOf('kept', day) || 0) } : a; // `done` is the day's own hours; `score` also counts the extra ones kept from before, so the day isn't lowered
    }
    const run = this.runOn(t, day);
    if (!run) return null;
    const end = run.to === day ? run.end : null;
    return { run, x: end === 'x', out: end === 'x', done: end === 'done' ? 1 : 0 };
  }
  topicOn(p, day) {
    const key = `${p.id}|${day}`;
    if (!this.memo.has(key)) {
      const all = this.of(p.id).map((t) => this.at(t, day)).filter(Boolean), free = this.freeOn(p.id, day), counted = all.filter((a) => (free ? !a.x : !a.out));
      this.memo.set(key, { tasks: all.length, counted: counted.length, idle: !!all.length && !counted.length && all.every((a) => a.out && !a.x), share: counted.length ? counted.reduce((s, a) => s + a.done, 0) / counted.length : 0, score: counted.length ? counted.reduce((s, a) => s + (a.score ?? a.done), 0) / counted.length : 0 });
    }
    return this.memo.get(key);
  }
  active(day) { return this.topics.filter((p) => p.from <= day); }
  day(day) {
    const key = `#${day}`;
    if (!this.memo.has(key)) { const a = this.active(day).filter((p) => !this.freeOn(p.id, day) && !this.topicOn(p, day).idle && !(p.later && !this.of(p.id).some((t) => this.at(t, day)))); // a topic with only optional tasks that day is left out; a topic whose tasks come as they come only counts on days that have some
      this.memo.set(key, a.length ? Math.min(100, Math.round((a.reduce((s, p) => s + this.topicOn(p, day).score, 0) / a.length) * 100) + (this.bonusOn(day) ? BONUS : 0) + (this.freeWork(day) ? BONUS : 0)) : null); }
    return this.memo.get(key);
  }
  freeWork(day) { return this.tasks.some((t) => this.freeOn(t.topic, day) && this.at(t, day)?.done > 0); }
  bonusOn(day) { return this.tasks.some((t) => { if (!t.saving) return false; const a = this.at(t, day); return !!a && a.done > 0; }); }
  /** still to do that day and worth points */
  /** habits that go with better or worse days. A habit is compared with the score of the OTHER topics, so it can't prove itself, and bedtime with the day after it.
      It takes at least five days on each side, five points apart, and a gap well beyond the usual ups and downs */
  effects(start) {
    const avg = (a) => a.reduce((n, x) => n + x, 0) / a.length;
    const last = plus(this.now, -1); let from = plus(last, -179); if (start > from) from = start; const days = from > last ? [] : range(from, last).filter((d) => this.day(d) != null && Object.keys(this.days[d] || {}).length), out = [];
    const rest = (d, topic) => { const a = this.active(d).filter((p) => p.id !== topic && !this.freeOn(p.id, d) && !this.topicOn(p, d).idle && !(p.later && !this.topicOn(p, d).tasks)); return a.length ? avg(a.map((p) => this.topicOn(p, d).score)) * 100 : null; };
    const spread = (a, m) => a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1), known = new Set(days);
    const weigh = (key, topic, test, next) => {
      const yes = [], no = []; for (const d of days) { const on = test(d), e = next ? plus(d, 1) : d; if (on == null || !known.has(e)) continue; const v = rest(e, topic); if (v != null) (on ? yes : no).push(v); }
      if (yes.length < 5 || no.length < 5) return; const a = avg(yes), b = avg(no), se = Math.sqrt(spread(yes, a) / yes.length + spread(no, b) / no.length); if (Math.abs(a - b) < 5 || Math.abs(a - b) < 2.5 * se) return;
      out.push({ ...key, with: Math.round(a), without: Math.round(b), gap: Math.round(a) - Math.round(b), days: yes.length, others: no.length, next: !!next });
    };
    if (days.length < 14) return { days: days.length, list: [] };
    for (const t of this.tasks) if (t.type === 'rep') weigh({ task: t }, t.topic, (d) => { const a = this.at(t, d); return !a || a.out ? null : t.clock ? (a.at != null ? a.at <= t.clock.full + 60 : a.done >= 1) : a.done >= 1; }, t.clock?.full >= 720);
    const shift = this.tasks.find((t) => t.flex === 'shift'); if (shift) weigh({ key: 'long' }, shift.topic, (d) => ((this.days[d]?.[shift.id] || 0) > 0 ? this.days[d][shift.id] > (shift.hours || 8) : null));
    return { days: days.length, list: out.sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap)).slice(0, 6) };
  }
  /** what nobody answered on a day: not done, not refused, not taken off, nothing written. Work started on is an answer; one-time tasks move on by themselves */
  hanging(day, tonight) {
    return this.tasks.filter((t) => t.type !== 'bill' && this.open(t, day) && !(this.days[day]?.[t.id] > 0) && (t.type !== 'once' || tonight) && !(tonight && t.clock?.full >= 720) && !(t.reach && this.tasks.some((x) => x.limit === 'calories' && this.at(x, day))));
  }
  open(t, day) { const a = this.at(t, day); return !!a && !a.x && !a.out && a.done < 1 && a.at == null; }
  topicPct(p, day) { if (p.from > day) return null; const s = this.topicOn(p, day); return s.idle || (p.later && !s.tasks) || (!s.share && this.freeOn(p.id, day)) ? null : s.share * 100; }
  streak(t) {
    let n = 0;
    for (let d = this.now, i = 0; i < 730; d = plus(d, -1), i++) { const a = this.at(t, d); if (!a || (a.out && !a.x)) continue; if (a.done >= 1) n++; else if (d !== this.now || a.x) break; }
    return n;
  }
  tally(day) { const r = { done: 0, x: 0, open: 0 }; for (const t of this.tasks) { const a = this.at(t, day); if (a && (a.free ? a.done >= 1 : !(a.out && !a.x))) r[a.done >= 1 || (a.score >= 1 && day < this.now) || (a.at != null && a.done > 0) ? 'done' : a.x || a.at != null ? 'x' : 'open']++; } return r; }
  /** lifetime records, and the awards they open */
  records() {
    if (this._records) return this._records;
    const first = this.topics.map((p) => p.from).sort()[0]; let run = 0, longest = 0, full = 0, done = 0;
    if (first) for (const d of range(first < plus(this.now, -730) ? plus(this.now, -730) : first, this.now)) { const p = this.day(d); if (p >= 75) longest = Math.max(longest, ++run); else if (d !== this.now) run = 0; if (p === 100) full++; done += this.tally(d).done; }
    const award = (key, have, need) => ({ key, have: Math.min(have, need), need, open: have >= need });
    return (this._records = { longest, full, done, awards: [award('full1', full, 1), award('green3', longest, 3), award('green7', longest, 7), award('green30', longest, 30), award('full10', full, 10), award('done100', done, 100), award('done500', done, 500), award('done1000', done, 1000)] });
  }
  greenStreak() { let n = 0, d = this.day(this.now) >= 75 ? this.now : plus(this.now, -1); while (this.day(d) >= 75) { n++; d = plus(d, -1); } return n; }

  /** everything the progress page shows; averages stop at yesterday because today isn't over */
  report(length) {
    const { now } = this, from = plus(now, 1 - length), sc = (d) => this.day(d), known = (ds) => ds.filter((d) => sc(d) != null);
    const past = known(range(from, plus(now, -1))), cur = past.length ? past : known([now]), prev = known(range(plus(from, -length), plus(from, -1)));
    const topics = this.active(now).map((p) => ({ p, avg: mean(cur.map((d) => this.topicPct(p, d))), was: mean(prev.map((d) => this.topicPct(p, d))) }));
    const all = range(from, now);
    const tasks = this.tasks.map((t) => {
      const r = { t, on: 0, done: 0, missed: 0, x: 0, sum: 0 };
      for (const d of all) { const a = this.at(t, d); if (!a || (a.out && !a.x)) continue; r.on++; if (a.value > 0) r.sum += a.value; if (a.done >= 1) r.done++; else if (a.x) { r.x++; r.missed++; } else if (d !== now) r.missed++; }
      return r;
    }).filter((r) => r.on);
    const quarter = known(range(plus(now, -90), plus(now, -1)));
    return {
      from, prev, days: past.length, avg: mean(cur.map(sc)), was: mean(prev.map(sc)), best: [...cur].sort((a, b) => sc(b) - sc(a))[0], green: cur.filter((d) => sc(d) >= 75).length,
      finished: this.tasks.filter((t) => isFinished(t) && lastRun(t).to >= from).length, topics, tasks,
      gains: topics.filter((r) => r.avg != null && r.avg < 100).map((r) => ({ ...r, gain: Math.round((100 - r.avg) / topics.length) })).sort((a, b) => b.gain - a.gain).slice(0, 3),
      done: all.reduce((n, d) => n + this.tally(d).done, 0),
      matrix: this.active(now).map((p) => ({ p, days: [0, 1, 2, 3, 4, 5, 6].map((w) => mean(quarter.filter((d) => weekday(d) === w).map((d) => this.topicPct(p, d)))) })),
      weekdays: [0, 1, 2, 3, 4, 5, 6].map((w) => mean(quarter.filter((d) => weekday(d) === w).map(sc))),
    };
  }
}

/* ---- changes: each returns the new task, never edits the old one ---- */
export const planToday = (t, now) => ({ ...t, runs: [...(t.runs || []).filter((r) => r.from !== now), { from: now, to: null, end: null }] });
export const sendBack = (t, now) => { const r = lastRun(t), rest = t.runs.slice(0, -1); return { ...t, runs: r.from === now ? rest : [...rest, { ...r, to: plus(now, -1), end: 'back' }] }; };
export const endRun = (t, day, end) => ({ ...t, runs: [...t.runs.slice(0, -1), { from: lastRun(t).from, to: end ? day : null, end }] });
export const reschedule = (t, entry) => [...(t?.sched || []).filter((s) => s.from < entry.from), entry];
