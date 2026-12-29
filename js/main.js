import { dec, t, cash, lang, local, setLang, dLong } from './i18n.js?v=8a1df5a795';
import { plus, today } from './dates.js?v=8a1df5a795';
import { Book, band, endRun, isFinished, lastRun, planToday, sendBack } from './score.js?v=8a1df5a795';
import { finish, store } from './setup.js?v=8a1df5a795';
import { actions as guideActions, add as guideAdd, guideView, setOff, tour } from './guide.js?v=8a1df5a795';
import { DAYMAX, Life } from './life.js?v=8a1df5a795';
import { EVENING, notices } from './notices.js?v=8a1df5a795';
import { $, burst, dayIcon, esc, floatUp, glide, icon, logo, roll, toast, tone } from './ui.js?v=8a1df5a795';
import { spell, timerForm, endForm, clockForm, bump, stepsForm, bellForm, lineForm, projItemForm, moneyFlatForm, payForm, sizesForm, wishForm, billForm, bookForm, bulkForm, mealsForm, recapForm, closeDialog, detailsForm, goalForm, logForm, openDialog, planForm, restoreFocus, taskForm, topicForm, weighForm, yearForm } from './forms.js?v=8a1df5a795';
import { newId } from './store.js?v=8a1df5a795';
import { adds, perUnit } from './timer.js?v=8a1df5a795';
import { enableDrag } from './drag.js?v=8a1df5a795';
import { dayView, tick } from './views/day.js?v=8a1df5a795';
import { topicsView } from './views/topics.js?v=8a1df5a795';
import { progressView, tell } from './views/progress.js?v=8a1df5a795';
import { gateView, profileView, tools } from './views/other.js?v=8a1df5a795';

