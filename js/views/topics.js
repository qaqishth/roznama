import { t, cash, dShort, local } from '../i18n.js?v=c0e6c41904';
import { isFinished, isLive, lastRun, scheduleOn } from '../score.js?v=c0e6c41904';
import { badge, esc, icon, iconButton, hue, tip, tone } from '../ui.js?v=c0e6c41904';
import { picture, startCard } from './day.js?v=c0e6c41904';
import { goalBlock } from './goals.js?v=c0e6c41904';
export function describe(task, book) {
  if (task.type === 'bill') return `${cash(task.amount)}${t.comma}${t.monthly(task.dom)}`;
  if (task.type === 'once') return isFinished(task) ? t.finishedOn(dShort(lastRun(task).to)) : [book.onToday(task) ? t.inToday : t.onceLabel, task.due && t.until(dShort(task.due))].filter(Boolean).join(t.comma);
  const s = scheduleOn(task, book.now) || task.sched?.[0] || {}, when = { day: () => t.daily, week: () => s.days.map((d) => t.wdShort[d]).join(t.comma), month: () => t.monthly(s.dom) }[s.kind]?.() ?? t.stopped;
  return [when, s.unit && (s.target ? t.goal(s.target, local(s.unit)) : local(s.unit)), task.bonus && t.bonusHint].filter(Boolean).join(t.comma);
}
/* topics, their tasks and their goals on one page; one switch turns every number to today, this month or this year */
export function topicsView(book, life, span) {
  const seg = `<div class="seg" role="group" aria-label="${t.period}">${['day', 'month', 'year'].map((k) => `<button type="button" id="span-${k}" data-do="span" data-span="${k}" aria-pressed="${k === span}">${t.spans[k]}</button>`).join('')}</div>`;
  const head = `<header class="page"><h1>${t.manage}</h1>${book.topics.length ? `${seg}<div class="actions"><button type="button" class="main" id="new-topic" data-do="new-topic">${t.addTopic}</button><button type="button" class="line" id="new-goal" data-do="new-goal">${t.newGoal}</button><button type="button" class="line" id="bulk" data-do="bulk">${t.addMany}</button></div>` : ''}</header>`;
  if (!book.topics.length) return head + startCard();
  const home = (g) => book.tasks.find((x) => g.tasks.includes(x.id))?.topic, goals = life.goals();
  const tile = (x) => { const v = x.type === 'once' || x.type === 'bill' || x.bonus ? null : life.habit(book, [x], span); return `<li class="tile set" ${tone(v)} ${tip(`${x.title}: ${v == null ? describe(x, book) : `${v}%${t.comma}${describe(x, book)}`}`)}><i class="fill" data-glide="set-${esc(x.id)}" data-g="${v ?? 0}" style="--g:${v ?? 0}"></i><button type="button" class="face" id="te-${esc(x.id)}" data-do="edit-task" data-id="${esc(x.id)}" aria-label="${t.edit}: ${esc(x.title)}"></button>${picture(x) ? `<span class="glyph">${icon(picture(x))}</span>` : ''}<b dir="auto">${esc(x.title)}</b>${v == null ? `<small>${esc(x.type === 'bill' ? cash(x.amount) : describe(x, book))}</small>` : `<strong dir="ltr">${v}%</strong>`}${iconButton('cross', `${t.remove}: ${x.title}`, `id="tr-${esc(x.id)}" data-do="remove-task" data-id="${esc(x.id)}"`, 'del')}</li>`; };
  const lost = goals.filter((g) => !book.topics.some((p) => p.id === home(g)));
  return `${head}<p class="muted sub-h">${t.spanHint[span]}</p><div class="panels">${book.topics.map((p) => {
    const all = book.of(p.id), live = all.filter((x) => isLive(x, book.now)).sort((a, b) => (a.type === 'rep' ? 0 : 1) - (b.type === 'rep' ? 0 : 1)), old = all.filter((x) => !live.includes(x)).reverse(), v = life.habit(book, all.filter((x) => x.type !== 'bill'), span);
    return `<section class="panel-t" ${hue(p)} ${tone(v)}><header><h2><button type="button" class="room" data-do="room" data-id="${esc(p.id)}" title="${t.openTopic}">${badge(p.icon, v)}<span>${esc(p.name)}</span>${icon('next')}</button></h2><strong dir="ltr">${v == null ? '' : `${v}%`}</strong>${iconButton('edit', `${t.edit}: ${p.name}`, `id="pe-${esc(p.id)}" data-do="edit-topic" data-id="${esc(p.id)}"`)}${iconButton('remove', `${t.remove}: ${p.name}`, `id="pr-${esc(p.id)}" data-do="remove-topic" data-id="${esc(p.id)}"`)}</header>${goals.filter((g) => home(g) === p.id).map((g) => goalBlock(book, life, g, span)).join('')}<ul class="tiles">${live.map(tile).join('')}<li class="tile new"><button type="button" id="ta-${esc(p.id)}" data-do="new-task" data-topic="${esc(p.id)}">${icon('plus')}${t.addTask}</button></li></ul>${old.length ? `<details id="old-${esc(p.id)}"><summary>${t.closed(old.length)}</summary><ul class="tiles">${old.map(tile).join('')}</ul></details>` : ''}</section>`;
  }).join('')}${lost.length ? `<section class="panel-t"><header><h2>${t.otherGoals}</h2></header>${lost.map((g) => goalBlock(book, life, g, span)).join('')}</section>` : ''}</div><p class="muted">${t.estimate}</p>`;
}
