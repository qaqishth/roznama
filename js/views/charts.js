// Chart drawings. Every colour is the progress scale; every chart reads right-to-left in Arabic.
import { t, lang } from '../i18n.js?v=71cd754e69';
import { band } from '../score.js?v=71cd754e69';
import { esc, hue, tip, tone } from '../ui.js?v=71cd754e69';
export const tell = (label, p) => `${label}: ${p == null ? t.noRecord : `${p}%`}`;
const flip = (x) => (lang === 'ar' ? 100 - x : x), f = (n) => +n.toFixed(2);

/** score over time, coloured by height, with the period before as a dotted line */
export function curve(id, list, before = []) {
  const at = (l) => l.map((p, i) => (p == null ? null : [flip(l.length > 1 ? (i / (l.length - 1)) * 100 : 50), 100 - p])).filter(Boolean), pts = at(list.map((b) => b.p)), old = at(before);
  const smooth = (q) => q.map(([x, y], i) => { if (!i) return `M${f(x)} ${f(y)}`; const [a, b] = q[i - 1], m = (a + x) / 2; return `C${f(m)} ${f(b)} ${f(m)} ${f(y)} ${f(x)} ${f(y)}`; }).join('');
  const stops = [[0, 1], [25, 1], [38, 2], [62, 3], [85, 4], [100, 5]].map(([o, b]) => `<stop offset="${o}%" stop-color="var(--s${b})"/>`).join('');
  const line = smooth(pts), area = pts.length > 1 ? `${line}L${f(pts.at(-1)[0])} 100L${f(pts[0][0])} 100Z` : '';
  return `<div class="curve"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="g-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="0">${stops}</linearGradient></defs><path class="grid" d="M0 25H100M0 50H100M0 75H100"/><path d="${area}" fill="url(#g-${id})" opacity=".32"/>${old.length > 1 ? `<path class="old" d="${smooth(old)}"/>` : ''}<path class="now" d="${line}" stroke="url(#g-${id})"/></svg><div class="spots" data-tells="t-${id}">${list.map((b, i) => `<button type="button" id="${id}-${i}" data-do="column" data-tell="${esc(tell(b.label, b.p))}" aria-label="${esc(tell(b.label, b.p))}">${b.p == null ? '' : `<i ${tone(b.p)} style="bottom:${b.p}%"></i>`}</button>`).join('')}</div></div><div class="ticks" aria-hidden="true">${list.map((b) => `<span>${b.tick}</span>`).join('')}</div><p class="tell" id="t-${id}" aria-live="polite">${esc(tell(list.at(-1).label, list.at(-1).p))}</p>`;
}
export const columns = (list, group) => `<div class="cols">${list.map((b, i) => `<button type="button" id="${group}-${i}" data-do="column" data-tell="${esc(tell(b.label, b.p))}" aria-label="${esc(tell(b.label, b.p))}"><em>${b.p ?? ''}</em><i ${tone(b.p)} style="height:${b.p == null ? 0 : Math.max(1.5, b.p * 0.86)}%"></i><span>${b.tick}</span></button>`).join('')}</div><p class="tell" aria-live="polite"></p>`;
/** done / X / not done, stacked per column */
export function outcome(list) {
  const top = Math.max(1, ...list.map((b) => b.done + b.x + b.open));
  return `<div class="stack">${list.map((b) => { const say = `${b.label}: ${t.oDone} ${b.done}${t.comma}${t.oX} ${b.x}${t.comma}${t.oOpen} ${b.open}`; return `<button type="button" data-do="column" data-tell="${esc(say)}" aria-label="${esc(say)}">${['open', 'x', 'done'].map((k) => (b[k] ? `<i class="o-${k}" style="height:${(b[k] / top) * 100}%"></i>` : '')).join('')}</button>`; }).join('')}</div>${list.length <= 12 ? `<div class="under-l">${list.map((b) => `<span>${esc(b.tick ?? b.label)}</span>`).join('')}</div>` : ''}<p class="tell" aria-live="polite"></p><p class="legend"><span><i class="o-done"></i>${t.oDone}</span><span><i class="o-x"></i>${t.oX}</span><span><i class="o-open"></i>${t.oOpen}</span></p>`;
}
/** one petal per topic */
export function flower(rows, avg) {
  const n = rows.length, petal = (r, w) => `M0 0C${f(w)} ${f(-r * 0.35)} ${f(w)} ${f(-r * 0.85)} 0 ${f(-r)}C${f(-w)} ${f(-r * 0.85)} ${f(-w)} ${f(-r * 0.35)} 0 0Z`, w = Math.min(34, 130 / Math.max(n, 3));
  return `<div class="flower"><svg viewBox="-104 -104 208 208" role="img" aria-label="${esc(rows.map((r) => `${r.p.name} ${r.avg ?? 0}%`).join(t.comma))}">${rows.map((r, i) => { const a = f((i / n) * 360 * (lang === 'ar' ? -1 : 1)); return `<g ${hue(r.p)} ${tip(tell(r.p.name, r.avg ?? 0))} transform="rotate(${a})"><path class="ghost" d="${petal(100, w)}"/><path class="full" ${tone(r.avg)} d="${petal(24 + (r.avg ?? 0) * 0.76, w)}"/></g>`; }).join('')}<circle r="21" class="heart"/><text y="6.500" text-anchor="middle">${avg ?? 0}</text></svg><ul>${rows.map((r) => `<li ${hue(r.p)}><i ${tone(r.avg)}></i><span dir="auto">${esc(r.p.name)}</span><b dir="ltr">${r.avg ?? 0}%</b></li>`).join('')}</ul></div>`;
}
/** a plain line (weight, money): one series, an optional dotted plan, and its own scale */
export function lines(id, list, plan = [], unit = '') {
  const v = [...list.map((x) => x.v), ...plan].filter((x) => x != null), lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo) * 0.12 || 1, y = (n) => 100 - ((n - lo + pad) / (hi - lo + 2 * pad)) * 100;
  const path = (q) => q.map((n, i) => (n == null ? '' : `${i ? 'L' : 'M'}${f(flip(q.length > 1 ? (i / (q.length - 1)) * 100 : 50))} ${f(y(n))}`)).join('');
  const say = (x) => `${x.label}: ${x.v == null ? t.noRecord : `${x.v}${unit}`}`, last = [...list].reverse().find((x) => x.v != null);
  return `<div class="curve plainline"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="grid" d="M0 25H100M0 50H100M0 75H100"/>${plan.length ? `<path class="old" d="${path(plan)}"/>` : `<path class="under" d="${path(list.map((x) => x.v))}L${f(flip(100))} 100L${f(flip(0))} 100Z"/>`}<path class="now" d="${path(list.map((x) => x.v))}"/></svg><div class="spots" data-tells="t-${id}">${list.map((x, i) => `<button type="button" id="${id}-${i}" data-do="column" data-tell="${esc(say(x))}" aria-label="${esc(say(x))}">${x.v == null ? '' : `<i data-band="4" style="bottom:${f(100 - y(x.v))}%"></i>`}</button>`).join('')}</div></div><p class="tell" id="t-${id}" aria-live="polite">${last ? esc(say(last)) : ''}</p>`;
}
/** small bars against a limit or a target */
export function bars(id, list, mark, unit = '') {
  const top = Math.max(mark || 0, ...list.map((x) => x.v || 0)) * 1.08 || 1, say = (x) => `${x.label}: ${x.v}${unit}`;
  return `<div class="bars"><div data-tells="t-${id}">${list.map((x) => `<button type="button" data-do="column" data-tell="${esc(say(x))}" aria-label="${esc(say(x))}"><i data-band="${x.b}" style="height:${((x.v || 0) / top) * 100}%"></i></button>`).join('')}</div>${mark ? `<span style="bottom:${(mark / top) * 100}%"></span>` : ''}</div><p class="tell" id="t-${id}" aria-live="polite">${esc(say(list.at(-1)))}</p>`;
}
const polar = (r, a) => [f(50 + r * Math.cos(a)), f(50 + r * Math.sin(a))];
/** half-circle dial */
export function gauge(p, big, small = '', b = band(p)) {
  const L = Math.PI * 40, v = Math.min(100, Math.max(0, p || 0));
  return `<div class="gauge" data-band="${b}"><svg viewBox="0 0 100 58" aria-hidden="true"><path d="M10 52A40 40 0 0 1 90 52"/><path class="v" d="M10 52A40 40 0 0 1 90 52" stroke-dasharray="${f((v / 100) * L)} ${f(L)}"/></svg><strong><bdi>${big}</bdi></strong>${small ? `<span>${small}</span>` : ''}</div>`;
}
/** one arc per task, longest outside */
export function arcs(rows) {
  const L = 0.75, ring = (i) => 44 - i * 8;
  return `<div class="arcs"><svg viewBox="0 0 100 100" aria-hidden="true">${rows.map((r, i) => { const R = ring(i), C = 2 * Math.PI * R; return `<g ${r.hue || ''} ${tip(`${r.name}: ${r.right}`)} transform="rotate(-90 50 50)${lang === 'ar' ? ' translate(0 100) scale(1 -1)' : ''}"><circle cx="50" cy="50" r="${R}" stroke-dasharray="${f(C * L)} ${f(C)}"/><circle class="v" ${tone(r.p)} cx="50" cy="50" r="${R}" stroke-dasharray="${f(Math.max(0.5, C * L * (r.p / 100)))} ${f(C)}"/></g>`; }).join('')}</svg><ol>${rows.map((r) => `<li ${r.hue || ''}><i ${tone(r.p)}></i><span>${esc(r.name)}</span><b>${r.right}</b></li>`).join('')}</ol></div>`;
}
/** circles sized by value, packed around the biggest */
export function bubbles(rows) {
  const top = Math.max(...rows.map((r) => r.v)), put = [];
  for (const r of rows) {
    const R = 13 + 15 * Math.sqrt(r.v / top); let best = null;
    if (!put.length) best = [0, 0]; else for (let d = 0; !best && d < 120; d += 2) for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2 + 0.5, x = Math.cos(a) * d * 1.5, y = Math.sin(a) * d * 0.72; if (put.every((q) => Math.hypot(q.x - x, q.y - y) >= q.R + R + 1.5)) { best = [x, y]; break; } }
    put.push({ ...r, R, x: best[0], y: best[1] });
  }
  const x0 = Math.min(...put.map((q) => q.x - q.R)), x1 = Math.max(...put.map((q) => q.x + q.R)), y0 = Math.min(...put.map((q) => q.y - q.R)), y1 = Math.max(...put.map((q) => q.y + q.R)), W = x1 - x0, H = y1 - y0;
  return `<div class="bubbles" style="aspect-ratio:${f(W)}/${f(H)};--w:${f(W / H)}">${put.map((q) => `<div ${q.hue || ''} ${tip(`${q.name}: ${q.right}`)} data-band="${q.b}" style="left:${f(((q.x - q.R - x0) / W) * 100)}%;top:${f(((q.y - q.R - y0) / H) * 100)}%;width:${f(((q.R * 2) / W) * 100)}%;--z:${f(q.R / 28)}"><b>${esc(q.name)}</b><span>${q.right}</span></div>`).join('')}</div>`;
}
/** seven wings, one per weekday */
export function rose(list) {
  const n = list.length, gap = 0.035, wing = (r, i) => { const a = ((i / n) * Math.PI * 2 + gap) * (lang === 'ar' ? -1 : 1) - Math.PI / 2, b = (((i + 1) / n) * Math.PI * 2 - gap) * (lang === 'ar' ? -1 : 1) - Math.PI / 2, s = lang === 'ar' ? 0 : 1, [x1, y1] = polar(9, a), [x2, y2] = polar(r, a), [x3, y3] = polar(r, b), [x4, y4] = polar(9, b); return `M${x1} ${y1}L${x2} ${y2}A${f(r)} ${f(r)} 0 0 ${s} ${x3} ${y3}L${x4} ${y4}A9 9 0 0 ${1 - s} ${x1} ${y1}Z`; };
  return `<div class="rose"><svg viewBox="0 0 100 100" role="img" aria-label="${esc(list.map((x) => tell(x.label, x.p)).join(t.comma))}">${list.map((x, i) => { const m = (((i + 0.5) / n) * Math.PI * 2) * (lang === 'ar' ? -1 : 1) - Math.PI / 2, r = 13 + ((x.p ?? 0) / 100) * 34, [tx, ty] = polar(Math.max(22, r - 7), m); return `<path class="ghost" ${tip(tell(x.label, x.p))} d="${wing(47, i)}"/><path ${tip(tell(x.label, x.p))} ${tone(x.p)} d="${wing(r, i)}"/><text x="${tx}" y="${f(ty + 2.4)}" text-anchor="middle">${x.p ?? ''}</text>`; }).join('')}</svg><ol>${list.map((x) => `<li><i ${tone(x.p)}></i><span>${x.label}</span><b dir="ltr">${x.p ?? '–'}${x.p == null ? '' : '%'}</b></li>`).join('')}</ol></div>`;
}
/** half ring in parts, with the whole in the middle */
export function parts(rows, big, small) {
  const sum = rows.reduce((a, r) => a + r.v, 0) || 1, L = Math.PI * 40; let off = 0;
  return `<div class="gauge parts"><svg viewBox="0 0 100 58" aria-hidden="true">${rows.map((r) => { const len = (r.v / sum) * L, s = `<path class="${r.c}" d="M10 52A40 40 0 0 1 90 52" stroke-dasharray="${f(Math.max(0, len - 1.5))} ${f(L * 2)}" stroke-dashoffset="${f(-off)}"/>`; off += len; return s; }).join('')}</svg><strong><bdi>${big}</bdi></strong><span>${small}</span></div><ul class="split-l">${rows.map((r) => `<li><i class="${r.c}"></i>${r.name}<b><bdi>${r.right}</bdi></b></li>`).join('')}</ul>`;
}
/** a ring of days by how full they were: counts holds one number per level, empty to full */
const PARTS = ['0%', '0–24%', '25–49%', '50–74%', '75–100%'];
export function palette(counts) {
  const sum = counts.reduce((a, b) => a + b, 0), R = 42, C = 2 * Math.PI * R; let off = 0;
  return `<div class="donut"><svg viewBox="0 0 110 110" aria-hidden="true"><g transform="rotate(-90 55 55)">${counts.map((c, b) => { if (!c) return ''; const len = (c / sum) * C, s = `<circle cx="55" cy="55" r="${R}" class="heat" ${tip(`${PARTS[b]}: ${t.daysN(c)}`)} data-band="${b}" stroke-dasharray="${f(Math.max(0, len - 2))} ${f(C)}" stroke-dashoffset="${f(-off)}"/>`; off += len; return s; }).join('')}</g></svg><ul>${counts.map((c, b) => (c ? `<li><i class="heat" data-band="${b}"></i><span dir="ltr">${PARTS[b]}</span><b>${t.daysN(c)}</b></li>` : '')).join('')}</ul></div>`;
}
/** a small filled trend, with the period before as a dotted line */
export function spark(list, was) {
  const v = list.map((x) => x ?? 0), X = (i) => f(flip(v.length > 1 ? (i / (v.length - 1)) * 100 : 50)), line = v.map((y, i) => `${i ? 'L' : 'M'}${X(i)} ${f(100 - y * 0.94)}`).join('');
  return `<svg class="spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="${line}L${X(v.length - 1)} 100L${X(0)} 100Z"/><path class="top" d="${line}"/>${was == null ? '' : `<path class="was-l" d="M0 ${f(100 - was * 0.94)}H100"/>`}</svg>`;
}
/** a soft line with its goal, and only the points that matter written on it */
export function wave(id, list, goal, unit = '') {
  const v = list.map((x) => x.v), lo = Math.min(goal, ...v), hi = Math.max(goal, ...v), pad = (hi - lo) * 0.18 || 1, X = (i) => flip(6 + (v.length > 1 ? (i / (v.length - 1)) * 88 : 44)), Y = (n) => 92 - ((n - lo + pad) / (hi - lo + 2 * pad)) * 84;
  const line = v.map((n, i) => { if (!i) return `M${f(X(0))} ${f(Y(n))}`; const m = (X(i - 1) + X(i)) / 2; return `C${f(m)} ${f(Y(v[i - 1]))} ${f(m)} ${f(Y(n))} ${f(X(i))} ${f(Y(n))}`; }).join(''), mark = (i, cls) => `<b class="${cls}" style="left:${f(X(i))}%;top:${f(Y(v[i]))}%"><bdi>${v[i]}${unit}</bdi></b>`;
  return `<div class="kg-line"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="${line}L${f(X(v.length - 1))} 100L${f(X(0))} 100Z"/><path class="aim" d="M0 ${f(Y(goal))}H100"/><path class="ln" d="${line}"/></svg>${list.map((x, i) => `<i style="left:${f(X(i))}%;top:${f(Y(x.v))}%" ${tip(`${x.label}: ${x.v}${unit}`)} class="${i === v.length - 1 ? 'last' : ''}"></i>`).join('')}${mark(0, 'first')}${v.length > 1 ? mark(v.length - 1, 'end') : ''}<em style="top:${f(Y(goal))}%">${t.hGoal(`<bdi>${goal}${unit}</bdi>`)}</em></div>`;
}