const GATES = ['signin', 'signup', 'forgot', 'sent', 'full', 'confirm'], PAGES = ['today', 'topics', 'progress', 'profile'];
const app = {
  store, page: 'today', gate: 'signin', now: today(), day: today(), length: 7, tab: 'all', room: null, span: 'month', picked: today(), preview: null, mail: '', onRoute() {},
  saveFile(name, text, type = 'text/csv') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  task: (id) => store.tasks[id],
  removeTask(x) { store.drop('tasks', x.id); toast(t.removed(local(x.title)), () => store.put('tasks', x)); },
  removeTopic(p) { const own = this.book.of(p.id); own.forEach((x) => store.drop('tasks', x.id)); store.drop('topics', p.id); toast(t.removed(local(p.name)), () => { store.put('topics', p); own.forEach((x) => store.put('tasks', x)); }); },
  state: (x, next) => setState(x, next), entry: (x) => entry(x),
  /* one payment of something that is paid bit by bit */
  payWish(w, amount) { const next = { ...w, pays: [...(w.pays || []), { day: app.now, amount }] }; store.put('wishes', next); burst(document.querySelector('.shop-c, .pig-c, .world')); toast(t.paidOne(cash(amount), w.name), () => store.put('wishes', w)); },
  /* sheets that stay open while data changes ask for fresh figures */
  notices: () => notices(app.life, app.book, store.prefs),
  refresh() { figures(); }, touch: (id) => { touched = { id, x: 50, y: 50 }; },
  go(to) { if (GATES.includes(to)) this.gate = to; else { this.page = PAGES.includes(to) ? to : 'today'; this.day = this.now; this.span = 'month'; } draw(); scrollTo(0, 0); },
  /* preview strip: open any page in the state it needs */
  jump(to) {
    if (to === 'settings') to = 'profile'; if (to === 'goals') to = 'topics';
    greeted = true; if ($('dialog').open) closeDialog();
    if (to.startsWith('recap-')) { if (!store.user || (store.mode === 'demo' && !store.topics.work)) store.reset(true); this.go('today'); const k = to.slice(6); return recapForm(this, [[k, k === 'year' ? this.now : plus(this.life.period(k, this.now).from, -1)]]); }
    if (GATES.includes(to)) { this.gate = to; this.mail = ''; store.enter(''); draw(); return scrollTo(0, 0); }
    if (to === 'start') { store.reset(false); return this.go('today'); }
    if (!store.user || (store.mode === 'demo' && !store.topics.work)) store.reset(true);
    if (to === 'yesterday') { this.go('today'); this.day = plus(this.now, -1); draw(); } else this.go(to);
  },
};
const nav = () => {
  const p = app.book.day(app.now) ?? 0, n = app.notices().length;
  return `<nav class="nav" aria-label="${t.sections}">${logo(p)}<span class="pct" ${tone(p)} title="${t.dayScore}" aria-label="${t.dayScore} ${p}%"><i></i><b dir="ltr">${p}%</b></span>${tools(store, 'in')}${PAGES.map((k) => `<button type="button" id="nav-${k}" class="to-${k}" data-do="go" data-to="${k}" ${k === app.page ? 'aria-current="page"' : ''} data-tip="${esc(t[k])}">${k === 'today' ? dayIcon(app.now) : icon({ profile: 'user', topics: 'target', progress: 'trend' }[k])}<span>${t[k]}</span></button>`).join('')}<button type="button" id="nav-bell" class="to-bell" data-do="bell" aria-label="${t.nz.title}${n ? `: ${n}` : ''}" data-tip="${t.nz.title}">${icon('bell')}${n ? `<em aria-hidden="true">${n}</em>` : ''}<span>${t.nz.short}</span></button></nav>`;
};
function figures() {
  app.life = new Life(store, app.now);
  app.book = new Book({ topics: store.list('topics').map((p) => ({ ...p, name: local(p.name) })), tasks: store.list('tasks').map((x) => ({ ...x, title: local(x.title) })), days: store.days }, app.now, (kind, day) => app.life.limit(kind, day));
}
let owner = store.who;
let leaf = 0, garden = { day: '', ids: new Set() }, waiting = false, dragging = () => false, touched = null, shares = {};
function draw() {
  if (owner !== store.who) { owner = store.who; tiers = null; known = 0; shares = {}; touched = null; app.day = app.picked = app.now; app.preview = null; $('toast').hidden = true; } // another account: nothing of the last one stays on screen
  setLang(store.prefs.lang); const look = store.prefs.look; if (look === 'system') delete document.documentElement.dataset.look; else document.documentElement.dataset.look = look;
  figures();
  const glow = store.user && app.page === 'today' ? (app.preview ?? app.book.day(app.day) ?? 0) : 0; document.body.classList.toggle('dawn', store.user && app.page === 'today'); document.body.style.setProperty('--day', glow / 100);
  app.onRoute(!store.user ? app.gate : !Object.keys(store.days).length ? 'start' : app.page === 'today' && app.day !== app.now ? 'yesterday' : app.page);
  showTip(null);
  const root = $('app'), active = document.activeElement; if (active?.dataset?.count || dragging()) { waiting = true; return; } waiting = false;
  const focus = active?.id, open = [...root.querySelectorAll('details[open]')].map((x) => x.id), year = $('year-scroll')?.scrollLeft;
  if (!store.user) root.innerHTML = gateView(store.recovering ? 'newpass' : store.stuck ? 'stuck' : store.loading ? 'loading' : app.gate, app.mail, store.online);
  else if (store.prefs.guide) root.innerHTML = `<div class="shell guide-s">${tools(store, 'top')}${guideView(app)}</div>`;
  else {
    const body = { today: () => dayView(app.book, app.life, app.day, app.preview), topics: () => topicsView(app.book, app.life, app.span), progress: () => progressView(app.book, app.life, app), profile: () => profileView(store, app.book, app.life) }[app.page]();
    root.innerHTML = `<div class="shell">${tools(store, 'top')}${nav()}<main id="main" class="p-${app.page}">${body}</main></div>`;
    root.querySelector('.tabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    const y = $('year-scroll'); if (y) y.scrollLeft = year ?? (lang === 'ar' ? -1e5 : 1e5);
    if (leaf) { root.querySelector('.cover')?.classList.toggle('turned', leaf > 0); leaf = 0; }
  }
  const alive = [...root.querySelectorAll('.p-today .life')], seen = garden; if (seen.day === app.day) alive.forEach((e) => { if (!seen.ids.has(e.dataset.life)) e.classList.add('born'); }); garden = { day: app.page === 'today' ? app.day : seen.day, ids: app.page === 'today' ? new Set(alive.map((e) => e.dataset.life)) : seen.ids };
  glide(root); roll(root.querySelector('.p-today .score'), 'score'); tick();
  if (store.user && !store.prefs.guide && app.page === 'today') celebrate(root);
  if (store.user && !store.prefs.guide) { awards(); if (store.prefs.tour == null) { greet(); evening(); } } tour(app);
  open.forEach((id) => { if ($(id)) $(id).open = true; }); if (focus && document.activeElement?.id !== focus) $(focus)?.focus({ preventScroll: true });
}
/* the card that was just tapped fills from the finger; a topic or a day that just became complete throws petals */
function celebrate(root) {
  const now = Object.fromEntries(app.book.active(app.day).map((p) => [`${app.day}|${p.id}`, app.book.topicOn(p, app.day).share])), hit = touched; touched = null;
  if (hit) {
    const tile = $(`c-${hit.id}`)?.closest('.tile'); if (tile) { tile.style.setProperty('--x', `${hit.x}%`); tile.style.setProperty('--y', `${hit.y}%`); tile.classList.add('just'); }
    const done = Object.keys(now).find((k) => now[k] >= 1 && shares[k] < 1);
    if (done) { const p = store.topics[done.split('|')[1]], full = app.book.day(app.day) === 100; burst(full ? root.querySelector('.world') : $(`panel-${p.id}`), full); toast(full ? t.dayDone : t.topicDone(local(p.name))); }
  }
  shares = now;
}
/* the first visit after Thursday, a month's end or a year's end opens with its recap */
let greeted = false;
function greet() {
  if (greeted || $('dialog').open || app.page !== 'today') return; greeted = true;
  const queue = app.life.waiting(store.prefs.seen); if (queue.length) setTimeout(() => { if (!$('dialog').open && store.user) recapForm(app, queue, ([k, end]) => { if ((store.prefs.seen?.[k] || '') < end) store.setPref('seen', { ...store.prefs.seen, [k]: end }); }); }, 500);
}
let tiers = null, known = 0;
function awards() {
  const size = Object.keys(store.days).length; if (Math.abs(size - known) > 1) tiers = null; known = size; // another account's data was loaded // a medal that just moved up a step gets its moment
  const now = Object.fromEntries(app.life.medals(app.book).map((m) => [m.key, m.tier])), up = tiers && Object.keys(now).find((k) => now[k] === tiers[k] + 1);
  if (up) { burst(document.querySelector('.world, .lead, .page'), true); toast(t.won(t.tier[now[up]], t.medal[up])); } tiers = now;
}
let queued; const later = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(draw); };
store.subscribe(later);

