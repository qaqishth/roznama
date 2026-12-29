// The three dialogs: task, topic, and adding a whole list from text.
import { finds, guess, LINES, LINE_GROUPS } from './icons.js?v=8a1df5a795';
import { clockText, dec, t, cash, dLong, dMonth, dShort, local, num } from './i18n.js?v=8a1df5a795';
import { plus, range, toDate, weekday } from './dates.js?v=8a1df5a795';
import { $, badge, bloom, esc, WEEK_TINT, icon, ICONS, iconButton, heatKey, ring, tip, toast, tintOf, TINTS, tone, hue } from './ui.js?v=8a1df5a795';
import { sample, world } from './world.js?v=8a1df5a795';
import { CATEGORIES } from './core.js?v=8a1df5a795';
import { NUTRIENTS, CM, healthPlan, LOWEST, lowestWeight } from './life.js?v=8a1df5a795';
import { newId } from './store.js?v=8a1df5a795';
import { band, isFinished, isLive, lastRun, planToday, reschedule, scheduleOn, sendBack } from './score.js?v=8a1df5a795';
import { elapsed, stretch } from './timer.js?v=8a1df5a795';
import { norm, parseBulk } from './bulk.js?v=8a1df5a795';
import { describe } from './views/topics.js?v=8a1df5a795';

let opener;
export function openDialog(html, label) {
  const d = $('dialog'); if (!d.open) opener = document.activeElement?.id;
  d.setAttribute('aria-label', label); d.innerHTML = html; if (!d.open) d.showModal();
  d.querySelector('[data-first]')?.focus({ preventScroll: true });
}
export function closeDialog() { $('dialog').close(); }
export function restoreFocus() { $(opener)?.focus(); }
const buttons = (more = '', save = t.save) => `<div class="actions"><button class="main" id="save">${save}</button><button type="button" class="line" data-do="close">${t.cancel}</button>${more}</div>`;
const fail = (id, text) => { const e = $('form-error'); e.textContent = text; $(id)?.setAttribute('aria-invalid', 'true'); $(id)?.focus(); };
const lastPlan = (x) => [...(x?.sched || [])].filter((s) => s.kind !== 'none').pop();

