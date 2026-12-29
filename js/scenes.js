// Drawn scenes inside the topics: the library, the body month by month, and the piggy bank.
import { t, cash, dLong, dMonth, dShort, lang, num } from './i18n.js?v=f0c34d5da7';
import { weekday } from './dates.js?v=f0c34d5da7';
import { band } from './score.js?v=f0c34d5da7';
import { CM, REWARD } from './life.js?v=f0c34d5da7';
import { badge, esc, icon, iconButton, tip, tone } from './ui.js?v=f0c34d5da7';
import { ART } from './world.js?v=f0c34d5da7';

const seedOf = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
const CLOTH = 7; // cloth colours for the covers, set in the stylesheet
const thing = (name, cls = '') => `<svg class="prop ${cls}" viewBox="0 0 60 60" aria-hidden="true">${ART[name]}</svg>`;

/* ---- library ---- */
const pct = (b) => (b.finished ? 100 : Math.floor((b.read / b.pages) * 100));
/* a book can wear its own colours: the main one, a second and a third, and how they sit on the cover */
const HEX = /^#[0-9a-f]{6}$/i, light = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function dress(look) {
  if (!look || !HEX.test(look.a)) return null; const { a } = look, b = HEX.test(look.b || '') ? look.b : a, c = HEX.test(look.c || '') ? look.c : a, at = (...s) => `linear-gradient(180deg,${s.join(',')})`;
  const art = { half: at(`${a} 50%`, `${b} 50%`), top: at(`${b} 15%`, `${a} 15%`), foot: at(`${a} 84%`, `${b} 84%`), both: at(`${b} 13%`, `${a} 13% 87%`, `${c} 87%`), fade: at(a, b) }[look.kind] || at(a, a);
  return `--c:${a};--c2:${light(a) > 0.24 ? '#23201b' : '#fff7e6'};--art:${art};`;
}
/* neighbours never share a cloth: the colour follows the order they were added */
function spine(b, current) {
  const k = seedOf(b.id + b.title), p = pct(b), w = Math.round(Math.min(58, 32 + b.pages / 22)), h = 128 + (k % 5) * 9;
  return `<li class="${current ? 'now' : ''} ${b.finished ? 'full' : ''}"><button type="button" class="spine ${b.look ? 'own' : `c${b.tone}`} d${k % 3}" id="bk-${esc(b.id)}" data-do="book" data-id="${esc(b.id)}" style="${dress(b.look) || ''}width:${w}px;height:${h}px" aria-label="${esc(b.title)}: ${b.finished ? t.doneOn(dShort(b.finished)) : t.pageOf(b.read, b.pages)}" title="${esc(b.title)}"><b>${esc(b.title)}</b>${b.finished || !b.read ? '' : `<span class="ribbon">${p}%</span>`}</button></li>`;
}
const shelf = (title, list, current, empty, props) => `<section class="row-s"><ul>${list.map((b) => spine(b, b.id === current)).join('') || `<li class="none">${empty}</li>`}${props}</ul>${title ? `<h3>${title}</h3>` : '<h3 aria-hidden="true">&nbsp;</h3>'}</section>`;
export function library(life, today, target) {
  const list = life.books().map((x, i) => ({ ...x, tone: i % CLOTH })), now = life.book(), b = now && { ...now, tone: list.find((x) => x.id === now.id).tone }, done = list.filter((x) => x.finished).sort((a, c) => (a.finished < c.finished ? -1 : 1)), open = list.filter((x) => !x.finished), k = b && seedOf(b.id + b.title);
  return `<section class="library w12">
    <div class="nook">${b ? `<button type="button" class="cover ${b.look ? 'own' : `c${b.tone}`} d${k % 3}" style="${dress(b.look) || ''}" data-do="book" data-id="${esc(b.id)}" aria-label="${esc(b.title)}"><b>${esc(b.title)}</b><i></i></button><div class="reading"><h2>${t.rNow}</h2><p><b>${pct(b)}%</b> ${t.pageOf(num(b.read), num(b.pages))}</p>
      <div class="step big" ${tone(target ? Math.min(100, (today / target) * 100) : today ? 100 : 0)}>${iconButton('minus', t.less, 'data-do="turn" data-by="-1"')}<span><b>${num(today)}</b> ${t.rTodayPages}</span>${iconButton('plus', t.moreOne, 'data-do="turn" data-by="1"')}<button type="button" class="five" data-do="turn" data-by="5">+5</button></div>
      <p class="fore">${b.eta ? `${t.bookEta(`<b>${dShort(b.eta)}</b>`)}${t.comma}${t.paceIs(num(b.pace, 1))}` : t.noPace}</p></div>` : `<div class="reading"><h2>${list.length ? t.rAllDone : t.rNone}</h2><p>${t.rPick}</p></div>`}</div>
    <div class="shelves">${open.length > 14 && open.some((x) => x.skip) ? shelf(t.shelfYear(open.filter((x) => !x.skip).length), open.filter((x) => !x.skip), b?.id, t.shelfOpenNone, thing('cat', 'cat')) + shelf(t.shelfLater(open.filter((x) => x.skip).length), open.filter((x) => x.skip), b?.id, '', '') : (() => { const n = Math.max(1, Math.ceil(open.length / 18)), per = Math.ceil(open.length / n); return Array.from({ length: n }, (_, i) => shelf(i ? '' : t.shelfOpen(open.length), open.slice(i * per, (i + 1) * per), b?.id, t.shelfOpenNone, i === n - 1 ? thing('cat', 'cat') : '')).join(''); })()}${shelf(t.shelfDone(done.length), done, null, t.shelfDoneNone, thing('plant'))}</div>
    <div class="lib-b"><button type="button" class="main" id="add-book" data-do="plan" data-kind="book">${t.addBook}</button><button type="button" class="line" id="year-books" data-do="year-books">${t.yearPick}</button></div></section>`;
}

