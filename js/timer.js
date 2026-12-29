// Time spent on a task, by a running clock or by a start and an end written afterwards. No DOM here.
import { iso } from './dates.js?v=8a1df5a795';
/** minutes in one unit of the task, or 0 when it isn't counted in time */
export function perUnit(task) { if (task.flex === 'shift') return 60; const u = JSON.stringify(task.sched?.at(-1)?.unit || ''); return /دقيق|دقايق|دقائق|"min|minute/i.test(u) ? 1 : /ساعة|ساعات|"h(ou)?rs?"|hour/i.test(u) ? 60 : 0; }
/** what a stretch of time adds to the task: whole minutes, or hours to three minutes */
export const adds = (ms, per) => (per === 60 ? Math.round(ms / 18e4) / 20 : Math.round(ms / 6e4));
const DAY = 864e5, stamp = (day, hm) => new Date(`${day}T${hm}:00`).getTime();
/** two clock times on a day become real moments. A start later than now was last night; an end before its start is after midnight.
    `end` empty means it is still going, which only makes sense today */
export function stretch(day, start, end, now, today) {
  if (!/^\d\d:\d\d$/.test(start || '')) return { error: 'start' }; let s = stamp(day, start); if (day === today && s > now) s -= DAY;
  if (!end) return day === today ? { start: s, end: null, day: iso(new Date(s)) } : { error: 'end' };
  if (!/^\d\d:\d\d$/.test(end)) return { error: 'end' }; let e = stamp(iso(new Date(s)), end); if (e <= s) e += DAY; if (e > now + 6e4) return { error: 'future' };
  return { start: s, end: Math.min(e, now), day: iso(new Date(s)) };
}
export const elapsed = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), two = (n) => String(n).padStart(2, '0'); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