/* every picture there is, in groups and with a search; a task left on `auto` takes the one that fits its title */
const iconPicker = (now, topic) => { const one = (k, art) => `<label data-k="${k}"><input type="radio" name="icon" value="${k}" ${k === (now || '') ? 'checked' : ''} aria-label="${k || t.iconAuto}"><span>${art}</span></label>`; return `<details class="pick-i" ${topic ? '' : ''}><summary><span class="now-i" id="now-i"></span><b>${t.icon}</b><small>${t.iconPick}</small></summary><input id="icon-q" type="search" dir="auto" autocomplete="off" placeholder="${t.iconFind}" aria-label="${t.iconFind}"><div class="icon-box">${topic ? `<div class="icons">${ICONS.map((k) => one(k, badge(k, 100))).join('')}</div>` : `<div class="icons auto-i">${one('', `<b>${t.iconAuto}</b>`)}</div>`}${LINE_GROUPS.map(([g, list]) => `<section><h4>${esc(local(g))}</h4><div class="icons">${list.map((k) => one(k, icon(k))).join('')}</div></section>`).join('')}<p class="muted" id="icon-none" hidden>${t.iconNone}</p></div></details>`; };
function liveIcons(titleId, topic) {
  const f = $('form'), show = () => { const k = f.querySelector('[name=icon]:checked')?.value || guess($(titleId).value) || (topic ? 'star' : 'circle-check'); $('now-i').innerHTML = ICONS.includes(k) ? badge(k, 100) : icon(k); };
  f.addEventListener('change', (e) => { if (e.target.name === 'icon') show(); }); $(titleId).addEventListener('input', show); show();
  $('icon-q').oninput = (e) => { e.stopPropagation(); const q = $('icon-q').value; let n = 0; f.querySelectorAll('.icon-box [data-k]').forEach((l) => { const k = l.dataset.k, ok = !q.trim() || (!!LINES[k] && finds(k, q)); l.hidden = !ok; n += ok; }); f.querySelectorAll('.icon-box section').forEach((x) => { x.hidden = !x.querySelector('[data-k]:not([hidden])'); }); $('icon-none').hidden = n > 0; };
  $('icon-q').onkeydown = (e) => { if (e.key === 'Enter') e.preventDefault(); };
}
export function taskForm(app, task, topicId, forToday) {
  const { store, book } = app, s = (task?.type === 'rep' && lastPlan(task)) || {}, kind = task?.type === 'rep' ? s.kind : 'once', on = (c) => (c ? 'checked' : ''), onDay = task && book.onToday(task) && !lastRun(task).end;
  const kinds = [['once', t.once], ['day', t.daily], ['week', t.weekly], ['month', t.monthlyShort]];
  openDialog(`<form id="form" novalidate><h2>${task ? t.editTask : t.newTask}</h2>
    <div class="field"><label for="title">${t.task}</label><input id="title" maxlength="120" autocomplete="off" dir="auto" data-first value="${esc(local(task?.title))}"></div>
    <div class="field"><label for="note">${t.note}</label><textarea id="note" rows="2" maxlength="400" dir="auto" placeholder="${t.noteEx}">${esc(local(task?.note))}</textarea></div>
    <div class="field"><label for="topic">${t.topic}</label><select id="topic">${book.topics.map((p) => `<option value="${esc(p.id)}" ${p.id === (task?.topic || topicId) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
    ${task?.id === 'water' ? '' : iconPicker(task?.icon)}
    <fieldset><legend>${t.repeat}</legend><div class="chips">${kinds.map(([v, l]) => `<label><input type="radio" name="kind" id="kind-${v}" value="${v}" ${on(v === kind)}><span>${l}</span></label>`).join('')}</div></fieldset>
    <div data-for="once" class="pair">${task ? '' : `<label class="tick"><input type="checkbox" id="now" ${on(forToday)}>${t.putToday}</label>`}<div class="field"><label for="due">${t.dueDate}</label><input id="due" type="date" value="${esc(task?.due)}"></div></div>
    <fieldset data-for="week"><legend>${t.whichDays}</legend><div class="chips">${t.wdShort.map((w, i) => `<label><input type="checkbox" name="wd" id="wd-${i}" value="${i}" ${on(s.days?.includes(i))}><span>${w}</span></label>`).join('')}</div></fieldset>
    <div data-for="month" class="field"><label for="dom">${t.whichDom}</label><input id="dom" type="number" min="1" max="31" inputmode="numeric" value="${s.dom || toDate(book.now).getDate()}"></div>
    ${task?.limit || task?.reach || task?.bonus ? '' : `<div data-for="day week month"><label class="tick"><input type="checkbox" id="count" ${on(s.unit)}>${t.countIt}</label><div class="pair" id="goal"><div class="field"><label for="unit">${t.unit}</label><input id="unit" maxlength="20" dir="auto" placeholder="${t.unitEx}" value="${esc(local(s.unit))}"></div><div class="field"><label for="target">${t.goalLabel}</label><input id="target" type="number" min="1" inputmode="numeric" placeholder="${t.optional}" value="${s.target || ''}"></div></div></div>`}
    <p class="error" id="form-error" role="alert"></p>
    ${buttons(task ? `${onDay ? `<button type="button" class="line" id="back">${t.sendBack}</button>` : ''}${task.type === 'rep' ? `<button type="button" class="line" id="stop">${isLive(task, book.now) ? t.stop : t.restart}</button>` : ''}<button type="button" class="danger" id="gone">${t.remove}</button>` : '')}</form>`, task ? t.editTask : t.newTask);
  const f = $('form'), now = book.now, pickKind = () => f.querySelector('[name=kind]:checked').value;
  const shape = () => { const k = pickKind(); f.querySelectorAll('[data-for]').forEach((e) => { e.hidden = !e.dataset.for.split(' ').includes(k); }); if ($('goal')) $('goal').hidden = !$('count').checked; };
  f.onchange = shape; shape(); if ($('icon-q')) liveIcons('title');
  const save = (x) => { store.put('tasks', x); closeDialog(); };
  f.onsubmit = (e) => {
    e.preventDefault(); const k = pickKind(), title = $('title').value.trim(); if (!title) return fail('title', t.needTitle); const same = (v, old) => (v === (local(old) || '') ? old : v), note = $('note').value.trim();
    let x = { ...(task || { id: newId(), order: Date.now() }), title: same(title, task?.title), note: same(note, task?.note) || '', topic: $('topic').value, type: k === 'once' ? 'once' : 'rep' }; const pic = f.querySelector('[name=icon]:checked')?.value; if (pic) x.icon = pic; else delete x.icon;
    if (k === 'once') { x.due = $('due').value || null; x.runs ??= []; if ($('now')?.checked) x = planToday(x, now); } else {
      const n = { from: now, kind: k };
      if (k === 'week') { n.days = [...f.querySelectorAll('[name=wd]:checked')].map((i) => +i.value); if (!n.days.length) return fail('wd-0', t.needDay); }
      if (k === 'month') { n.dom = +$('dom').value; if (!(n.dom >= 1 && n.dom <= 31)) return fail('dom', t.needDom); }
      if ($('count')?.checked) { n.unit = same($('unit').value.trim(), s.unit); if (!n.unit) return fail('unit', t.needUnit); n.target = +$('target').value > 0 ? +$('target').value : null; }
      const strip = ({ from, ...r }) => JSON.stringify(Object.entries(r).filter(([, v]) => v != null).sort()), cur = task && scheduleOn(task, now);
      if (!cur || strip(cur) !== strip(n)) x.sched = reschedule(task, n);
    }
    save(x);
  };
  if ($('back')) $('back').onclick = () => save(sendBack(task, now));
  if ($('stop')) $('stop').onclick = () => save({ ...task, sched: reschedule(task, isLive(task, now) ? { from: now, kind: 'none' } : { ...lastPlan(task), from: now }) });
  if ($('gone')) $('gone').onclick = () => { closeDialog(); app.removeTask(task); };
}
export function topicForm(app, topic) {
  const { store, book } = app, i = book.topics.findIndex((p) => p.id === topic?.id);
  openDialog(`<form id="form" novalidate><h2>${topic ? t.editTopic : t.newTopic}</h2><div class="field"><label for="name">${t.topicName}</label><input id="name" maxlength="60" autocomplete="off" dir="auto" data-first placeholder="${t.topicEx}" value="${esc(local(topic?.name))}"></div>${iconPicker(topic?.icon || 'star', true)}<fieldset><legend>${t.color}</legend><div class="tints">${TINTS.map((k) => `<label data-t="${k}"><input type="radio" name="tint" value="${k}" ${k === tintOf(topic || { tint: (book.topics.length % 9) + 1 }) ? 'checked' : ''} aria-label="${t.color} ${k}"><span></span></label>`).join('')}</div></fieldset><p class="error" id="form-error" role="alert"></p>${buttons(i > 0 ? `<button type="button" class="line" id="up">${t.moveUp}</button>` : '')}</form>`, topic ? t.editTopic : t.newTopic);
  liveIcons('name', true);
  $('form').onsubmit = (e) => { e.preventDefault(); const name = $('name').value.trim(); if (!name) return fail('name', t.needName); store.put('topics', { ...(topic || { id: newId(), order: Date.now(), from: book.now }), name: topic && name === local(topic.name) ? topic.name : name, icon: $('form').querySelector('[name=icon]:checked').value, tint: +$('form').querySelector('[name=tint]:checked').value }); closeDialog(); };
  if ($('up')) $('up').onclick = () => { const a = book.topics[i], b = book.topics[i - 1]; store.put('topics', { ...a, order: b.order }); store.put('topics', { ...b, order: a.order }); closeDialog(); };
}
export function bulkForm(app) {
  const { store, book } = app, topicLike = (n) => book.topics.find((p) => norm(p.name) === norm(n));
  const exists = (p, x) => { const o = topicLike(p.name); return !!o && book.of(o.id).some((y) => norm(y.title) === norm(x.title) && !isFinished(y)); };
  const make = (x, topic, order) => x.kind === 'once' ? { id: newId(), topic, order, title: x.title, type: 'once', due: null, runs: x.today ? [{ from: book.now, to: null, end: null }] : [] } : { id: newId(), topic, order, title: x.title, type: 'rep', sched: [{ from: book.now, kind: x.kind, ...(x.days && { days: x.days }), ...(x.dom && { dom: x.dom }), ...(x.unit && { unit: x.unit, target: x.target }) }] };
  openDialog(`<form id="form" novalidate><h2>${t.bulkTitle}</h2><ul class="how">${t.bulkHow.map((l) => `<li>${l}</li>`).join('')}</ul><div class="field"><label for="text">${t.bulkLabel}</label><textarea id="text" rows="9" dir="auto" data-first placeholder="${esc(t.bulkSample.split('\n').slice(0, 3).join('\n'))}"></textarea></div><div id="seen" aria-live="polite"></div>${buttons(`<button type="button" class="line" id="sample">${t.bulkEx}</button>`, t.bulkAdd(0))}</form>`, t.bulkTitle);
  let found;
  const show = () => {
    found = parseBulk($('text').value); const n = found.topics.reduce((a, p) => a + p.tasks.filter((x) => !exists(p, x)).length, 0);
    $('seen').innerHTML = found.orphans.map((o) => `<p class="error">${esc(t.orphan(o))}</p>`).join('') + found.topics.map((p) => `<h3 dir="auto">${esc(p.name)}</h3><ul>${p.tasks.map((x) => `<li><b dir="auto">${esc(x.title)}</b> <small>${esc(exists(p, x) ? t.exists : x.today ? t.inToday : describe(make(x, '', 0), book))}</small>${(x.unknown || []).map((u) => ` <span class="error">${esc(t.unknown(u))}</span>`).join('')}</li>`).join('')}</ul>`).join('');
    $('save').textContent = t.bulkAdd(n); $('save').disabled = !found.topics.length;
  };
  $('text').oninput = show; show(); $('sample').onclick = () => { $('text').value = t.bulkSample; show(); };
  $('form').onsubmit = (e) => {
    e.preventDefault(); let order = Date.now(), n = 0;
    for (const p of found.topics) { const fresh = p.tasks.filter((x) => !exists(p, x)); let o = topicLike(p.name); if (!o) { o = { id: newId(), name: p.name, order: order++, from: book.now }; store.put('topics', o); } for (const x of fresh) { store.put('tasks', make(x, o.id, order++)); n++; } }
    closeDialog(); toast(t.added(n));
  };
}

/* ---- one task, up close: description, X, taking it off a day, its last two weeks and its goals ---- */
export function detailsForm(app, task) {
  const { store, book, life, day } = app, a = book.at(task, day), shown = book.tasks.find((x) => x.id === task.id), goals = life.goals().filter((g) => g.tasks.includes(task.id));
  const cells = range(plus(day, -13), day).map((d) => { const x = book.at(shown, d), p = x ? (x.x ? 0 : Math.round(x.done * 100)) : null; return `<i ${tone(p)} class="heat ${p == null ? 'none' : ''}" ${tip(`${dLong(d)}: ${p == null ? t.offDay : `${p}%`}`)}></i>`; }).join('');
  openDialog(`<h2>${esc(shown.title)}</h2>${local(task.note) ? `<p class="desc" dir="auto">${esc(local(task.note))}</p>` : ''}
    <div class="last14"><span>${t.last14}</span><div>${cells}</div></div>${goals.length ? `<p class="muted">${t.linked}: ${goals.map((g) => esc(local(g.title))).join(t.comma)}</p>` : ''}
    <div class="rowsheet">${task.bonus || task.reach || task.type === 'bill' ? '' : `<button type="button" id="d-x">${icon('cross')}${a?.x ? t.unmark : t.markX}</button>`}${task.limit || task.reach || task.bonus ? `<button type="button" id="d-log">${icon('plus')}${t.log}</button>` : ''}<button type="button" id="d-off">${icon('today')}${task.type === 'once' ? t.sendBack : t.offToday}</button><button type="button" id="d-edit" data-first>${icon('pen')}${t.editTask2}</button><button type="button" id="d-del" class="danger">${icon('remove')}${t.remove}</button></div>
    <div class="actions"><button type="button" class="line" data-do="close">${t.close}</button></div>`, shown.title);
  if ($('d-x')) $('d-x').onclick = () => { closeDialog(); app.state(task, a?.x ? 'open' : 'x'); };
  if ($('d-log')) $('d-log').onclick = () => app.entry(task);
  $('d-off').onclick = () => { closeDialog(); if (task.type === 'once') return store.put('tasks', sendBack(task, book.now)); store.mark(day, `off:${task.id}`, 1); toast(t.offDone(shown.title), () => store.mark(day, `off:${task.id}`, 0)); };
  $('d-edit').onclick = () => (task.type === 'bill' ? billForm(app, task.id) : taskForm(app, task)); $('d-del').onclick = () => { closeDialog(); app.removeTask(task); };
}
/* ---- quick entry for calories and spending: chips first, typing only if wanted ---- */
export function logForm(app, task) {
  const { store, book, day } = app, spend = task.limit === 'spend', a = book.at(task, day), f = spend ? cash : (n) => `${num(n)} ${local(task.unit)}`, now = a?.logged ? a.value : 0, today = Object.values(store.expenses).filter((e) => e.day === day).sort((x, y) => (x.order || 0) - (y.order || 0));
  openDialog(`<form id="form" novalidate><h2>${spend ? t.addSpend : t.addKcal}</h2><p class="muted">${t.soFar} <b>${f(now)}</b>${a?.plan.target == null ? '' : `${t.comma}${t.limitDay} <b>${f(a.plan.target)}</b>`}</p>
    <div class="field"><label for="much">${spend ? t.howMuch : t.kcal}</label><div class="amount">${iconButton('minus', t.less, `data-by="-${spend ? 0.5 : 50}"`)}<input id="much" type="text" inputmode="decimal" autocomplete="off" data-first>${iconButton('plus', t.moreOne, `data-by="${spend ? 0.5 : 50}"`)}</div></div><div class="chips quick">${(spend ? [1, 2, 5, 10, 20] : [100, 200, 300, 400, 500, 700]).map((n) => `<button type="button" class="line" data-n="${n}">${n}</button>`).join('')}</div>
    ${spend ? `<fieldset><legend>${t.onWhat}</legend><div class="chips">${[...Object.entries(CATEGORIES), ...store.list('cats').map((c) => [c.id, c.name])].map(([k, v], i) => `<label><input type="radio" name="cat" id="cat-${k}" value="${k}" ${i ? '' : 'checked'}><span>${esc(local(v))}</span></label>`).join('')}</div></fieldset><div class="field"><label for="cat-new">${t.catNew}</label><input id="cat-new" dir="auto" maxlength="40" placeholder="${t.catEx}"></div>` : ''}
    <p class="error" id="form-error" role="alert"></p>${buttons(`${a?.logged ? '' : `<button type="button" class="line" id="zero">${spend ? t.noSpend : t.kept}</button>`}${a?.logged ? `<button type="button" class="danger" id="wipe">${spend && today.length ? t.undoLast : t.clear}</button>` : ''}`, t.log)}</form>`, spend ? t.addSpend : t.addKcal);
  $('form').querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { $('much').value = Math.round((dec($('much').value, spend) + +b.dataset.n) * 1000) / 1000; }; });
  $('form').querySelectorAll('[data-by]').forEach((b) => { b.onclick = () => { $('much').value = Math.max(0, Math.round((dec($('much').value, spend) + +b.dataset.by) * 1000) / 1000) || ''; }; });
  const total = (n) => { app.touch(task.id); store.mark(day, task.id, Math.round(n * 1000) / 1000); };
  $('form').onsubmit = (e) => { e.preventDefault(); const n = Math.round(dec($('much').value, spend) * 1000) / 1000; if (!(n > 0)) return fail('much', t.needTarget); if (spend) { const id = newId(), own = $('cat-new').value.trim(); let cat = $('form').querySelector('[name=cat]:checked').value; if (own) { const old = store.list('cats').find((c) => norm(c.name) === norm(own)); cat = old?.id || newId(); if (!old) store.put('cats', { id: cat, name: own }); } store.put('expenses', { id, day, amount: n, cat, order: Date.now() }); } total(now + n); closeDialog(); };
  if ($('zero')) $('zero').onclick = () => { total(0); closeDialog(); };
  if ($('wipe')) $('wipe').onclick = () => { const l = today.at(-1); if (spend && l) { store.drop('expenses', l.id); const rest = today.slice(0, -1).reduce((x, y) => x + y.amount, 0); store.mark(day, task.id, rest || null); } else store.mark(day, task.id, null); closeDialog(); };
}
/* ---- the three plans ---- */
/* every amount of money: parts of a dinar however they are typed, and a minus and a plus whose step grows with the amount */
const val = (id) => ($(id) ? Math.max(0, Math.round(dec($(id).value, true) * 1000) / 1000) : 0), stepFor = (v) => (v < 20 ? 0.5 : v < 100 ? 1 : v < 500 ? 5 : 10);
export function bump(id, dir) { const i = $(id), v = val(id); i.value = Math.max(0, Math.round((v + dir * stepFor(dir < 0 ? v - 0.001 : v)) * 1000) / 1000); i.dispatchEvent(new Event('input', { bubbles: true })); }
const money = (id, label, value, extra = '') => `<div class="field"><label for="${id}">${label}</label><div class="amount">${iconButton('minus', `${t.less}: ${label}`, `data-do="bump" data-for="${id}" data-by="-1"`)}<input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${value ?? ''}" ${extra}>${iconButton('plus', `${t.moreOne}: ${label}`, `data-do="bump" data-for="${id}" data-by="1"`)}</div></div>`;
const number = (id, label, value, extra = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" inputmode="decimal" min="0" step="any" value="${value ?? ''}" ${extra}></div>`;
const choice = (name, label, options, current) => `<fieldset><legend>${label}</legend><div class="chips">${Object.entries(options).map(([v, l]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${String(v) === String(current) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
export function planForm(app, kind) { ({ health: healthForm, money: moneyForm, book: bookForm })[kind](app); }
function healthForm(app) {
  const { store, life } = app, p = life.plan('health') || { sex: 'f', activity: 'mid', pace: 0.25 };
  openDialog(`<form id="form" novalidate><h2>${t.healthPlan}</h2>${choice('sex', t.sex, t.sexes, p.sex)}<div class="pair three">${number('age', t.age, p.age, 'data-first')}${number('height', t.height, p.height)}${number('weight', t.weight, life.weightOn(life.now))}</div>${number('goal', t.goalWeight, p.goal)}${choice('activity', t.activity, t.activities, p.activity)}${choice('pace', t.pace, t.paces, p.pace)}<div class="pair">${number('kcal', t.ownKcal, p.kcal, `placeholder="${t.autoN}"`)}${number('prot', t.ownProt, p.protein, `placeholder="${t.autoN}"`)}</div><p class="says" id="says" aria-live="polite"></p><p class="muted">${t.estimate}</p><p class="error" id="form-error" role="alert"></p>${buttons()}</form>`, t.healthPlan);
  const f = $('form'), read = () => ({ sex: f.querySelector('[name=sex]:checked').value, age: +$('age').value, height: +$('height').value, weight: +$('weight').value, goal: +$('goal').value || +$('weight').value, activity: f.querySelector('[name=activity]:checked').value, pace: +f.querySelector('[name=pace]:checked').value, kcal: Math.round(+$('kcal').value) || undefined, protein: Math.round(+$('prot').value) || undefined });
  const valid = (x) => x.age >= 10 && x.age <= 110 && x.height >= 120 && x.height <= 230 && x.weight >= 30 && x.weight <= 300, low = (x) => x.goal < x.weight && x.goal < lowestWeight(x.height);
  const show = () => { const x = read(); if (!valid(x)) { $('says').textContent = ''; return; } const h = healthPlan(x); $('says').textContent = low(x) ? t.lowGoal(lowestWeight(x.height)) : [x.age < 18 ? t.minor : '', t.planSays(num(h.limit), num(h.month, 1)), h.slowed || x.kcal < LOWEST[x.sex] ? t.slowed(num(LOWEST[x.sex])) : ''].filter(Boolean).join(' '); };
  f.oninput = show; show();
  f.onsubmit = (e) => { e.preventDefault(); const x = read(); if (!valid(x)) return fail('age', t.needBody); if (low(x)) return fail('goal', t.lowGoal(lowestWeight(x.height))); const old = life.plan('health'), kg = x.weight; store.setPlan('health', { ...x, weight: old?.weight ?? kg }); store.put('weights', { id: life.now, kg }); closeDialog(); };
}
/* the plan with a fixed amount for each working day */
export function moneyFlatForm(app) {
  const { store, life } = app, p = life.plan('money');
  openDialog(`<form id="form" novalidate><h2>${t.moneyPlan}</h2><div class="pair">${money('salary', t.salary, p.salary, 'data-first')}${number('payday', t.payday, p.payday, 'max="31"')}</div><p class="muted">${t.shiftNote}</p><div class="pair">${money('daily', t.dailyWork, p.daily)}${money('weekly', t.weeklyRide, p.weekly?.amount)}</div><p class="says" id="says" aria-live="polite"></p><p class="error" id="form-error" role="alert"></p>${buttons()}</form>`, t.moneyPlan);
  const read = () => ({ ...p, salary: val('salary'), payday: Math.min(31, Math.max(1, +$('payday').value || 1)), daily: val('daily') || 0, weekly: { ...p.weekly, amount: val('weekly') || 0 } }), left = (x) => x.salary - life.bills().reduce((a, b) => a + b.amount, 0) - x.daily * 22 - x.weekly.amount * 4.35;
  const show = () => { const x = read(); $('says').textContent = left(x) < 0 ? t.moneyMinus : t.flatSays(cash(Math.round(left(x)))); }; $('form').oninput = show; show();
  $('form').onsubmit = (e) => { e.preventDefault(); const x = read(); if (!(x.salary > 0)) return fail('salary', t.needSalary); if (!(x.daily > 0)) return fail('daily', t.needTarget); if (left(x) < 0) return fail('daily', t.moneyMinus); store.setPlan('money', x); closeDialog(); };
}
/* a payment whose amount is free: the debt, or whatever is left at the end of the month */
export function payForm(app, w) {
  const { life, book } = app, left = w.price - life.paid(w), have = life.purse(book).have, plan = w.debt ? life.forecast()[0]?.got[0]?.amount : have;
  openDialog(`<form id="form" novalidate><h2>${esc(w.name)}</h2><p class="muted">${w.debt ? t.buyLeft(cash(left)) : `${t.upTo} <b>${cash(have)}</b>`}</p>${money('much', t.payHow, Math.min(left > 0 ? left : have, w.debt ? plan || left : w.step ? Math.min(life.next(w), have) : have), 'data-first')}<p class="error" id="form-error" role="alert"></p>${buttons(w.debt ? '' : `<button type="button" class="line" id="w-edit">${t.edit}</button>`, t.payIt)}</form>`, w.name);
  if ($('w-edit')) $('w-edit').onclick = () => wishForm(app, w.id);
  $('form').onsubmit = (e) => { e.preventDefault(); const n = Math.round(val('much') * 100) / 100, max = w.debt ? left : w.rest ? have : Math.min(left, have); if (!(n > 0)) return fail('much', t.needTarget); if (n > max) return fail('much', t.payMax(cash(max))); closeDialog(); app.payWish(w, n); };
}
/** the bell: what is waiting, and reminders of your own */
export function bellForm(app, adding) {
  const list = app.notices(), own = app.store.plans.remind?.list || [], words = (x) => ({ left: () => [x.late ? t.end.titleLate : t.end.title, t.end.bell(x.n, x.late)], weigh: () => [t.nz.weigh, t.nz.weighT], sizes: () => [t.nz.sizes, t.nz.sizesT], bill: () => [x.one || t.billsOne, `${cash(x.sum)}${t.comma}${x.late ? t.billLate(dShort(x.due)) : t.billDue(dShort(x.due))}`], task: () => [x.title, x.topic?.name], once: () => [x.title, x.late ? t.overdue(dShort(x.due)) : t.until(dShort(x.due))], payday: () => [t.nz.payday, x.opened == null ? t.nz.paydayT(cash(Math.round(x.save * 2) / 2)) : x.opened > 0 ? t.nz.openedT(cash(x.opened)) : t.nz.closedT], session: () => [x.title, `${t.nz.month}${t.comma}${cash(x.sum)}`], own: () => [x.title, t.nz.own] })[x.key](), label = (x) => ({ left: t.end.go, weigh: t.nz.log, sizes: t.nz.log, bill: t.markPaid, payday: t.nz.open, session: t.nz.open })[x.key] || t.nz.done;
  openDialog(`<div class="bell"><h2>${t.nz.title}</h2>${list.length ? `<ul class="notes">${list.map((x) => { const [a, b] = words(x); return `<li ${x.topic ? hue(x.topic) : `data-t="${{ money: 6, heart: 1, sport: 1 }[x.icon] || 2}"`}>${badge(x.icon, 100)}<div><b dir="auto">${esc(a)}</b><small dir="auto">${esc(b)}</small></div><button type="button" class="line small" data-do="${x.act}" ${x.task ? `data-id="${esc(x.task)}"` : ''} ${x.remind ? `data-id="${esc(x.remind)}"` : ''} data-bell="1">${label(x)}</button>${iconButton('cross', `${t.nz.hide}: ${a}`, `data-do="notice-hide" data-key="${esc(x.id)}"`)}</li>`; }).join('')}</ul>` : `<p class="muted">${t.nz.none}</p>`}
    ${own.length ? `<h3>${t.nz.mine}</h3><ul class="notes own-n">${own.map((r) => `<li><div><b dir="auto">${esc(r.title)}</b><small>${r.every === 'week' ? `${t.nz.week}${t.comma}${t.wd[r.day]}` : t.monthly(r.dom)}</small></div>${iconButton('remove', `${t.remove}: ${r.title}`, `data-do="remind-drop" data-id="${esc(r.id)}"`)}</li>`).join('')}</ul>` : ''}
    ${adding ? `<form id="form" novalidate><div class="field"><label for="r-title">${t.nz.what}</label><input id="r-title" dir="auto" maxlength="80" data-first></div><div class="pair"><div class="field"><label for="r-every">${t.nz.when}</label><select id="r-every"><option value="week">${t.nz.week}</option><option value="month">${t.nz.monthly}</option></select></div><div class="field" id="r-w"><label for="r-day">${t.nz.day}</label><select id="r-day">${[5, 6, 0, 1, 2, 3, 4].map((d) => `<option value="${d}">${t.wd[d]}</option>`).join('')}</select></div><div class="field" id="r-m" hidden><label for="r-dom">${t.nz.dom}</label><input id="r-dom" type="number" inputmode="numeric" min="1" max="31" value="1"></div></div><p class="error" id="form-error" role="alert"></p>${buttons()}</form>` : `<div class="actions"><button type="button" class="main" data-do="close" data-first>${t.close}</button><button type="button" class="line" id="r-new">${t.nz.add}</button></div>`}</div>`, t.nz.title);
  if ($('r-new')) $('r-new').onclick = () => bellForm(app, true); if (!adding) return;
  $('r-every').onchange = () => { const w = $('r-every').value === 'week'; $('r-w').hidden = !w; $('r-m').hidden = w; };
  $('form').onsubmit = (e) => { e.preventDefault(); const title = $('r-title').value.trim(), every = $('r-every').value, dom = Math.round(+$('r-dom').value); if (!title) return fail('r-title', t.needTitle); if (every === 'month' && !(dom >= 1 && dom <= 31)) return fail('r-dom', t.needDom); app.store.put('plans', { id: 'remind', list: [...own, { id: newId(), title, every, from: app.now, ...(every === 'week' ? { day: +$('r-day').value } : { dom }) }] }); app.refresh(); bellForm(app); };
}
/* ---- the end of the day: everything still without an answer, each with a way to answer it here ---- */
export function endForm(app, day, act) {
  const tonight = day === app.now, list = app.book.hanging(day, tonight), kind = (x) => (x.type === 'once' ? 'once' : x.limit === 'calories' ? 'food' : x.limit === 'spend' ? 'spend' : x.clock ? 'clock' : app.book.at(x, day).plan?.unit ? 'count' : 'plain');
  if (!list.length) return openDialog(`<div class="end-d"><h2>${t.end.none}</h2><p>${t.end.noneText(app.book.day(day) ?? 0, tonight)}</p><div class="actions"><button type="button" class="main" data-do="close" data-first>${t.close}</button></div></div>`, t.end.title);
  const b = (x, k, label, cls = 'line') => `<button type="button" class="${cls} small" data-end="${k}" data-id="${esc(x.id)}">${label}</button>`, no = (x) => b(x, 'no', t.end.no), off = (x) => iconButton('cross', `${t.end.off}: ${x.title}`, `data-end="off" data-id="${esc(x.id)}"`);
  const type = (x, unit, target) => `<label class="end-n"><input type="text" inputmode="decimal" autocomplete="off" data-endn="${esc(x.id)}" aria-label="${t.end.much}: ${esc(x.title)}" placeholder="${target ?? 0}"><span>${unit}</span></label>`;
  const ways = { plain: (x) => b(x, 'yes', t.end.yes, 'main') + no(x) + off(x), count: (x) => { const p = app.book.at(x, day).plan; return type(x, esc(local(p.unit)), p.target) + (p.target ? b(x, 'yes', t.end.full, 'main') : '') + no(x) + off(x); }, spend: (x) => type(x, t.currency) + b(x, 'zero', t.end.zero), food: (x) => b(x, 'food', t.end.food, 'main') + no(x), clock: (x) => `<label class="end-n"><input type="time" data-endt="${esc(x.id)}" aria-label="${esc(x.title)}"></label>` + no(x) + off(x), once: (x) => b(x, 'yes', t.end.yes, 'main') + b(x, 'later', t.end.later) + b(x, 'drop', t.remove) };
  const easy = list.filter((x) => ['plain', 'count'].includes(kind(x)));
  openDialog(`<div class="end-d"><h2>${tonight ? t.end.title : t.end.titleLate}</h2><p>${tonight ? t.end.text(list.length) : t.end.textLate(list.length)}</p><ul>${list.map((x) => { const p = app.book.topics.find((q) => q.id === x.topic); return `<li ${hue(p)}><span class="end-i">${icon(x.icon || guess(x.title) || 'circle-check')}</span><div><b dir="auto">${esc(x.title)}</b><small>${esc(p?.name)}</small></div><div class="end-a">${ways[kind(x)](x)}</div></li>`; }).join('')}</ul>
    <div class="actions foot">${easy.length > 1 ? `<button type="button" class="line" data-end="all">${t.end.all}</button>` : ''}${list.length > 1 ? `<button type="button" class="line" data-end="rest">${t.end.rest}</button>` : ''}<button type="button" class="line" data-do="close" data-first>${t.end.wait}</button></div></div>`, t.end.title);
  const d = $('dialog'), go = (what, ids, v) => { const y = d.querySelector('.end-d ul')?.scrollTop || 0; act(day, what, ids, v); if (what === 'food') return; endForm(app, day, act); const u = d.querySelector('.end-d ul'); if (u) u.scrollTop = y; };
  d.querySelectorAll('[data-end]').forEach((e) => { e.onclick = () => { const k = e.dataset.end; go(k === 'all' ? 'yes' : k === 'rest' ? 'no' : k, k === 'all' ? easy : k === 'rest' ? list : list.filter((x) => x.id === e.dataset.id)); }; });
  d.querySelectorAll('[data-endn]').forEach((e) => { e.onchange = () => { const x = list.find((q) => q.id === e.dataset.endn), v = dec(e.value, x.limit === 'spend'); if (e.value.trim() && (v > 0 || x.limit === 'spend')) go('value', [x], v); }; e.onkeydown = (k) => { if (k.key === 'Enter') e.blur(); }; });
  d.querySelectorAll('[data-endt]').forEach((e) => { e.onblur = () => { const m = /^(\d\d):(\d\d)/.exec(e.value); if (!m) return; const x = list.find((q) => q.id === e.dataset.endt), n = +m[1] * 60 + +m[2]; go('time', [x], x.clock.full >= 720 && n < 720 ? n + 1440 : Math.max(60, n)); }; });
}
export function sizesForm(app) {
  openDialog(`<form id="form" novalidate><h2>${t.sizes}</h2><p class="muted">${t.sizesText}</p><div class="pair">${Object.keys(CM).map((k, i) => number(`sz-${k}`, `${t.part[k]} (${t.cm})`, app.life.size(k), i ? '' : 'data-first')).join('')}</div><p class="error" id="form-error" role="alert"></p>${buttons()}</form>`, t.sizes);
  $('form').onsubmit = (e) => { e.preventDefault(); const x = Object.fromEntries(Object.keys(CM).map((k) => [k, +$(`sz-${k}`).value]).filter(([, v]) => v > 0)); if (!Object.keys(x).length || Object.values(x).some((v) => v < 10 || v > 250)) return fail('sz-waist', t.needSize); app.store.put('sizes', { ...app.store.sizes[app.now], ...x, id: app.now }); closeDialog(); };
}
function moneyForm(app) {
  if (app.life.plan('money')?.daily) return moneyFlatForm(app);
  const { store, life } = app, p = life.plan('money') || { payday: 1, fixed: {} }, goal = store.list('goals').find((g) => g.kind === 'save');
  openDialog(`<form id="form" novalidate><h2>${t.moneyPlan}</h2><div class="pair">${money('salary', t.salary, p.salary, 'data-first')}${number('payday', t.payday, p.payday, 'max="28"')}</div><div class="pair">${Object.entries(t.fixed).map(([k, l]) => money(`fx-${k}`, l, p.fixed?.[k])).join('')}</div>${money('save-part', t.savePart, p.save)}<div class="chips quick">${[10, 15, 20, 30].map((n) => `<button type="button" class="line" data-p="${n}">${n}%</button>`).join('')}</div>${goal ? money('save-goal', t.saveGoal, goal.target) : ''}<div class="split" id="split"></div><p class="says" id="says" aria-live="polite"></p><p class="error" id="form-error" role="alert"></p>${buttons()}</form>`, t.moneyPlan);
  const read = () => ({ salary: val('salary'), payday: Math.min(28, Math.max(1, +$('payday').value || 1)), fixed: Object.fromEntries(Object.keys(t.fixed).map((k) => [k, val(`fx-${k}`) || 0])), save: val('save-part') || 0 }), parts = (x) => { const a = Object.values(x.fixed).reduce((m, n) => m + n, 0); return [a, x.save, x.salary - a - x.save]; };
  const show = () => { const x = read(); if (!x.salary) { $('says').textContent = ''; $('split').innerHTML = ''; return; } const [a, b, c] = parts(x); $('split').innerHTML = [['a', a], ['b', b], ['c', c]].map(([k, v]) => `<i class="${k}" style="width:${Math.max(0, (v / x.salary) * 100)}%"></i>`).join(''); $('says').textContent = c < 0 ? t.moneyMinus : t.moneySays(cash(c / 30), cash(c)); };
  $('form').oninput = show; show(); $('form').querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { $('save-part').value = Math.round((val('salary') || 0) * (+b.dataset.p / 100)); show(); }; });
  $('form').onsubmit = (e) => { e.preventDefault(); const x = read(); if (!(x.salary > 0)) return fail('salary', t.needSalary); if (parts(x)[2] < 0) return fail('save-part', t.moneyMinus); store.setPlan('money', x); if (goal && val('save-goal') > 0) store.put('goals', { ...goal, target: val('save-goal') }); store.setSaving(x.save, x.payday); closeDialog(); };
}
export function bookForm(app, id) {
  const { store, life } = app, b = id && life.books().find((x) => x.id === id), raw = id && store.books[id], cur = life.book();
  openDialog(`<form id="form" novalidate><h2>${b ? esc(b.title) : t.bookNew}</h2>${b ? `<p class="muted">${b.finished ? t.doneOn(dShort(b.finished)) : `${t.pageOf(num(b.read), num(b.pages))}${life.etaFor(b.pages - b.read) ? `${t.comma}${t.bookEta(dShort(life.etaFor(b.pages - b.read)))}` : ''}`}</p>` : ''}${b && !b.finished && cur?.id !== b.id ? `<button type="button" class="main" id="b-read">${t.readThis}</button>` : ''}<div class="field"><label for="b-title">${t.bookTitle}</label><input id="b-title" dir="auto" maxlength="120" ${b ? '' : 'data-first'} value="${esc(b?.title)}"></div><div class="pair">${number('b-pages', raw?.about ? t.bookAbout : t.bookPages, b?.pages)}${number('b-at', b ? t.bookAt : t.bookAlready, b?.read || 0)}</div><label class="tick"><input type="checkbox" id="b-year" ${raw?.skip ? '' : 'checked'}>${t.inYear}</label><p class="error" id="form-error" role="alert"></p>${buttons(b ? `<button type="button" class="danger" id="gone">${t.remove}</button>` : '', b ? t.save : t.addBook)}</form>`, t.bookNew);
  $('form').onsubmit = (e) => {
    e.preventDefault(); const title = $('b-title').value.trim(), pages = Math.round(+$('b-pages').value); if (!title) return fail('b-title', t.bookTitle); if (!(pages > 0)) return fail('b-pages', t.needPages);
    /* pages already logged for this book stay logged; the rest of "where I am" is its starting point */
    const at = Math.min(pages, Math.max(0, Math.round(+$('b-at').value) || 0)), logged = id ? life.reads().filter((r) => r.book === id).reduce((a, r) => a + r.n, 0) : 0, same = b && at === b.read;
    store.put('books', { ...(raw || { id: newId(), order: Date.now(), from: life.now }), title, pages, already: same ? raw.already : Math.max(0, at - logged), about: raw?.about && pages === raw.pages ? true : undefined, skip: !$('b-year').checked }); closeDialog();
  };
  if ($('b-read')) $('b-read').onclick = () => { store.setPref('reading', id); closeDialog(); toast(t.nowReading(b.title)); };
  if ($('gone')) $('gone').onclick = () => { store.drop('books', id); closeDialog(); toast(t.removed(b.title), () => store.put('books', raw)); };
}
/* the books that count for this year's goal */
export function yearForm(app) {
  const { store, life } = app, list = life.books(); if (!list.length) return bookForm(app);
  openDialog(`<form id="form" novalidate><h2>${t.yearPick}</h2><p class="muted">${t.yearPickText}</p><div class="chips">${list.map((b, i) => `<label><input type="checkbox" name="yb" value="${esc(b.id)}" ${b.skip ? '' : 'checked'} ${i ? '' : 'data-first'}><span>${esc(b.title)}</span></label>`).join('')}</div>${buttons(`<button type="button" class="text" id="all-books">${t.allBooks}</button>`)}</form>`, t.yearPick);
  const f = $('form'); $('all-books').onclick = () => f.querySelectorAll('[name=yb]').forEach((x) => { x.checked = true; });
  f.onsubmit = (e) => { e.preventDefault(); store.putAll('books', [...f.querySelectorAll('[name=yb]')].map((x) => ({ ...store.books[x.value], skip: !x.checked }))); closeDialog(); };
}
/** one thing of the project: its hours can change, and it can be finished before they run out */
export function projItemForm(app, i, item, got) {
  const { store, life } = app, w = life.project().weeks[i], min = life.mins(w)[item], round = (n) => Math.round(n * 10) / 10;
  openDialog(`<form id="form" novalidate><h2>${esc(w.items[item])}</h2><p class="muted">${t.ofHours(round(got / 60), round(min / 60))}</p>${number('hours', t.hoursNeed, round(min / 60), 'data-first min="0.5" step="0.5"')}<p class="muted">${t.hoursHint}</p><p class="error" id="form-error" role="alert"></p>${buttons(`<button type="button" class="line" id="item-done">${t.itemDone}</button>`)}</form>`, w.items[item]);
  const undo = (p) => () => store.put('plans', p);
  $('item-done').onclick = () => { const p = life.project(); closeDialog(); store.put('plans', { ...p, skip: (p.skip || 0) + min - got }); toast(t.itemDoneToast, undo(p)); };
  $('form').onsubmit = (e) => { e.preventDefault(); const h = +$('hours').value, p = life.project(); if (!(h >= 0.5 && h <= 200)) return fail('hours', t.needTarget); if (h * 60 <= got) return fail('hours', t.hoursLow(round(got / 60))); store.put('plans', life.retime(i, item, Math.round(h * 60))); closeDialog(); toast(t.hoursSaved, undo(p)); };
}
/** the sentence of the day in your own words; an empty box brings the ready one back */
export function lineForm(app) {
  const own = app.store.prefs.lines || {};
  openDialog(`<form id="form" novalidate><h2>${t.lineTitle}</h2><div class="field"><label for="line">${t.lineLabel}</label><textarea id="line" rows="2" maxlength="120" dir="auto" data-first placeholder="${t.lineEx}">${esc(own[app.now] || '')}</textarea></div><p class="muted">${t.lineHint}</p>${buttons()}</form>`, t.lineTitle);
  $('form').onsubmit = (e) => { e.preventDefault(); const { [app.now]: _, ...rest } = own, v = $('line').value.replace(/\s+/g, ' ').trim(); app.store.setPref('lines', v ? { ...rest, [app.now]: v } : rest); closeDialog(); };
}
export function weighForm(app) {
  openDialog(`<form id="form" novalidate><h2>${t.weigh}</h2>${number('kg', t.weighNow, app.life.weightOn(app.now), 'data-first')}<p class="error" id="form-error" role="alert"></p>${buttons()}</form>`, t.weigh);
  $('form').onsubmit = (e) => { e.preventDefault(); const kg = +$('kg').value; if (!(kg >= 30 && kg <= 300)) return fail('kg', t.needBody); app.store.put('weights', { id: app.now, kg }); closeDialog(); };
}
/* ---- a goal and the tasks that feed it ---- */
export function goalForm(app, id) {
  const { store, book, life } = app, g = id && store.goals[id], own = !g || g.kind === 'commit' || g.kind === 'sum';
  openDialog(`<form id="form" novalidate><h2>${g ? t.editGoal : t.newGoal}</h2><div class="field"><label for="g-title">${t.goalTitle}</label><input id="g-title" dir="auto" maxlength="80" data-first placeholder="${t.goalEx}" value="${esc(local(g?.title))}"></div><div class="field"><label for="g-note">${t.goalNote}</label><textarea id="g-note" rows="2" dir="auto" maxlength="300">${esc(local(g?.note))}</textarea></div>
    <fieldset><legend>${t.goalTasks}</legend><div class="pick-tasks">${book.topics.map((p) => { const l = book.of(p.id).filter((x) => x.type === 'rep'); return l.length ? `<div><b>${esc(p.name)}</b><div class="chips">${l.map((x) => `<label><input type="checkbox" name="gt" id="gt-${esc(x.id)}" value="${esc(x.id)}" ${g?.tasks.includes(x.id) ? 'checked' : ''}><span>${esc(x.title)}</span></label>`).join('')}</div></div>` : ''; }).join('')}</div></fieldset>
    ${own ? `${choice('g-kind', t.goalKind, { commit: t.kindCommit, sum: t.kindSum }, g?.kind || 'commit')}<div class="field"><label for="g-target">${t.goalTarget} <span id="g-u"></span></label><input id="g-target" type="number" inputmode="numeric" min="1" value="${g?.target ?? 80}"></div>` : ''}${choice('g-period', t.goalPeriod, t.periods, g?.period || 'month')}
    <p class="error" id="form-error" role="alert"></p>${buttons(g ? `<button type="button" class="danger" id="gone">${t.remove}</button>` : '')}</form>`, t.newGoal);
  const f = $('form'), kind = () => f.querySelector('[name=g-kind]:checked')?.value || g.kind, unit = () => { if ($('g-u')) $('g-u').textContent = kind() === 'commit' ? '%' : ''; }; f.onchange = unit; unit();
  f.onsubmit = (e) => { e.preventDefault(); const title = $('g-title').value.trim(), note = $('g-note').value.trim(), tasks = [...f.querySelectorAll('[name=gt]:checked')].map((x) => x.value), target = own ? +$('g-target').value : g.target; if (!title) return fail('g-title', t.needGoal); if (!tasks.length) return fail('gt-0', t.needTasks); if (own && !(target > 0)) return fail('g-target', t.needTarget);
    store.put('goals', { ...(g || { id: newId(), order: Date.now(), from: life.now }), title: g && title === local(g.title) ? g.title : title, note: g && note === (local(g.note) || '') ? g.note : note, tasks, kind: kind(), target: kind() === 'commit' ? Math.min(100, target) : target, period: f.querySelector('[name=g-period]:checked').value }); closeDialog(); };
  if ($('gone')) $('gone').onclick = () => { store.drop('goals', g.id); closeDialog(); toast(t.removed(local(g.title)), () => store.put('goals', g)); };
}

/* ---- meals: pick what was eaten, see at once whether the day is good ---- */
export function mealsForm(app, view = {}) {
  const { store, life, day } = app, now = life.verdict(day), eaten = life.eaten(day), meals = life.meals(), fit = life.fits(day), text = { protein: () => t.v.protein(num(now.target - now.protein)), over: () => t.v.over(num(now.kcal - now.limit)) }[now.key]?.() ?? t.v[now.key];
  const count = (id) => eaten.filter((e) => e.meal === id).length, mark = () => { const list = Object.values(store.foods).filter((e) => e.day === day), sum = (k) => list.reduce((a, e) => a + (e[k] || 0), 0); store.mark(day, 'protein', sum('protein')); store.mark(day, 'calories', list.length ? sum('kcal') : null); app.refresh(); mealsForm(app); };
  const eat = (m) => { const id = newId(); store.put('foods', { id, day, meal: m.id, name: m.name, kcal: m.kcal, protein: m.protein, ...Object.fromEntries(NUTRIENTS.filter((k) => m[k] != null).map((k) => [k, m[k]])), order: Date.now() }); app.touch('calories'); mark(); };
  const more = life.nutrients(day), gm = (k, v) => `${t.nut[k]} <bdi>${num(v, 1)} ${k === 'sodium' ? t.mg : t.gram}</bdi>`, brief = (m) => ['fat', 'sugar'].filter((k) => m[k] != null).map((k) => gm(k, m[k])).join(t.comma);
  const e = view.edit && store.meals[view.edit], form = view.add || e || !meals.length;
  openDialog(`<div class="meals"><header class="food-top"><h2>${t.hToday}</h2><div class="food-rings">${ring(now.limit ? Math.min(100, Math.round((now.kcal / now.limit) * 100)) : 0, num(now.kcal), `wide b${now.key === 'over' ? 'w' : 4}`)}<span>${t.kcalN}<b dir="ltr">${now.limit ? `/ ${num(now.limit)}` : ''}</b></span>${ring(now.target ? Math.min(100, Math.round((now.protein / now.target) * 100)) : 0, num(now.protein), 'wide')}<span>${local({ ar: 'بروتين', en: 'Protein' })}<b dir="ltr">${now.target ? `/ ${num(now.target)}` : ''}</b></span></div><p class="verdict" data-band="${now.band}">${text}</p>${Object.keys(more).length ? `<ul class="nuts">${NUTRIENTS.filter((k) => more[k] != null).map((k) => `<li>${gm(k, more[k])}</li>`).join('')}</ul>` : ''}</header>
    ${eaten.length ? `<div class="eaten"><b>${t.mealsToday}</b><ul>${eaten.map((x) => `<li>${esc(x.name)}${iconButton('cross', `${t.remove}: ${x.name}`, `data-un="${esc(x.id)}"`)}</li>`).join('')}</ul></div>` : ''}
    ${form ? `<form id="form" novalidate><h3>${e ? t.editMeal : t.newMeal}</h3>${meals.length ? '' : `<p class="muted">${t.noMeals}</p>`}<div class="field"><label for="m-name">${t.mealName}</label><input id="m-name" dir="auto" maxlength="60" data-first placeholder="${t.mealEx}" value="${esc(e?.name)}"></div><div class="pair">${number('m-kcal', t.kcalN, e?.kcal)}${number('m-pro', t.proteinN, e?.protein)}</div><details class="nut-more" ${NUTRIENTS.some((k) => e?.[k] != null) ? 'open' : ''}><summary>${t.nutMore}</summary><div class="pair three">${NUTRIENTS.map((k) => number(`m-${k}`, `${t.nut[k]} (${k === 'sodium' ? t.mg : t.gram})`, e?.[k], `placeholder="${t.optional}"`)).join('')}</div></details><div class="field"><label for="m-note">${t.mealNote}</label><textarea id="m-note" rows="2" dir="auto" maxlength="300">${esc(e?.note)}</textarea></div><p class="error" id="form-error" role="alert"></p><div class="actions"><button class="main">${e ? t.save : t.saveMeal}</button>${meals.length ? `<button type="button" class="line" id="m-back">${t.cancel}</button>` : ''}${e ? `<button type="button" class="danger" id="gone">${t.remove}</button>` : ''}</div></form>`
    : `<div class="meal-h"><h3>${t.mealPick}</h3><button type="button" class="line small" id="m-new">${icon('plus')}${t.newMeal}</button></div><ul class="meal-grid">${meals.map((m) => `<li class="${count(m.id) ? 'on' : ''} ${fit?.id === m.id ? 'fit' : ''}"><button type="button" data-eat="${esc(m.id)}"><b>${esc(m.name)}</b><small><bdi>${num(m.kcal)} ${t.kcalN}</bdi>${t.comma}<bdi>${num(m.protein)} ${t.gram}</bdi></small>${brief(m) ? `<small class="nut-b">${brief(m)}</small>` : ''}${m.note ? `<span class="m-note" dir="auto">${esc(m.note)}</span>` : ''}${fit?.id === m.id ? `<em>${t.fit}</em>` : ''}${count(m.id) ? `<i><bdi dir="ltr">×${count(m.id)}</bdi></i>` : ''}</button>${iconButton('more', `${t.editMeal}: ${m.name}`, `data-meal="${esc(m.id)}"`)}</li>`).join('')}</ul>`}
    <div class="actions foot"><button type="button" class="${form ? 'line' : 'main'}" data-do="close">${t.close}</button></div></div>`, t.hToday);
  const d = $('dialog');
  d.querySelectorAll('[data-eat]').forEach((b) => { b.onclick = () => eat(store.meals[b.dataset.eat]); }); d.querySelectorAll('[data-un]').forEach((b) => { b.onclick = () => { store.drop('foods', b.dataset.un); mark(); }; }); d.querySelectorAll('[data-meal]').forEach((b) => { b.onclick = () => mealsForm(app, { edit: b.dataset.meal }); });
  if ($('m-new')) $('m-new').onclick = () => mealsForm(app, { add: true }); if ($('m-back')) $('m-back').onclick = () => mealsForm(app);
  if ($('gone')) $('gone').onclick = () => { store.drop('meals', e.id); app.refresh(); mealsForm(app); };
  if (form) $('form').onsubmit = (ev) => { ev.preventDefault(); const name = $('m-name').value.trim(), kcal = Math.round(+$('m-kcal').value), protein = Math.max(0, Math.round(+$('m-pro').value || 0)); if (!name || !(kcal > 0)) return fail(name ? 'm-kcal' : 'm-name', t.needMeal); const m = { ...(e || { id: newId(), order: Date.now() }), name, kcal, protein, note: $('m-note').value.trim() }; for (const k of NUTRIENTS) { const v = $(`m-${k}`).value.trim(); if (v === '') delete m[k]; else m[k] = Math.max(0, Math.round(dec(v) * 10) / 10); } store.put('meals', m); if (e) { app.refresh(); mealsForm(app); } else eat(m); };
}
/* ---- something to buy with reward money ---- */
export function wishForm(app, id) {
  const { store } = app, w = id && store.wishes[id];
  openDialog(`<form id="form" novalidate><h2>${w ? t.editWish : t.addWish}</h2><div class="field"><label for="wi-name">${t.wishName}</label><input id="wi-name" dir="auto" maxlength="60" data-first placeholder="${t.wishEx}" value="${esc(w?.name)}"></div>${w?.steps || w?.rest ? '' : `<div class="pair">${money('wi-price', t.wishPrice, w?.price)}${money('wi-step', t.wishStep, w?.step, `placeholder="${t.optional}"`)}</div>`}<p class="error" id="form-error" role="alert"></p>${buttons(w ? `<button type="button" class="danger" id="gone">${t.remove}</button>` : '')}</form>`, t.addWish);
  $('form').onsubmit = (e) => { e.preventDefault(); const name = $('wi-name').value.trim(), price = $('wi-price') ? Math.round(val('wi-price') * 100) / 100 : w.price, step = val('wi-step') || undefined; if (!name || (!(price > 0) && !w?.rest)) return fail(name ? 'wi-price' : 'wi-name', t.needWish); store.put('wishes', { ...(w || { id: newId(), order: Date.now() }), name, price, ...($('wi-step') && { step }) }); closeDialog(); };
  if ($('gone')) $('gone').onclick = () => { closeDialog(); store.drop('wishes', w.id); toast(t.removed(w.name), () => store.put('wishes', w)); };
}
/* ---- bills ---- */
export function billForm(app, id) {
  const { store, life } = app, b = id && store.tasks[id], topic = store.topics.money ? 'money' : app.book.topics[0]?.id;
  openDialog(`<form id="form" novalidate><h2>${b ? t.editBill : t.newBill}</h2><div class="field"><label for="bl-name">${t.billName}</label><input id="bl-name" dir="auto" maxlength="60" data-first placeholder="${t.billEx}" value="${esc(local(b?.title))}"></div><div class="pair">${money('bl-sum', t.billAmount, b?.amount)}${number('bl-day', t.billDay, b?.dom || toDate(app.now).getDate(), 'max="31"')}</div><p class="error" id="form-error" role="alert"></p>${buttons(b ? `<button type="button" class="danger" id="gone">${t.remove}</button>` : '')}</form>`, t.newBill);
  /* the salary plan follows the real bills from today on */
  const sync = () => { const p = life.plan('money'); if (p) store.setPlan('money', { ...p, fixed: { ...p.fixed, bills: life.bills().reduce((a, x) => a + x.amount, 0) } }); };
  $('form').onsubmit = (e) => { e.preventDefault(); const title = $('bl-name').value.trim(), amount = val('bl-sum'), dom = Math.round(+$('bl-day').value); if (!title || !(amount > 0)) return fail(title ? 'bl-sum' : 'bl-name', t.needBill); if (!(dom >= 1 && dom <= 31)) return fail('bl-day', t.needDom); store.put('tasks', { ...(b || { id: newId(), topic, type: 'bill', grace: 7, order: Date.now(), from: app.now, paid: {} }), title: b && title === local(b.title) ? b.title : title, amount, dom }); sync(); closeDialog(); };
  if ($('gone')) $('gone').onclick = () => { closeDialog(); store.drop('tasks', b.id); sync(); toast(t.removed(local(b.title)), () => { store.put('tasks', b); sync(); }); };
}
/* ---- the recap that greets the first visit after a week, a month or a year ends ---- */
export function recapForm(app, queue, then = () => {}) {
  const [[kind, day], ...rest] = queue, { life, book } = app, r = life.recap(book, kind, day), diff = r.was == null || r.avg == null ? null : r.avg - r.was, live = r.to === app.now && kind === 'week';
  const land = sample(r.avg || 0), title = live ? t.recapNow : kind === 'week' ? t.recapWeek : kind === 'month' ? t.recapMonth(dMonth(r.from).split(' ').slice(0, -1).join(' ')) : t.recapYear(r.from.slice(0, 4));
  const cells = kind === 'week' ? `<ol class="rc-days">${range(r.from, plus(r.from, 6)).map((d) => `<li data-t="${WEEK_TINT[weekday(d)]}">${bloom(d > r.to ? null : book.day(d))}<b>${d > r.to ? '' : book.day(d) ?? ''}</b><span>${t.wdShort[weekday(d)]}</span></li>`).join('')}</ol>` : kind === 'month' ? `<div class="rc-month">${range(r.from, r.to).map((d) => `<i ${tone(book.day(d))} class="heat" ${tip(`${dShort(d)}: ${book.day(d) ?? 0}%`)}>${toDate(d).getDate()}</i>`).join('')}</div>${heatKey()}`
    : `<ol class="rc-days yr">${Array.from({ length: 12 }, (_, m) => { const v = r.days.filter((d) => toDate(d).getMonth() === m).map((d) => book.day(d)), a = v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; return `<li>${bloom(a)}<b>${a ?? ''}</b><span>${m + 1}</span></li>`; }).join('')}</ol>`;
  const stat = (v, l, ic) => `<li>${badge(ic, 100)}<b><bdi>${v}</bdi></b><span>${l}</span></li>`, strong = r.topics[0], weak = r.topics.at(-1);
  openDialog(`<div class="recap" data-kind="${kind}">${world(r.avg || 0, land, `<div class="when"><h1>${title}</h1><p>${dShort(r.from)} – ${dShort(r.to)}</p><p class="msg">${diff == null ? t.rFirst : diff > 0 ? t.rUp(diff) : diff < 0 ? t.rDown(-diff) : t.rSame}</p></div><div class="score" dir="ltr">${r.avg ?? 0}<small>%</small></div>`)}${cells}
    <ul class="rc-stats">${stat(num(r.done), t.rTasks, 'star')}${stat(r.green, t.rGreen, 'leaf')}${r.pages ? stat(num(r.pages), t.rPagesR, 'read') : ''}${r.minutes ? stat(num(r.minutes), t.rMin, 'sport') : ''}${r.saved ? stat(cash(r.saved), t.rSaved, 'money') : ''}${r.kg == null ? (r.spent ? stat(cash(r.spent), t.rSpent, 'money') : '') : stat(`${r.kg > 0 ? '+' : r.kg < 0 ? '−' : ''}${Math.abs(r.kg)} ${t.kg}`, t.rKg, 'heart')}</ul>
    <div class="rc-two">${r.best ? `<p>${bloom(book.day(r.best))}<span>${t.rBest}<b>${dShort(r.best)}${t.comma}${book.day(r.best)}%</b></span></p>` : ''}${strong ? `<p>${badge(strong.p.icon, strong.avg)}<span>${t.rStrong}<b>${esc(strong.p.name)}${t.comma}${strong.avg}%</b></span></p>` : ''}${weak && weak !== strong ? `<p>${badge(weak.p.icon, weak.avg)}<span>${t.rFocus}<b>${esc(weak.p.name)}${t.comma}${weak.avg}%</b></span></p>` : ''}</div>
    <div class="actions"><button type="button" class="main" id="rc-go" data-first>${rest.length ? t.rNext : live ? t.close : t.rGo}</button></div></div>`, title);
  $('dialog').scrollTop = 0;
  $('rc-go').onclick = () => { then([kind, day]); if (rest.length) recapForm(app, rest, then); else closeDialog(); };
  $('dialog').addEventListener('close', () => then([kind, day]), { once: true });
}
/* ---- the time someone went to bed or got up ---- */
export function clockForm(app, task, save) {
  const { full, zero } = task.clock, day = app.day, a = app.book.at(task, day), night = full >= 720, two = (n) => String(n).padStart(2, '0'), text = (m) => `${two(Math.floor(m / 60) % 24)}:${two(m % 60)}`, start = a?.at ?? full;
  openDialog(`<form id="form" novalidate><h2>${esc(task.title)}</h2><div class="field"><label for="ck">${night ? t.clockBed : t.clockWake}</label><input id="ck" type="time" value="${text(start)}" data-first></div><div class="chips quick">${[0, 30, 60, 90, 120, 150].map((n) => `<button type="button" class="line" data-m="${full + n}">${clockText(full + n)}</button>`).join('')}</div><p class="says" id="says" aria-live="polite"></p><p class="muted">${t.clockRule(clockText(full), clockText(zero))}</p><p class="error" id="form-error" role="alert"></p>${buttons(a?.at != null || a?.done >= 1 ? `<button type="button" class="danger" id="wipe">${t.clear}</button>` : '')}</form>`, task.title);
  const read = () => { const m = /^(\d\d):(\d\d)/.exec($('ck').value); if (!m) return null; const n = +m[1] * 60 + +m[2]; return night && n < 720 ? n + 1440 : Math.max(60, n); }, show = () => { const n = read(); $('says').textContent = n == null ? '' : t.clockSays(Math.round(Math.max(0, Math.min(1, 1 - (n - full) / (zero - full))) * 100)); };
  $('form').oninput = show; show(); $('form').querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { $('ck').value = text(+b.dataset.m); show(); }; });
  $('form').onsubmit = (e) => { e.preventDefault(); const n = read(); if (n == null) return fail('ck', t.clockNeed); closeDialog(); save(task, day, n); };
  if ($('wipe')) $('wipe').onclick = () => { closeDialog(); save(task, day, 0); };
}
/* ---- the timer: a start that can be in the past, and an end that can be left open ---- */
export const spell = (ms) => { const m = Math.round(ms / 6e4); return t.tm.hours(Math.floor(m / 60), m % 60); };
export function timerForm(app, task, act, warn) {
  const day = app.day, now = Date.now(), live = day === app.now, run = live ? app.store.plans.timers?.runs?.[task.id] : null, hm = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }, log = app.store.days[day]?.[`log:${task.id}`] || [], over = !live || !!warn;
  const at = (ms) => { const d = new Date(ms); return clockText(d.getHours() * 60 + d.getMinutes()); };
  openDialog(`<form id="form" class="tm" novalidate><h2>${esc(task.title)}</h2>${warn ? `<p class="says">${t.tm.long}</p>` : ''}<div class="field"><label for="tm-a">${t.tm.begin}</label><input id="tm-a" type="time" value="${run ? hm(run.start) : live ? hm(now) : ''}" data-first></div>
    ${live && !run ? `<div class="chips quick">${[0, 15, 30, 60].map((n) => `<button type="button" class="line" data-ago="${n}">${n ? t.tm.ago[n] : t.tm.now}</button>`).join('')}</div>` : ''}
    ${live ? `<div class="seg tm-s" role="group"><button type="button" id="tm-on" aria-pressed="${!over}">${t.tm.going}</button><button type="button" id="tm-off" aria-pressed="${over}">${t.tm.over}</button></div>` : ''}
    <div class="field" id="tm-e" ${over ? '' : 'hidden'}><label for="tm-b">${t.tm.end}</label><input id="tm-b" type="time" value="${live && !warn ? hm(now) : ''}"></div>
    <p class="says" id="says" aria-live="polite"></p><p class="error" id="form-error" role="alert"></p>
    <div class="actions"><button class="main" id="tm-ok"></button>${run ? `<button type="button" class="danger" id="tm-drop">${t.tm.cancel}</button>` : ''}<button type="button" class="line" data-do="close">${t.close}</button></div>
    ${log.length ? `<h3>${t.tm.list}</h3><ul class="notes own-n">${log.map(([a, b], i) => `<li><div><b>${at(a)} – ${at(b)}</b><small>${spell(b - a)}</small></div>${iconButton('remove', `${t.remove}: ${spell(b - a)}`, `data-log="${i}"`)}</li>`).join('')}</ul>` : ''}</form>`, `${t.tm.title}: ${task.title}`);
  let done = over; const read = () => stretch(day, $('tm-a').value, done ? $('tm-b').value : '', Date.now(), app.now);
  const show = () => { $('tm-e').hidden = !done; if (live) { $('tm-on').setAttribute('aria-pressed', !done); $('tm-off').setAttribute('aria-pressed', done); } $('tm-ok').textContent = done ? t.tm.add : run ? t.tm.save : t.tm.go; const r = read(); $('says').innerHTML = r.error || (done && !r.end) ? '' : done ? t.tm.counts(spell(r.end - r.start)) : t.tm.runs(elapsed(Date.now() - r.start)); };
  $('form').oninput = show; show(); if (live) { $('tm-on').onclick = () => { done = false; show(); }; $('tm-off').onclick = () => { done = true; show(); }; }
  $('form').querySelectorAll('[data-ago]').forEach((b) => { b.onclick = () => { $('tm-a').value = hm(Date.now() - b.dataset.ago * 6e4); show(); }; });
  $('form').onsubmit = (e) => { e.preventDefault(); const r = read(); if (r.error || (done && !r.end)) return fail(r.error === 'start' ? 'tm-a' : 'tm-b', r.error === 'future' ? t.tm.future : t.tm.need); closeDialog(); if (done) act('add', task, r); else act('run', task, $('tm-a').value === hm(run ? run.start : now) ? { ...r, start: run ? run.start : now } : r); };
  if ($('tm-drop')) $('tm-drop').onclick = () => { closeDialog(); act('drop', task); };
  $('form').querySelectorAll('[data-log]').forEach((b) => { b.onclick = () => { act('undo', task, { day, i: +b.dataset.log }); timerForm(app, app.task(task.id), act); }; });
}
/* ---- steps from the iPhone, through its own Shortcuts app ---- */
export function stepsForm(store) {
  const line = (id, label, v) => `<div class="field"><label for="${id}">${label}</label><div class="cp"><input id="${id}" dir="ltr" readonly value="${esc(v)}"><button type="button" class="line small" data-do="copy" data-for="${id}">${t.copy}</button></div></div>`;
  openDialog(`<h2>${t.stepsPhone}</h2><p>${t.stepsText}</p><p class="muted">${t.stepsOnce}</p><p class="muted" role="alert" id="sk-e"></p><div class="actions"><button type="button" class="main" id="sk-go" data-first>${t.stepsMake}</button><button type="button" class="line" data-do="close">${t.cancel}</button></div>`, t.stepsPhone);
  $('sk-go').onclick = async (e) => {
    e.target.disabled = true; const r = await store.stepKey(); if (!$('sk-go')) return; if (r.error) { e.target.disabled = false; $('sk-e').textContent = t.fault[r.error] || t.fault.other; return; }
    openDialog(`<h2>${t.stepsPhone}</h2><ol class="sk-how">${t.stepsHow.map((x, i) => `<li><span>${x}</span>${i === 3 ? line('sk-url', 'URL', r.url) : i === 4 ? line('sk-api', 'apikey', r.api) : i === 5 ? line('sk-key', 'k', r.key) : ''}</li>`).join('')}</ol><p class="muted">${t.stepsSafe}</p><div class="actions"><button type="button" class="main" data-do="close">${t.close}</button></div>`, t.stepsPhone); $('dialog').scrollTop = 0;
  };
}