/* tasks filled by their own sheet; returns true when one opened */
function entry(x) {
  if (x.limit === 'spend') return (app.life.money(app.day) ? logForm(app, x) : planForm(app, 'money')), true;
  if (x.limit || x.reach) return (app.life.health(app.day) ? mealsForm(app) : planForm(app, 'health')), true;
  return false;
}
function setState(x, next) {
  const a = app.book.at(x, app.day);
  if (x.type === 'bill') { const paid = { ...x.paid }; if (next === 'done') paid[a.bill] = { day: app.day, amount: x.amount }; else delete paid[a.bill]; if (!x.group) return store.put('tasks', { ...x, paid });
    // bills that are paid together are marked together, each with its own amount
    return store.putAll('tasks', store.list('tasks').filter((b) => b.type === 'bill' && b.group === x.group).map((b) => { const own = { ...b.paid }, due = app.book.at(b, app.day)?.bill ?? a.bill; if (next === 'done') own[due] = { day: app.day, amount: b.amount }; else delete own[due]; return { ...b, paid: own }; })); }
  if (x.type === 'rep') return mark(x.id, next === 'x' ? -1 : next === 'open' ? (x.limit ? null : 0) : a.plan.unit && a.plan.target ? a.plan.target : 1);
  if (a.run !== lastRun(x)) return; store.put('tasks', endRun(x, app.day, next === 'open' ? null : next));
}
/* pages also move the book being read */
function mark(id, v) { if (id === 'pages') { const moved = app.life.allot(app.day, Math.max(0, v || 0)); if (moved.length) store.putAll('reads', moved); } store.mark(app.day, id, v); }
const setCount = (id, v) => { const work = app.task(id)?.flex === 'shift'; if (work && v > DAYMAX) { toast(t.dayMax(DAYMAX)); draw(); } mark(id, Math.max(0, (work ? Math.min(DAYMAX, Math.round(v * 4) / 4) : Math.round(v)) || 0)); };
/* the timer: its start is kept with the plans, so it runs on every device; each finished stretch is written on the day it began */
function timing(what, x, r) {
  const runs = { ...store.plans.timers?.runs }, keep = () => store.put('plans', { ...store.plans.timers, id: 'timers', runs }), was = (day) => Math.max(0, store.days[day]?.[x.id] || 0), key = `log:${x.id}`, work = x.flex === 'shift';
  const put = (day, v) => { const fine = Math.max(0, Math.round((work ? Math.min(DAYMAX, v) : v) * 100) / 100); if (day === app.day) mark(x.id, fine); else store.mark(day, x.id, fine); };
  if (what === 'run') { runs[x.id] = { day: r.day, start: r.start }; return keep(); } if (what === 'drop') { delete runs[x.id]; return keep(); }
  if (what === 'undo') { const log = store.days[r.day]?.[key] || [], one = log[r.i]; if (!one) return; store.mark(r.day, key, log.filter((_, i) => i !== r.i)); return put(r.day, was(r.day) - adds(one[1] - one[0], perUnit(x))); }
  if (runs[x.id]) { delete runs[x.id]; keep(); } const v = adds(r.end - r.start, perUnit(x)); if (!v) return toast(t.tm.short);
  if (work && was(r.day) + v > DAYMAX) toast(t.dayMax(DAYMAX)); else toast(r.day === app.now ? t.tm.added(spell(r.end - r.start)) : t.tm.addedOn(spell(r.end - r.start), r.day === plus(app.now, -1) ? t.tm.yesterday : dLong(r.day)));
  app.touch(x.id); store.mark(r.day, key, [...(store.days[r.day]?.[key] || []), [r.start, r.end]]); put(r.day, was(r.day) + v);
}
/* going to bed and getting up: pressed near the hour it writes the time of the press; any other time it asks */
function setClock(x, day, at) { app.touch(x.id); store.mark(day, x.id, at); }
function clockNow(x) {
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), night = x.clock.full >= 720; if (app.day !== app.now) return false;
  if (night && m < 300) { const y = plus(app.now, -1), a = app.book.at(x, y); if (!a || a.x || a.at != null || a.done >= 1) return false; setClock(x, y, m + 1440); toast(t.lastNight); return true; } // after midnight it is still last night
  if (night ? m < 1200 : m < 180 || m > x.clock.zero + 60) return false; setClock(x, app.day, m); return true;
}
/* spending from the card itself: the amounts underneath follow the new total */
function setSpend(v, typed) { const day = app.day, total = Math.max(0, Math.round((v || 0) * 1000) / 1000), { put, gone } = app.life.respend(day, total, `q-${day}`); put.forEach((e) => store.put('expenses', e)); gone.forEach((id) => store.drop('expenses', id)); app.touch('spend'); store.mark(day, 'spend', total || (typed ? 0 : null)); }
/* the answers given at the end of the day; each is written on the day it was asked about */
function answer(day, what, list, v) {
  const was = app.day; app.day = day;
  for (const x of list) {
    if (what === 'food') { app.day = day; mealsForm(app); $('dialog').addEventListener('close', () => setTimeout(() => { app.day = was; draw(); if (!$('dialog').open) endForm(app, day, answer); }, 0), { once: true }); return; }
    if (what === 'yes') setState(x, 'done'); else if (what === 'off') store.mark(day, `off:${x.id}`, 1); else if (what === 'zero') setSpend(0, true); else if (what === 'time') store.mark(day, x.id, v);
    else if (what === 'value') (x.limit === 'spend' ? setSpend(v, true) : setCount(x.id, v));
    else if (what === 'drop') app.removeTask(x); else if (x.type === 'once') store.put('tasks', planToday(sendBack(x, app.now), plus(app.now, 1)));
    else { store.mark(day, x.id, -1); if (x.limit === 'calories') store.list('tasks').filter((q) => q.reach && app.book.at(q, day) && !(app.life.value(q.id, day) > 0)).forEach((q) => store.mark(day, q.id, -1)); }
  }
  app.day = was; app.refresh(); draw();
}
/* asked once in the evening about today, and once the next morning about yesterday; the bell keeps the way back */
const asked = (k) => { try { if (localStorage.getItem('roznama-end') === k) return true; localStorage.setItem('roznama-end', k); } catch { /* asked again next time */ } return false; };
const unsettled = () => { const last = plus(app.now, -1); return last >= (store.plans.start?.day || '0') && app.book.hanging(last).length ? last : new Date().getHours() >= EVENING && app.book.hanging(app.now, true).length ? app.now : null; };
let ending;
function evening() {
  clearTimeout(ending); if (!unsettled()) return;
  ending = setTimeout(() => { const day = store.user && !store.prefs.guide && !$('dialog').open && app.page === 'today' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) ? unsettled() : null; if (day && !asked(`${day}-${day === app.now ? 'night' : 'morning'}`)) endForm(app, day, answer); }, store.online ? 2500 : 700);
}
const ROOMS = { read: 'read', food: 'body', sport: 'body', money: 'money' };
function download() {
  const cell = (v) => `"${String(v ?? '').replace(/^[=+@-](?!\d)/, "'$&").replace(/"/g, '""')}"`, name = (x) => local(store.topics[x.topic]?.name), rows = [[t.today, t.topic, t.task, t.cTotal]];
  for (const [d, v] of Object.entries(store.days).sort()) for (const [id, n] of Object.entries(v)) if (store.tasks[id] && n) rows.push([d, name(store.tasks[id]), local(store.tasks[id].title), n < 0 ? 'X' : n]);
  for (const x of store.list('tasks')) if (x.type === 'once') rows.push([lastRun(x)?.to || '', name(x), local(x.title), t.state[isFinished(x) ? 'done' : 'open']]);
  for (const x of store.list('tasks')) if (x.type === 'bill') for (const y of Object.values(x.paid || {})) rows.push([y.day, name(x), local(x.title), y.amount]);
  for (const f of store.list('foods')) rows.push([f.day, t.meals, f.name, f.kcal]);
  app.saveFile('roznama.csv', `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`);
}
const actions = {
  go: (e) => app.go(e.dataset.to), day: (e) => { const d = plus(app.day, +e.dataset.by); if (d <= app.now) app.day = d; app.preview = null; draw(); },
  tap: (e, ev) => {
    const x = app.task(e.dataset.id), a = app.book.at(x, app.day), next = a.x || a.done >= 1 ? 'open' : 'done', r = e.getBoundingClientRect(), key = !ev.clientX && !ev.clientY;
    if (x.clock && !a.x) return a.at == null && a.done < 1 && clockNow(x) ? undefined : clockForm(app, x, setClock);
    if ((x.limit || x.reach) && !a.x && entry(x)) return;
    if (next === 'done') { touched = { id: x.id, x: key ? 50 : ((ev.clientX - r.left) / r.width) * 100, y: key ? 50 : ((ev.clientY - r.top) / r.height) * 100 }; navigator.vibrate?.(12); }
    setState(x, next);
  },
  x: (e) => { const x = app.task(e.dataset.id); setState(x, app.book.at(x, app.day).x ? 'open' : 'x'); }, turn: (e) => { app.day = app.now; const r = e.getBoundingClientRect(), by = +e.dataset.by; if (by > 0) floatUp(r.left + r.width / 2, r.top, `+${by}`); leaf = by; setCount('pages', app.life.value('pages', app.now) + +e.dataset.by); }, room: (e) => { app.room = e.dataset.id; app.tab = ROOMS[e.dataset.id] || 'room'; app.go('progress'); }, 'year-books': () => yearForm(app), step: (e) => { touched = { id: e.dataset.id, x: 50, y: 100 }; const by = +e.dataset.by, r = e.getBoundingClientRect(); if (by > 0) floatUp(r.left + r.width / 2, r.top, `+${by}`); e.dataset.id === 'spend' ? setSpend(Math.max(0, app.life.value('spend', app.day)) + by) : setCount(e.dataset.id, app.life.value(e.dataset.id, app.day) + by); },
  'to-today': (e) => store.put('tasks', planToday(app.task(e.dataset.id), app.now)),
  'new-task': (e) => taskForm(app, null, e.dataset.topic, !!e.dataset.now), 'edit-task': (e) => taskForm(app, app.task(e.dataset.id)), 'remove-task': (e) => app.removeTask(app.task(e.dataset.id)),
  'new-topic': () => topicForm(app), 'edit-topic': (e) => topicForm(app, store.topics[e.dataset.id]), 'remove-topic': (e) => app.removeTopic(store.topics[e.dataset.id]),
  details: (e) => detailsForm(app, app.task(e.dataset.id)), log: (e) => { app.day = app.now; entry(app.task(e.dataset.id)); }, bill: (e) => billForm(app, e.dataset.id), 'pay-bill': (e) => { const x = app.task(e.dataset.id), a = app.book.at(x, app.now); app.day = app.now; if (a) setState(x, a.done ? 'open' : 'done'); if (e.dataset.bell) { app.refresh(); bellForm(app); } }, recap: (e) => recapForm(app, [[e.dataset.kind, e.dataset.day]]), plan: (e) => planForm(app, e.dataset.kind), book: (e) => bookForm(app, e.dataset.id), weigh: () => weighForm(app), line: () => lineForm(app), bell: () => bellForm(app),
  'notice-hide': (e) => { const old = Object.entries(store.prefs.hid || {}).slice(-80); store.setPref('hid', { ...Object.fromEntries(old), [e.dataset.key]: 1 }); bellForm(app); },
  'end-open': () => { const day = unsettled(); if (day) endForm(app, day, answer); }, 'notice-done': (e) => { app.day = app.now; setState(app.task(e.dataset.id), 'done'); app.refresh(); bellForm(app); }, 'open-money': () => { closeDialog(); app.page = 'progress'; app.tab = 'money'; draw(); scrollTo(0, 0); },
  'remind-done': (e) => { const p = store.plans.remind; store.put('plans', { ...p, list: p.list.map((r) => (r.id === e.dataset.id ? { ...r, done: app.now } : r)) }); app.refresh(); bellForm(app); }, 'remind-drop': (e) => { const p = store.plans.remind; store.put('plans', { ...p, list: p.list.filter((r) => r.id !== e.dataset.id) }); app.refresh(); bellForm(app); }, 'proj-item': (e) => projItemForm(app, +e.dataset.i, +e.dataset.item, +e.dataset.got), 'new-goal': () => goalForm(app), 'edit-goal': (e) => goalForm(app, e.dataset.id), tab: (e) => { app.tab = e.dataset.tab; draw(); },
  'edit-wish': (e) => wishForm(app, e.dataset.id),
  sizes: () => sizesForm(app), pay: (e) => { const w = store.wishes[e.dataset.id], n = app.life.next(w); if (w.debt || w.rest || w.step) return payForm(app, w); if (!app.life.canPay(app.book, w)) return; app.payWish(w, n, e); },
  buy: (e) => { const w = store.wishes[e.dataset.id]; if (w.price > app.life.purse(app.book).have) return; const r = e.getBoundingClientRect(); floatUp(r.left + r.width / 2, r.top, `-${w.price}`); store.put('wishes', { ...w, bought: { day: app.now, amount: w.price } }); burst(document.querySelector('.shop-c')); toast(t.boughtDone(w.name), () => store.put('wishes', w)); },
  'drop-wish': (e) => { const w = store.wishes[e.dataset.id]; store.drop('wishes', w.id); toast(t.removed(w.name), () => store.put('wishes', w)); },
  /* the week was finished in more or less time than planned: the place jumps to the next one */
  'week-done': () => { const p = app.life.project(), road = app.life.roadmap(), day = app.now < p.from ? p.from : app.now, w = road.find((x) => x.pct < 100); if (!w) return; const have = app.life.worked(plus(app.now, 1)), next = { ...p, skip: (p.skip || 0) + w.stop - have }; store.put('plans', next); burst(document.querySelector('.bento .card')); toast(t.weekDoneToast, () => store.put('plans', p)); },
  bulk: () => bulkForm(app), close: closeDialog, span: (e) => { app.span = e.dataset.span; draw(); }, length: (e) => { app.length = +e.dataset.n; draw(); }, 'open-day': () => { app.page = 'today'; app.day = app.picked; draw(); scrollTo(0, 0); },
  timer: (e) => timerForm(app, app.task(e.dataset.id), timing), 'timer-stop': (e) => { const x = app.task(e.dataset.id), r = store.plans.timers?.runs?.[x.id]; if (!r) return; const end = Date.now(); if (end - r.start > 432e5) return timerForm(app, x, timing, true); timing('add', x, { ...r, end }); },
  gal: (e) => { const [y, m] = (app.month || app.now.slice(0, 7)).split('-').map(Number), d = new Date(y, m - 1 + +e.dataset.by, 1); app.month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; draw(); },
  'pray-place': () => { const no = () => toast(t.prayPlaceNo); if (!navigator.geolocation) return no(); navigator.geolocation.getCurrentPosition((p) => { store.setPref('place', { lat: Math.round(p.coords.latitude * 100) / 100, lng: Math.round(p.coords.longitude * 100) / 100 }); toast(t.prayPlaceOk); }, no, { timeout: 15000, maximumAge: 864e5 }); }, // to about a kilometre, all a prayer time needs
  column: (e) => showColumn(e), open: (e) => { app.page = 'today'; app.day = e.dataset.day; app.preview = null; draw(); scrollTo(0, 0); }, jump: (e, ev) => { ev.preventDefault(); $(`panel-${e.dataset.id}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); }, download, 'set-look': (e) => store.setPref('look', e.dataset.lookTo), cup: (e, ev) => { const x = app.task(e.dataset.id), a = app.book.at(x, app.day), r = e.getBoundingClientRect(); touched = { id: x.id, x: 50, y: 50 }; navigator.vibrate?.(12); floatUp(r.left + r.width / 2, r.top + 14, '+1'); setCount(x.id, Math.max(0, a.value) + 1); }, 'set-lang': (e) => store.setPref('lang', e.dataset.lang), 'sign-out': async () => { app.gate = 'signin'; await store.signOut(); }, retry: () => store.retry(), backup: () => { app.saveFile(`roznama-${app.now}.json`, JSON.stringify(store.backup()), 'application/json'); }, restore: () => $('restore-file').click(), 'restore-yes': () => { const d = app.restoring; app.restoring = null; closeDialog(); toast(store.restore(d) ? t.restored : t.restoreBad); },
  'steps-go': () => stepsForm(store), copy: async (e) => { const i = $(e.dataset.for); try { await navigator.clipboard.writeText(i.value); } catch { i.select(); document.execCommand('copy'); } e.textContent = t.copied; setTimeout(() => { e.textContent = t.copy; }, 1800); },
  bump: (e) => bump(e.dataset.for, +e.dataset.by),
  'ask-delete': () => openDialog(`<h2>${t.deleteAsk}</h2><p>${t.deleteText}</p><div class="actions"><button type="button" class="danger solid" data-do="delete-account">${t.deleteYes}</button><button type="button" class="line" data-do="close" data-first>${t.cancel}</button></div>`, t.deleteAsk),
  'delete-account': async () => { closeDialog(); app.gate = 'signup'; const r = await store.deleteAccount(); if (r?.error) toast(t.fault[r.error] || t.fault.other); },
  'show-pass': (e) => { const i = $(e.dataset.for), on = i.type === 'password'; i.type = on ? 'text' : 'password'; e.textContent = on ? t.hidePass : t.showPass; },
};
Object.assign(actions, guideActions(app, newId));
function showColumn(e) { const box = e.parentElement; box.querySelector('.on')?.classList.remove('on'); e.classList.add('on'); (box.dataset.tells ? $(box.dataset.tells) : box.nextElementSibling).textContent = e.dataset.tell; }
document.addEventListener('click', (e) => {
  const cell = e.target.closest('[data-d]'); if (cell) { app.picked = cell.dataset.d; $('year').querySelector('.on')?.classList.remove('on'); cell.classList.add('on'); $('year-tell').firstElementChild.textContent = tell(dLong(app.picked), app.book.day(app.picked)); return; }
  const b = e.target.closest('[data-do]'); if (b) actions[b.dataset.do]?.(b, e); else if (e.target === $('dialog')) closeDialog();
});
/* one small label for every cell, dot, wing and bar: on hover, on focus and on a tap */
const wash = document.createElement('div'); wash.className = 'wash'; wash.innerHTML = '<i></i><i></i><i></i><i></i>'; document.body.prepend(wash);
const tipBox = document.createElement('div'); tipBox.className = 'tip'; tipBox.hidden = true; document.body.append(tipBox); let tipTimer;
function showTip(el, stay) {
  const rail = el?.closest?.('.nav'); if (rail && innerWidth < 960) el = null;
  const text = el?.dataset?.tip || el?.getAttribute?.('data-tell'); clearTimeout(tipTimer); if (!text) { tipBox.hidden = true; return; }
  const host = el.closest('dialog') || document.body; if (tipBox.parentNode !== host) host.append(tipBox); tipBox.textContent = text; tipBox.hidden = false;
  const r = el.getBoundingClientRect(), b = tipBox.getBoundingClientRect(), top = r.top - b.height - 7; tipBox.style.left = `${Math.max(6, Math.min(innerWidth - b.width - 6, r.left + r.width / 2 - b.width / 2))}px`; tipBox.style.top = `${top < 4 ? r.bottom + 7 : top}px`; if (rail) { tipBox.style.top = `${r.top + r.height / 2 - b.height / 2}px`; tipBox.style.left = `${document.documentElement.dir === 'rtl' ? r.left - b.width - 8 : r.right + 8}px`; } if (stay) tipTimer = setTimeout(() => { tipBox.hidden = true; }, stay);
}
const tipOf = (e) => e.target.closest?.('[data-tip],[data-tell]');
document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') showTip(tipOf(e)); });
document.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') showTip(tipOf(e), 2200); });
document.addEventListener('focusin', (e) => { if (e.target.matches?.(':focus-visible')) showTip(tipOf(e)); }); document.addEventListener('focusout', () => showTip(null)); addEventListener('scroll', () => showTip(null), { passive: true, capture: true });
document.addEventListener('pointerover', (e) => { const c = e.pointerType === 'mouse' && e.target.closest('[data-do=column]'); if (c) showColumn(c); });
document.addEventListener('change', (e) => { const el = e.target; if (el.dataset.goff) setOff(app, +el.dataset.goff, el.checked); else if (el.dataset.count) el.dataset.count === 'spend' ? setSpend(dec(el.value, true), true) : setCount(el.dataset.count, dec(el.value)); else if (el.id === 'my-name') { if (store.prefs.guide) store.prefs = { ...store.prefs, name: el.value.trim() }; else store.setPref('name', el.value.trim()); } // in the guide it is saved with the next step, so a press right after typing isn't lost
 else if (el.id === 'restore-file' && el.files[0]) { const file = el.files[0]; el.value = ''; (file.size > 2e7 ? Promise.reject() : file.text()).then((x) => { const d = JSON.parse(x); if (d?.app !== 'roznama') throw 0; app.restoring = d; openDialog(`<h2>${t.restoreAsk}</h2><p>${t.restoreText(dLong(d.at.slice(0, 10)))}</p><div class="actions"><button type="button" class="main" data-do="restore-yes" data-first>${t.restoreYes}</button><button type="button" class="line" data-do="close">${t.cancel}</button></div>`, t.restoreAsk); }).catch(() => toast(t.restoreBad)); } });
document.addEventListener('focusout', (e) => { if (e.target.dataset?.count && waiting) setTimeout(later, 0); });
document.addEventListener('submit', async (e) => {
  if (e.target.classList.contains('own-g')) { e.preventDefault(); return guideAdd(app, e.target, newId); }
  if (e.target.id !== 'gate') return; e.preventDefault(); const page = e.target.dataset.page, email = $('email')?.value.trim() || '', pass = $('password');
  const bad = (id, text) => { const h = $(`${id}-e`); h.textContent = text; h.classList.add('error'); $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); };
  if ($('email') && !/^\S+@\S+\.\S+$/.test(email)) return bad('email', t.needEmail); if (pass && pass.value.length < 8) return bad('password', t.needPass);
  if (email) app.mail = email; const button = e.target.querySelector('.main'); if (button.disabled) return; button.disabled = true; app.day = app.now; if (page !== 'forgot') app.page = 'today';
  let r; try { r = page === 'forgot' ? await store.sendReset(email) : page === 'newpass' ? await store.newPassword(pass.value) : await store[page === 'signup' ? 'signUp' : 'signIn'](email, pass.value); } catch { r = { error: 'other' }; }
  if (button.isConnected) button.disabled = false;
  if (r?.go || (page === 'forgot' && !r?.error)) return app.go(r?.go || 'sent'); if (r?.error === 'confirm') return app.go('confirm');
  if (r?.error) return bad(pass ? 'password' : 'email', t.fault[r.error] || t.fault.other); scrollTo(0, 0);
});
document.addEventListener('input', (e) => { const err = e.target.closest('dialog') && $('form-error'); if (err?.textContent) { err.textContent = ''; $('dialog').querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); } const h = $(`${e.target.id}-e`); if (h?.classList.contains('error')) { h.classList.remove('error'); h.textContent = h.dataset.hint; e.target.removeAttribute('aria-invalid'); } });
$('dialog').addEventListener('close', restoreFocus);
dragging = enableDrag($('app'), { find: app.task, isToday: (x) => app.book.onToday(x), drop: (x, to) => store.put('tasks', to === 'today' ? planToday(x, app.now) : sendBack(x, app.now)), onEnd: () => waiting && later() });
setInterval(tick, 1000);
let quiet = false, hour = new Date().getHours(); setInterval(() => { const q = app.life?.idle(), h = new Date().getHours(); if (q !== quiet || h !== hour) { quiet = q; hour = h; later(); } }, 30000);
setInterval(() => { const d = today(); if (d !== app.now) { if (app.day === app.now) app.day = d; app.now = d; later(); } }, 20000);
draw();
finish(app);
