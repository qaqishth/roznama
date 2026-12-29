import { LINES } from './icons.js?v=8a1df5a795';
import { t, lang } from './i18n.js?v=8a1df5a795';
import { band } from './score.js?v=8a1df5a795';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const $ = (id) => document.getElementById(id);
const paths = {
  play: '<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.500 1.500M16.900 16.900l1.500 1.500M18.400 5.600l-1.500 1.500M7.100 16.900l-1.500 1.500"/>', moon: '<path d="M19.500 14.500A8 8 0 1 1 10 4.300a6.500 6.500 0 0 0 9.500 10.200Z"/>', auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/>', user: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20c1-4.500 4-6 7.500-6s6.500 1.500 7.500 6"/>',
  dawn: '<path d="M3 17.500h18M7 17.500a5 5 0 0 1 10 0M12 9V4M9.500 6.500 12 4l2.500 2.500M4.500 12l1.500 1M19.500 12 18 13"/>', dusk: '<path d="M3 17.500h18M7 17.500a5 5 0 0 1 10 0M12 4v5M9.500 6.500 12 9l2.500-2.500M7 21h10"/>', haze: '<circle cx="9" cy="9" r="3.500"/><path d="M9 2.500v1M2.500 9h1M4.400 4.400l.7.700M13.600 4.400l-.7.700M9 19.500h8.500a3.500 3.500 0 0 0 .3-7 5 5 0 0 0-9.300 1.500A2.800 2.800 0 0 0 9 19.500Z"/>',
  target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r="1" fill="currentColor"/>', trend: '<path d="M4 4.500V19.500H20M7.500 15l4-4.500 3 2.500L20 6.500M15.800 6.500H20v4.200"/>', gift: '<path d="M4.500 11h15v9h-15ZM3.500 7.500h17V11h-17ZM12 7.500V20M12 7.500C9.500 7.500 7 7 7 5s3.500-2.500 5 2.500C13.500 2.500 17 3 17 5s-2.500 2.500-5 2.500Z"/>', drop: '<path d="M12 3.500c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11Z"/>', trophy: '<path d="M7 4h10v6a5 5 0 0 1-10 0ZM7 6H4c0 3 1 4.500 3 5M17 6h3c0 3-1 4.500-3 5M12 15v3M8.500 20.500h7M10 18h4"/>', fire: '<path d="M12 3c.5 4 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.200-3.800 2.200-5 .3 1.500 1 2.300 1.800 2.500C10.300 8.500 10.500 5.500 12 3Z"/>', egg: '<path d="M12 3.500c3.500 0 6.500 5.500 6.500 10a6.500 6.500 0 0 1-13 0c0-4.500 3-10 6.500-10Z"/><circle cx="12" cy="14" r="2.600"/>', bill: '<path d="M6 3h12v18l-2.400-1.600L13.200 21 12 20l-1.200 1-2.400-1.600L6 21ZM9 8h6M9 12h6"/>', shoe: '<path d="M3 16V8c2 1.500 4 1.500 5.500 0L14 13l5 1c2 .5 2.500 2 2.500 4H3ZM10.500 9.700 9 11.200M12.500 11.500 11 13"/>', lift: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>', jar: '<path d="M6 9c0-3 12-3 12 0v9c0 3-12 3-12 0ZM8 4h8M12 11v5M10 13.500h4"/>',
  today: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M8.500 12.300l2.500 2.500 4.700-5"/>', topics: '<path d="M4 7.500h16M4 12h16M4 16.500h10"/>', progress: '<path d="M6 19v-6M12 19V6M18 19v-9"/>', settings: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',
  next: '<path d="M9.500 6l6 6-6 6"/>', prev: '<path d="M14.500 6l-6 6 6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', remove: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>', cross: '<path d="M7.500 7.500l9 9M16.500 7.500l-9 9"/>', check: '<path d="M5.500 12.500l4.300 4.300L18.500 8"/>', more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.800"/>', star: '<path d="M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>',
  lock: '<rect x="6" y="11" width="12" height="9" rx="2.500"/><path d="M8.500 11V8.500a3.500 3.500 0 0 1 7 0V11"/>', repeat: '<path d="M5 11a7 7 0 0 1 12-4.500L19 8M19 4.500V8h-3.500M19 13a7 7 0 0 1-12 4.500L5 16M5 19.500V16h3.500"/>',
  goals: '<path d="M6 21V4M6 5h11l-2.500 4L17 13H6"/>', pen: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', book: '<path d="M5 5.500A2.500 2.500 0 0 1 7.500 3H19v15H7.500A2.500 2.500 0 0 0 5 20.500zM5 20.500A2.500 2.500 0 0 0 7.500 21H19"/>', coin: '<circle cx="12" cy="12" r="8.500"/><path d="M14.500 9.500c-.5-1-1.500-1.300-2.500-1.300-1.400 0-2.500.7-2.500 1.900 0 2.700 5.200 1.200 5.200 3.900 0 1.200-1.200 1.900-2.700 1.900-1.200 0-2.300-.5-2.700-1.500M12 6.500v11"/>', heart: '<path d="M12 19.500S4.500 15 4.500 9.500A3.800 3.800 0 0 1 12 8a3.800 3.800 0 0 1 7.500 1.500C19.500 15 12 19.500 12 19.500z"/>',
  bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15ZM10 20.500a2 2 0 0 0 4 0"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="2.600"/>',
};
/** how full a colour is follows the number itself: 59% sits a little past half way between the background and the colour */
export const tone = (p) => `data-band="${band(p)}" data-q="${Math.max(0, Math.min(100, Math.round(p || 0)))}"`;
const paint = (root) => { if (root.dataset?.q) root.style.setProperty('--q', `${root.dataset.q}%`); root.querySelectorAll?.('[data-q]').forEach((e) => e.style.setProperty('--q', `${e.dataset.q}%`)); };
new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(paint))).observe(document.body, { childList: true, subtree: true });
/* every topic keeps one colour across all pages */
const TINT = { pray: 1, sleep: 9, food: 4, sport: 2, pill: 8, read: 3, money: 6, work: 5, home: 7, heart: 8, star: 2, study: 3, code: 9, music: 5, travel: 3, family: 2, leaf: 4, paw: 7 };
/** day-score cells use one scale of four clearly different steps, two greens and two oranges; `tip` is what a hover, a focus or a tap shows */
export const tip = (text) => `data-tip="${esc(text)}"`;
export const heatKey = () => `<ul class="heat-key">${[4, 3, 2, 1].map((b) => `<li><i class="heat" data-band="${b}"></i><span><b dir="ltr">${['', '0–24%', '25–49%', '50–74%', '75–100%'][b]}</b> ${t.heat[b]}</span></li>`).join('')}<li><i class="heat none"></i><span>${t.heat[0]}</span></li></ul>`;
export const TINTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const tintOf = (topic) => topic?.tint || TINT[topic?.icon] || 7;
/** one colour for each weekday, Sunday first; the logo's petals use the same ones */
export const WEEK_TINT = [2, 8, 5, 3, 6, 1, 4];
export const hue = (topic) => `data-t="${tintOf(topic)}"`;
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${paths[n === 'next' && lang === 'ar' ? 'prev' : n === 'prev' && lang === 'ar' ? 'next' : n] || LINES[n]?.[0] || ''}</svg>`;
/** the calendar page of a day, with its number on it */
export const dayIcon = (day) => `<svg class="ic day-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 9.500h17M8 3v3.500M16 3v3.500"/><text x="12" y="18" text-anchor="middle">${+day.slice(8)}</text></svg>`;
export const iconButton = (name, label, attrs, cls = '') => `<button type="button" class="icon ${cls}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(name)}</button>`;
/* The mark: a flower with a petal for each day of the week; the petals colour in with the day. */
const petalAt = (i) => `<path d="M20 17.500C14.600 14 13.600 7 20 2.500C26.400 7 25.400 14 20 17.500Z" transform="rotate(${((i * 360) / 7).toFixed(2)} 20 20)" class="pt" ${`data-t="${[1, 4, 2, 8, 5, 3, 6][i]}"`}`;
export const logo = (p = 80) => `<span class="logo"><svg viewBox="0 0 40 40" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map((i) => `${petalAt(i)} style="--on:${(p / 100) * 7 >= i + 0.5 ? 1 : 0}"/>`).join('')}<circle cx="20" cy="20" r="3.400" class="pc"/></svg><b><i>${t.appA}</i><i>${t.appB}</i></b></span>`;
export const ring = (p, inner = '', cls = '') => `<span class="ring ${cls}" ${tone(p)}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" stroke-dasharray="${((p || 0) * 1.1938).toFixed(1)} 200"/></svg><b dir="ltr">${inner}</b></span>`;
export const meter = (p, cls = '') => `<div class="meter ${cls}" aria-hidden="true"><i ${tone(p)} style="width:${p}%"></i></div>`;