/* ---- body: a plain mannequin whose width follows weight and height ---- */
function mannequin(x, sex, height) {
  const f = Math.max(-3.5, Math.min(9, x.bmi - 22.3)), m = sex === 'm'; let S = (m ? 25 : 20.5) + f * 0.42, C = (m ? 21.5 : 17) + f * 1.05, W = (m ? 18 : 13.8) + f * 1.6, H = (m ? 18.5 : 20.5) + f * 1.25, T = (m ? 8.8 : 9.6) + f * 0.75, K = 6.8 + f * 0.32, F = 6.8 + f * 0.3, aw = (m ? 9.6 : 8.4) + f * 0.42, L = 0; const face01 = 9.8 + Math.max(0, f) * 0.2;
  /* measured with a tape: each width comes from its own circumference (seen from the front, the middle is a little wider than round) */
  const c = x.cm; if (c) { const u = 232 / (height || 168) / (2 * Math.PI); H = c.hips * u * 1.12; W = c.waist * u * 1.15; L = c.belly ? Math.min(H, c.belly * u * 1.15) : 0; C = Math.max((c.chest || c.waist * 1.1) * u * 1.12, W + 0.8); if (c.thigh) T = c.thigh * u; if (c.calf) { F = c.calf * u; K = F * 1.02; } if (c.arm) aw = c.arm * u * 1.66; S = Math.max(S, C - 1); }
  const side = (s) => { const X = (n) => (50 + s * n).toFixed(1); return { X, leg: H * 0.5 }; };
  const half = (s) => { const { X, leg } = side(s); return `M${X(0)} 34L${X(4.6)} 34C${X(4.8)} 41 ${X(S * 0.7)} 42 ${X(S)} 47C${X(S)} 56 ${X(C + 0.8)} 62 ${X(C)} 70C${X(C - 0.6)} 80 ${X(W)} 84 ${X(W)} 92${L ? `C${X(W)} 97 ${X(L - 0.8)} 98 ${X(L)} 104C${X(L + 0.8)} 110 ${X(H)} 111 ${X(H)} 118` : `C${X(W)} 101 ${X(H)} 106 ${X(H)} 118`}C${X(H + 0.4)} ${c ? 140 : 134} ${X(leg + K + 1)} ${c ? 154 : 150} ${X(leg + K)} 168C${X(leg + K - 0.4)} 176 ${X(leg + F)} 182 ${X(leg + F - 0.4)} 192C${X(leg + F - 1)} 206 ${X(leg + 3.6)} 214 ${X(leg + 3.6)} 226L${X(leg + 7.5)} 232L${X(leg - 3.4)} 232L${X(leg - 3.2)} 224C${X(leg - 3.4)} 208 ${X(leg - F * 0.62)} 200 ${X(leg - F * 0.6)} 190C${X(leg - F * 0.6)} 180 ${X(leg - K * 0.8)} 176 ${X(leg - K * 0.8)} 168${c ? `C${X(leg - K * 0.86)} 158 ${X(Math.max(0.6, leg - T * 0.93))} 153 ${X(Math.max(0.6, leg - T * 0.99))} 142L${X(0.6)} 126` : `C${X(leg - K)} 152 ${X(Math.max(0.6, leg - T))} 140 ${X(0.6)} 126`}L${X(0)} 126Z`; };
  const arm = (s) => { const { X } = side(s); return `M${X(S - aw / 2 + 0.6)} 51C${X(S + 2.4)} 66 ${X(Math.max(S + 1, W + aw * 0.7))} 80 ${X(Math.max(S + 2.6, W + aw * 0.95))} 92C${X(Math.max(S + 2.6, W + aw * 0.95) * 2 - Math.max(S + 1, W + aw * 0.7))} 103 ${X(H + aw * 0.5 + 0.6)} 112 ${X(H + aw * 0.5 + 0.8)} 122`; };
  const back = m ? '' : '<path d="M50 3.500C35.500 3.500 33.500 15 34.500 27C35.500 41 29.500 55 31.500 73C32.500 82 38 87 43.500 84.500C47 83 48.500 80 50 80S53 83 56.500 84.500C62 87 67.500 82 68.500 73C70.500 55 64.500 41 65.500 27C66.500 15 64.500 3.500 50 3.500Z"/>';
  const hair = m ? '<path d="M39.500 18C37.500 4 62.500 4 60.500 18C58 12.500 54 11.500 48 12C44 12.300 41 14 39.500 18Z"/>' : '<path d="M50 4.500C39.500 4.500 36.500 13 38 26C43.500 22.500 48.500 17 50.500 10.500C53 17 57 22.500 62 26C63.500 13 60.500 4.500 50 4.500Z"/><path d="M38.800 21C35.500 34 36.500 44 34 57C33 67 38 73 41 67C44.500 58 43 47 42 38C41.300 31 41 26 40.300 21Z"/><path d="M61.200 21C64.500 34 63.500 44 66 57C67 67 62 73 59 67C55.500 58 57 47 58 38C58.700 31 59 26 59.700 21Z"/>';
  const face = `<path d="M45.500 27H54.500V37.500Q50 42 45.500 37.500Z"/><ellipse cx="50" cy="19.500" rx="${face01.toFixed(1)}" ry="12"/>`;
  const arms = (w) => `<g fill="none" stroke-linecap="round" stroke-width="${w.toFixed(1)}"><path d="${arm(1)}"/><path d="${arm(-1)}"/></g>`;
  return { edge: `<path d="${half(1)}${half(-1)}" stroke-width="2.4" stroke-linejoin="round"/>${arms(aw + 2.4)}`, shape: `<path d="${half(1)}${half(-1)}"/><g fill="none" stroke-linecap="round" stroke-width="${aw.toFixed(1)}"><path d="${arm(1)}"/><path d="${arm(-1)}"/></g>`, hair, back, face };
}
export function bodyScene(life, book) {
  const f = life.figures(book); if (!f) return '';
  const one = (x) => { const { shape, edge, hair, back, face } = mannequin(x, f.sex, f.height), top = 236 - x.fill * 2.32, when = x.i === 0 ? t.bNow : dMonth(x.from).split(' ').slice(0, -1).join(' ');
    return `<li class="${x.i === 0 ? 'now' : x.i > 0 ? `later${x.goal ? ' goal-f' : ''}` : 'past'}" ${tone(x.fill)}><svg viewBox="2 0 96 236" role="img" aria-label="${when}: ${num(x.kg, 1)} ${t.kg}، ${x.fill}%"><mask id="mq${x.i + 2}"><g fill="#fff" stroke="none">${shape.replace('<g fill="none"', '<g fill="none" stroke="#fff"')}</g></mask><g class="hair-b">${back}</g><g class="edge-b">${edge}</g><g mask="url(#mq${x.i + 2})"><rect x="0" width="100" height="236" class="ghost"/><rect x="0" y="${top.toFixed(1)}" width="100" height="${(236 - top).toFixed(1)}" class="fill-b"/></g><g class="skin">${face}</g><g class="look-f"><circle cx="46.200" cy="20.500" r="1.100"/><circle cx="53.800" cy="20.500" r="1.100"/><path d="M46.800 25.500Q50 28.300 53.200 25.500"/></g><g class="hair">${hair}</g></svg><b>${num(x.kg, 1)} <small>${t.kg}</small></b><span>${when}</span>${x.i > 0 ? (x.goal ? `<em>${t.bGoal}</em>` : '') : life.base > life.now ? `<em>${t.bSoon}</em>` : `<em>${t.bKept(x.fill)}</em>`}</li>`; };
  return `<div class="body-s"><ol style="--n:${f.list.length}">${f.list.map(one).join('')}</ol></div>`;
}

