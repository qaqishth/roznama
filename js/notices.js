// What the bell shows: things that don't come every day. Worked out from the data each time, so nothing has to be scheduled.
// No DOM here. A notice leaves by itself once its thing is done; it can also be put away by hand.
import { plus, range, toDate, weekday, weekStart } from './dates.js?v=6682aaafd3';
import { billDue, dueOn, lastRun } from './score.js?v=6682aaafd3';
/** the last time a reminder came round: a weekday, or a day of the month */
export function lastTime(r, day) {
  if (r.every === 'week') { let d = day; while (weekday(d) !== r.day) d = plus(d, -1); return d; }
  const last = (y, m) => new Date(y, m + 1, 0).getDate(), d = toDate(day), at = (y, m) => { const x = new Date(y, m, Math.min(r.dom, last(y, m)), 12); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const now = at(d.getFullYear(), d.getMonth()); return now <= day ? now : at(d.getFullYear(), d.getMonth() - 1);
}
/** the hour that asks about what is still open today */
export const EVENING = 21;
export function notices(life, book, prefs = {}, hour = new Date().getHours()) {
  const day = life.now, out = [], add = (x) => { if (!prefs.hid?.[x.id]) out.push(x); }; if (life.base > day) return out;
  const last = plus(day, -1), late = last >= (life.s.plans?.start?.day || '0') ? book.hanging(last).length : 0, left = late || (hour >= EVENING ? book.hanging(day, true).length : 0);
  if (left) add({ id: `left-${late ? last : day}`, key: 'left', icon: 'hourglass', n: left, late: !!late, act: 'end-open' });
  const topic = (id) => book.topics.find((p) => p.id === id), started = life.s.plans?.start?.day || '0';
  if (life.health()) { const friday = weekStart(day), last = life.weights().at(-1)?.id || '0'; if (friday > started && last < friday) add({ id: `kg-${friday}`, key: 'weigh', icon: 'sport', act: 'weigh' }); }
  if (life.sizes().length && plus(life.sizes().at(-1).id, 30) <= day) add({ id: `cm-${life.sizes().at(-1).id}`, key: 'sizes', icon: 'heart', act: 'sizes' });
  const bills = book.tasks.filter((x) => x.type === 'bill' && !x.saving).map((x) => { const a = book.at(x, day), due = x.grace && !a && billDue(x, day, 0); return [x, due && !x.paid?.[due] ? { bill: due, late: true } : a]; }).filter(([, a]) => a && !a.done), groups = {};
  for (const [x, a] of bills) (groups[x.group || x.id] ||= []).push([x, a]);
  for (const [k, l] of Object.entries(groups)) add({ id: `b-${k}-${l[0][1].bill}`, key: 'bill', icon: 'money', one: l.length === 1 ? l[0][0].title : null, sum: l.reduce((a, [x]) => a + x.amount, 0), due: l[0][1].bill, late: l[0][1].late, act: 'pay-bill', task: l[0][0].id });
  for (const x of book.tasks) {
    const p = topic(x.topic); if (!p) continue;
    if (x.type === 'rep') { const s = dueOn(x, day); if (!s || s.unit || x.limit || x.reach || x.bonus || !(s.kind === 'month' || (s.kind === 'week' && s.days.length <= 2))) continue; const a = book.at(x, day); if (a && !a.x && a.done < 1) add({ id: `t-${x.id}-${day}`, key: 'task', icon: p.icon, title: x.title, topic: p, task: x.id, act: 'notice-done' }); }
    else if (x.type === 'once' && x.due && book.onToday(x) && !lastRun(x).end) add({ id: `o-${x.id}`, key: 'once', icon: p.icon, title: x.title, topic: p, due: x.due, late: x.due < day, task: x.id, act: 'notice-done' });
  }
  const m = life.money(); if (m?.daily && !m.opening && m.started && range(m.start, day).length <= 3) add({ id: `pay-${m.start}`, key: 'payday', icon: 'money', save: life.debt() ? m.save : null, opened: life.debt() ? null : life.purse(book).have, act: 'open-money' });
  if (m?.daily && m.started && !m.opening && !life.debt()) for (const w of life.wishes()) if (w.steps && life.canPay(book, w)) add({ id: `w-${w.id}-${m.start}`, key: 'session', icon: 'star', title: w.name, sum: life.next(w), act: 'open-money' });
  for (const r of life.s.plans?.remind?.list || []) { const at = lastTime(r, day); if (at >= r.from && (r.done || '') < at) add({ id: `r-${r.id}-${at}`, key: 'own', icon: 'star', title: r.title, remind: r.id, act: 'remind-done' }); }
  return out;
}