/* Every topic has its own picture; it fills like a glass as the topic moves. */
const SHAPES = {
  pray: '<path d="M4 21v-8h1.500C5.500 8 9 6 12 4.200 15 6 18.500 8 18.500 13H20v8h-6v-3.500a2 2 0 0 0-4 0V21Z"/><path d="M13.300.8a1.900 1.900 0 1 0 .3 2.900A2.200 2.200 0 0 1 13.300.8Z"/>', food: '<path d="M12 7c-2-1.800-7.500-1.500-8 4-.4 5 3 10.500 5.800 10.500.9 0 1.300-.5 2.200-.5s1.300.5 2.200.5C17 21.500 20.400 16 20 11c-.5-5.500-6-5.800-8-4Z"/><path d="M12 6c0-3 1.700-4.700 4.300-4.800C16.400 4 14.700 6 12 6Z"/>',
  sport: '<path d="M1.500 9.500h2V7h3.700v10H3.500v-2.500h-2ZM22.500 9.500h-2V7h-3.700v10h3.700v-2.500h2ZM8 10.500h8v3H8Z"/>', read: '<path d="M11.300 6C9 4.300 5.500 4 2 4.500V18.500c3.500-.5 7-.2 9.300 1.500ZM12.700 6c2.300-1.700 5.800-2 9.300-1.500V18.500c-3.500-.5-7-.2-9.300 1.500Z"/>',
  money: '<path d="M3 7.500A2.500 2.500 0 0 1 5.500 5H17v2.500h2.500A1.500 1.500 0 0 1 21 9v2h-4.500a3 3 0 0 0 0 6H21v1.500a1.500 1.500 0 0 1-1.500 1.500h-14A2.500 2.500 0 0 1 3 17.500Z"/><path d="M16.500 12.500H22v3h-5.500a1.500 1.500 0 0 1 0-3Z"/>', work: '<path d="M8 6V4.500A1.500 1.500 0 0 1 9.500 3h5A1.500 1.500 0 0 1 16 4.500V6h4.500A1.500 1.500 0 0 1 22 7.500V12c-6 2.700-14 2.700-20 0V7.500A1.500 1.500 0 0 1 3.500 6Zm2 0h4V5h-4ZM2 14.200c6 2.300 14 2.300 20 0v5.300a1.500 1.500 0 0 1-1.500 1.500h-17A1.500 1.500 0 0 1 2 19.500Z"/>',
  home: '<path d="M12 2.500 1.800 11.500H5V21h5v-6h4v6h5v-9.500h3.200Z"/>', heart: '<path d="M12 21S2.500 15.500 2.500 9A5 5 0 0 1 12 6.700 5 5 0 0 1 21.500 9C21.500 15.500 12 21 12 21Z"/>', star: '<path d="m12 2 3 6.500 7 .9-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.9Z"/>', study: '<path d="M12 3 .8 8.500 12 14l8-3.900V16h2V9.100ZM5 12.600V17c4 3.300 10 3.300 14 0v-4.400l-7 3.500Z"/>',
  code: '<path d="M3 4h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm6 4-4 4 4 4 1.400-1.400L7.800 12l2.600-2.600Zm6 0-1.400 1.400 2.600 2.600-2.600 2.600L15 16l4-4Z" fill-rule="evenodd"/>', music: '<path d="M9 4.500 20.500 2v13.500a3.300 3.300 0 1 1-2.500-3.200V6.800l-6.500 1.400v9.800A3.300 3.300 0 1 1 9 14.800Z"/>', travel: '<path d="m2 13 8-1L6.500 3.500H9l6 7.700 5-.7c2-.2 2.800 2 0 2.700l-5 1-6 7.300H6.500L10 14.500 5 15l-1.500 2H2l.8-3Z"/>', family: '<circle cx="8" cy="6" r="3.500"/><circle cx="17" cy="8" r="2.800"/><path d="M1.500 21c0-6 2.500-10 6.500-10s6.500 4 6.500 10ZM16 21c0-3.500-.6-6-1.500-7.700 5-2.300 8 1.700 8 7.700Z"/>', leaf: '<path d="M20.500 3C9 3 3.500 8 4 15.500L2.500 21l2 .5L6 18c9 2.500 15-3.500 14.500-15Z"/>', paw: '<ellipse cx="6" cy="9.500" rx="2.200" ry="3"/><ellipse cx="18" cy="9.500" rx="2.200" ry="3"/><ellipse cx="9.700" cy="5.500" rx="2.200" ry="3"/><ellipse cx="14.300" cy="5.500" rx="2.200" ry="3"/><path d="M12 11c-3.500 0-6.500 4-6 7 .5 2.500 3.500 2 6 2s5.500.5 6-2c.5-3-2.500-7-6-7Z"/>',
};
SHAPES.sleep = '<path d="M19.500 15.200A8.700 8.700 0 1 1 9.600 3.300a7.200 7.200 0 0 0 9.900 11.900Z"/><path d="M14 3h6.500v1.800L17 8.700h3.500v1.800H14V8.700l3.500-3.900H14Z"/>';
SHAPES.pill = '<path d="M4.200 12.300a5.300 5.300 0 0 1 0-7.500l.6-.6a5.300 5.300 0 0 1 7.500 0l3.300 3.300-8.100 8.100Zm4.400 4.400 8.100-8.100 3.100 3.100a5.300 5.300 0 0 1 0 7.500l-.6.6a5.300 5.300 0 0 1-7.500 0Z"/>';
export const ICONS = Object.keys(SHAPES);
export const badge = (name, p = 100, cls = '') => { const own = !SHAPES[name] && LINES[name], d = own ? own[0] : SHAPES[name] || SHAPES.star; if (own) cls += ' drawn'; return `<span class="badge ${cls}" ${tone(p)} style="--fill:${Math.max(0, 100 - (p || 0) * 0.92 - (p > 0 ? 8 : 0))}%" aria-hidden="true"><svg viewBox="0 0 24 24">${d}</svg><svg viewBox="0 0 24 24" class="full">${d}</svg></span>`; };
/* A day as a flower: a bud while it waits, wider and brighter as its score grows. */
export const bloom = (p, cls = '') => { const r = p == null ? 0 : 0.45 + (p / 100) * 0.55; return `<svg class="bloom ${cls}" viewBox="-22 -22 44 44" ${tone(p)} aria-hidden="true">${p ? `<g transform="scale(${r.toFixed(2)})">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cy="-12" rx="7.200" ry="9" transform="rotate(${a})"/>`).join('')}</g><circle r="${(4 + r * 2.6).toFixed(1)}" class="eye"/>` : '<circle r="6" class="bud"/>'}</svg>`; };
/* Petals fly out of a finished topic or day. */
export function burst(el, many) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect(), n = many ? 46 : 18;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), a = (i / n) * Math.PI * 2; p.className = 'petal'; p.dataset.band = 2 + (i % 4);
    p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + Math.min(r.height, innerHeight) / 2}px;--dx:${Math.cos(a) * (90 + (i % 5) * (many ? 60 : 26))}px;--dy:${Math.sin(a) * (70 + (i % 4) * (many ? 54 : 22)) - 40}px;--rot:${i * 47}deg`;
    document.body.append(p); setTimeout(() => p.remove(), 1300);
  }
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* pages are redrawn on every change; a value marked data-glide starts from where it was and moves to where it is */
const was = new Map();
export function glide(root) {
  const moved = [];
  root.querySelectorAll('[data-glide]').forEach((el) => { const k = el.dataset.glide, to = +el.dataset.g, from = was.get(k); was.set(k, to); if (from != null && from !== to && !calm()) { el.style.setProperty('--g', from); el.style.transition = 'none'; moved.push([el, to, from]); } });
  if (!moved.length) return; void root.offsetWidth;
  moved.forEach(([el, to]) => { el.style.transition = ''; el.style.setProperty('--g', to); });
}
/* a number that counts to its new value */
export function roll(el, key) {
  if (!el) return; const to = +el.dataset.n, from = was.get(key); was.set(key, to); if (from == null || from === to || calm()) return;
  const node = el.firstChild, t0 = performance.now(), step = (now) => { if (!el.isConnected) return; const k = Math.min(1, (now - t0) / 700); node.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); }; node.textContent = from; requestAnimationFrame(step);
}
/* "+1" that floats up from the finger */
export function floatUp(x, y, text) { if (calm()) return; const e = document.createElement('b'); e.className = 'float-up'; e.dir = 'ltr'; e.textContent = text; e.style.cssText = `left:${x}px;top:${y}px`; document.body.append(e); setTimeout(() => e.remove(), 900); }
let timer;
export function toast(message, undo) {
  const box = $('toast'); box.textContent = message; box.hidden = false; clearTimeout(timer);
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t.undo; b.onclick = () => { box.hidden = true; undo(); }; box.append(b); }
  timer = setTimeout(() => { box.hidden = true; }, 7000);
}