/* ---- savings: a glass piggy bank ---- */
export function piggy(have, goal, week, act = 'data-do="plan" data-kind="money"', hint = '') {
  const p = goal ? Math.min(100, Math.round((have / goal) * 100)) : have ? 34 : 0, top = 148 - p * 1.16, body = 'M48 92C48 58 82 38 122 38C140 38 154 42 166 49C172 41 182 37 191 38C189 45 188 51 187 57C193 63 197 70 200 78L212 80C216 81 218 84 218 88V104C218 108 216 111 212 112L201 115C196 124 189 131 180 137V152C180 155 178 157 175 157H161C158 157 156 155 156 152V146C142 149 112 149 98 146V152C98 155 96 157 93 157H79C76 157 74 155 74 152V136C58 126 48 110 48 92Z';
  return `<div class="piggy" ${tone(p)}><button type="button" ${act} aria-label="${t.mSaved} ${cash(have)}"><svg viewBox="22 4 206 160" aria-hidden="true"><defs><clipPath id="pig"><path d="${body}"/></clipPath></defs><g class="coin"><circle cx="118" cy="18" r="12"/><path d="M118 12v12M114.500 14.500h5a2.500 2.500 0 0 1 0 5h-3a2.500 2.500 0 0 0 0 5h5" /></g><path class="tail" d="M48 86c-10 2-16-4-13-10s11-3 8 3-12 6-16 1"/><path class="glass" d="${body}"/><g clip-path="url(#pig)"><path class="level" d="M20 ${top.toFixed(1)}q26 -7 52 0t52 0 52 0 52 0V170H20Z"/></g><path class="edge" d="${body}"/><path class="slot" d="M104 46h30"/><circle class="eye" cx="178" cy="76" r="3.800"/><path class="nose" d="M209 91v10"/><path class="ear" d="M163 52c4 6 10 9 17 9"/></svg><strong><bdi>${cash(have)}</bdi></strong></button><p>${goal ? `<b>${p}%</b> ${t.mOf(cash(goal))}` : ''}</p>${week ? `<p class="plus">${t.pigMonth(cash(week))}</p>` : `<p class="plus">${hint}</p>`}</div>`;
}
/** the shopping list: only what a good month opened buys from it, and every card fills as that amount gets closer to its price */
export function shop(life, book) {
  const purse = life.purse(book), all = life.wishes(), can = (w) => life.canPay(book, w), open = all.filter((w) => !w.debt && !life.over(w)).sort((a, b) => can(b) - can(a) || (b.must ? 1 : 0) - (a.must ? 1 : 0) || (a.rest ? 1 : 0) - (b.rest ? 1 : 0) || life.next(b) - life.next(a) || a.order - b.order), last = (w) => life.pays(w).at(-1)?.day || '', old = all.filter((w) => !w.debt && life.over(w)).sort((a, b) => (last(a) < last(b) ? 1 : -1)), r = purse.now;
  const debt = life.debt(), by = (w) => w.step || w.steps || w.rest, why = (w) => { const a = life.waits(w); return debt ? (w.must ? t.mustAfter(cash(life.next(w))) : t.afterDebt) : w.must ? t.nextMonthPay(cash(life.next(w))) : a ? t.afterThat(esc(a.name)) : w.steps && life.paidThisMonth(w) ? t.nextMonthPay(cash(life.next(w))) : w.rest ? t.restHint : t.buyLeft(cash(life.next(w) - purse.have)); };
  const wish = (w) => { const got = life.paid(w), n = life.next(w), p = w.rest ? 0 : by(w) ? Math.min(100, Math.round((got / w.price) * 100)) : debt ? 0 : Math.min(100, Math.round((purse.have / w.price) * 100)), id = esc(w.id), ok = can(w); return `<li class="wish ${ok ? 'can' : ''}"><i class="fill" data-glide="wish-${id}" data-g="${p}" style="--g:${p}"></i><button type="button" class="face" id="wi-${id}" data-do="edit-wish" data-id="${id}" aria-label="${t.edit}: ${esc(w.name)}"></button><b dir="auto">${esc(w.name)}</b><strong><bdi>${w.rest ? t.restTitle : cash(w.price)}</bdi></strong>${by(w) && !w.rest ? `<small class="got">${w.must && w.steps ? t.mustNo((w.pays || []).length + 1, w.steps.length) : t.paidOf(cash(got))}</small>` : ''}${ok ? `<button type="button" class="main small" id="buy-${id}" data-do="${by(w) ? 'pay' : 'buy'}" data-id="${id}">${w.rest ? t.buy : w.step ? t.paySession : by(w) ? t.payOne(cash(n)) : t.buy}</button>` : `<small>${why(w)}</small>`}</li>`; };
  /* a bought thing keeps its place in the list, at the end, ticked and dated */
  const had = (w) => `<li class="wish was"><span class="got-it">${icon('check')}</span><b dir="auto">${esc(w.name)}</b><strong><bdi>${cash(life.paid(w))}</bdi></strong><small>${t.boughtOn(dShort(last(w)))}</small>${iconButton('cross', `${t.remove}: ${w.name}`, `id="wd-${esc(w.id)}" data-do="drop-wish" data-id="${esc(w.id)}"`, 'del')}</li>`;
  const say = !r ? '' : r.saved <= 0 ? (debt ? t.monthDebt : t.monthEmpty) : r.pct >= REWARD ? t.monthOpens(cash(Math.round(r.saved * 2) / 2), cash(r.amount)) : t.monthShort(REWARD - r.pct, cash(Math.round(r.saved * 2) / 2));
  return `<div class="purse"><div class="purse-n">${icon('gift')}<p><span>${purse.have > 0 ? t.upTo : t.purse}</span><strong><bdi>${cash(purse.have)}</bdi></strong></p></div>${r ? `<ul class="chances one"><li><span>${t.thisMonth}</span><i class="road-r"><u style="width:${r.pct}%"></u><em></em></i><b dir="ltr">${r.pct}%</b><small>${say}</small></li></ul>` : ''}</div>
    ${purse.have > 0 && !debt ? `<div class="due"><p><b>${t.coversT}</b> ${covers(life.picks(purse.have))}</p></div>` : ''}
    ${all.length ? `<ul class="wishes">${open.map(wish).join('')}${old.map(had).join('')}</ul>` : `<p class="muted">${t.noWishes}</p>`}`;
}
const covers = (list) => `<span class="covers">${list.map((g) => `<span class="${g.rest ? 'rest' : ''}">${esc(g.name)} <bdi>${cash(Math.round(g.amount * 2) / 2)}</bdi></span>`).join('')}</span>`;
/** what a month of 90, 95 or 100% opens, and what that buys */
export function levels(life, book) {
  const u = life.usual(book); if (!u || !(u.saved > 0)) return '';
  return `<ol class="months-p levels">${[90, 95, 100].map((p) => { const a = life.opens(p, u.saved); return `<li><b><bdi dir="ltr">${p}%</bdi></b><strong><bdi>${cash(a)}</bdi></strong><ul>${life.picks(a, true).map((g) => `<li class="${g.rest ? 'rest' : ''}"><span>${esc(g.name)}</span><bdi>${cash(Math.round(g.amount * 2) / 2)}</bdi></li>`).join('')}</ul></li>`; }).join('')}</ol><p class="muted">${u.now ? t.levelsNow(cash(Math.round(u.saved * 2) / 2)) : t.levelsUsual(cash(Math.round(u.saved * 2) / 2))} ${u.must ? `${t.levelsMust(cash(u.must))} ` : ''}${t.levelsRule}</p>`;
}
/** what every salary takes off the debt, month after month */
export function payPlan(life) {
  return `<ol class="months-p">${life.forecast().map((r) => `<li><b>${r.opening ? t.inHand(dShort(r.end)) : t.salaryOf(dShort(r.from))}</b><small>${t.leaves(cash(Math.round(r.save * 2) / 2))}</small><ul>${r.got.map((g) => `<li class="${life.s.wishes[g.id]?.rest ? 'rest' : life.s.wishes[g.id]?.debt ? 'debt' : ''}"><span>${esc(g.name)}${g.n > 1 ? ` <bdi dir="ltr">×${g.n}</bdi>` : ''}</span><bdi>${cash(Math.round(g.amount * 2) / 2)}</bdi></li>`).join('')}</ul></li>`).join('')}</ol>`;
}
/** the weight and the centimetres expected at the end of each month */
export function monthsAhead(life) {
  const list = life.months(), some = Object.keys(CM).some((k) => life.size(k) != null); if (!list.length) return `<p class="muted">${t.weightKeep}</p>`;
  return `<ol class="months-b">${list.map((m) => `<li class="${m.goal ? 'goal-m' : ''}"><b>${dMonth(m.end)}</b><strong><bdi>${num(m.kg, 1)} ${t.kg}</bdi></strong><dl>${Object.entries(m.cm).filter(([, c]) => !some || c.at != null).map(([k, c]) => `<div><dt>${t.part[k]}</dt><dd><bdi dir="ltr">${c.at == null ? `−${num(c.less, 1)}` : num(c.at, 1)}</bdi></dd></div>`).join('')}</dl></li>`).join('')}</ol><p class="muted">${some ? t.sizesNow : t.sizesNone} ${t.sizesRough}</p>`;
}
/** one card per thing money goes to: its total so far, this month, and the monthly average */
export function totalCards(rows, names) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return `<ul class="totals">${rows.map((r) => { const n = names(r); return `<li title="${t.totAvg(cash(Math.round(r.avg)))}"><i style="--h:${Math.max(4, (r.total / max) * 100).toFixed(1)}%"></i>${badge(n.icon, 100)}<b>${esc(n.name)}</b><strong><bdi>${cash(r.total)}</bdi></strong><small>${t.totMonth(cash(r.month))}</small></li>`; }).join('')}</ul>`;
}

/* ---- health: today's four rings, the way to the goal, and the week as filling jars ---- */
const VITAL = { calories: ['fire', 1], protein: ['egg', 5], water: ['drop', 'w'], move: ['shoe', 2] };
export function rings(v, life) {
  const h = life.health(), rows = Object.keys(VITAL).filter((k) => v[k]), c = 2 * Math.PI * 26, part = { calories: () => [num(v.calories.v), `${num(h.limit)} ${t.kcalN}`], protein: () => [num(v.protein.v), `${num(h.protein)} ${t.gram}`], water: () => [v.water.v, `${v.water.goal} ${t.cupsW}`], move: () => [v.move.v, `${v.move.goal} ${t.minW}`] };
  return `<ul class="four">${rows.map((k) => { const [now, of] = part[k](), p = k === 'calories' ? Math.min(100, (v.calories.v / h.limit) * 100) : Math.min(100, v[k].p || 0); return `<li data-t="${VITAL[k][1]}" class="${v[k].over ? 'over' : ''}"><span class="r-one"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><circle class="v" cx="32" cy="32" r="26" data-glide="ring-${k}" data-g="${p.toFixed(1)}" style="--g:${p.toFixed(1)};--c:${c.toFixed(2)}"/></svg>${icon(VITAL[k][0])}</span><div><b>${t.vital[k]}</b><strong><bdi>${now}</bdi></strong><small>${t.outOf(of)}</small></div></li>`; }).join('')}</ul>`;
}
/** from the first weight to the goal, with a flag at every quarter */
export function trail(o) {
  if (!o.losing && !(o.start > o.goal)) return `<p class="muted">${t.weightKeep}</p>`;
  const all = Math.max(0.1, o.start - o.goal), p = Math.max(0, Math.min(100, ((o.start - o.kg) / all) * 100)), next = [25, 50, 75, 100].find((x) => p < x), kg = next == null ? 0 : +(o.kg - (o.start - (all * next) / 100)).toFixed(1);
  return `<div class="trail"><div class="way-line"><i style="width:${p.toFixed(1)}%"></i>${[25, 50, 75, 100].map((x) => `<span class="flag ${p >= x ? 'on' : ''}" style="inset-inline-start:${x}%" ${tip(`${x}%: ${num(o.start - (all * x) / 100, 1)} ${t.kg}`)}><svg viewBox="0 0 20 24" aria-hidden="true"><path d="M4 23V2" class="pole"/><path d="M4 2.500 17 6.500 4 11Z"/></svg></span>`).join('')}<b style="inset-inline-start:${p.toFixed(1)}%"><bdi>${num(o.kg, 1)}</bdi></b></div><p class="ends"><span><bdi>${num(o.start, 1)} ${t.kg}</bdi></span><b>${next == null ? t.trailDone : t.trailNext(num(kg, 1))}</b><span><bdi>${num(o.goal, 1)} ${t.kg}</bdi></span></p></div>`;
}
/** seven days by four habits; every jar fills from the bottom */
export function board(book, life, days) {
  const cell = (k, d) => { const v = life.vital(book, d)[k], day = dLong(d); if (!v) return `<i class="jar none" ${tip(`${day}: ${t.offDay}`)}></i>`;
    /* calories are kept or not, and only once the day is over */
    if (k === 'calories') { const kept = v.logged && !v.over; return d === book.now ? `<i class="jar wait" ${tip(`${day}: ${t.calWait}`)}></i>` : `<i class="jar ${kept ? 'full' : 'miss'}" ${tip(`${day}: ${v.logged ? `${num(v.v)} ${t.kcalN}${v.over ? `${t.comma}${t.calMiss}` : ''}` : t.noRecord}`)}><u style="height:${kept ? 100 : 0}%"></u>${kept ? icon('check') : ''}</i>`; }
    const say = k === 'calories' ? (v.logged ? `${num(v.v)} ${t.kcalN}` : t.noRecord) : k === 'protein' ? `${num(v.v)} ${t.gram}` : k === 'water' ? t.of(v.v, v.goal) : `${v.v} ${t.minW}`; return `<i class="jar ${v.over ? 'over' : ''} ${v.p >= 100 ? 'full' : ''}" ${tip(`${day}: ${say}`)}><u style="height:${v.over ? 100 : Math.max(0, Math.min(100, v.p || 0))}%"></u>${v.p >= 100 && !v.over ? icon('check') : ''}</i>`; };
  return `<div class="board-h"><span></span>${days.map((d) => `<em class="${d === book.now ? 'now' : ''}">${t.wdShort[weekday(d)]}</em>`).join('')}<em></em>${Object.entries(VITAL).map(([k, [ic, tint]]) => { const full = days.filter((d) => { const v = life.vital(book, d)[k]; return v && !v.over && (k === 'calories' ? v.logged && d !== book.now : v.p >= 100); }).length; return `<div class="row-b" data-t="${tint}"><b>${icon(ic)}<span>${t.vital[k]}</span></b>${days.map((d) => cell(k, d)).join('')}<strong dir="ltr">${full}/7</strong></div>`; }).join('')}</div>`;
}
