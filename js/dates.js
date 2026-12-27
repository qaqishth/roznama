// Calendar days are plain "YYYY-MM-DD" strings in the person's own time zone.
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = (s) => new Date(`${s}T12:00`);
export const plus = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const today = () => iso(new Date());
export const range = (a, b) => { const out = []; for (let d = a; d <= b; d = plus(d, 1)) out.push(d); return out; };
export const weekday = (s) => toDate(s).getDay();
/** the week runs Friday to Thursday */
export const WEEK = [5, 6, 0, 1, 2, 3, 4];
export const weekStart = (s) => plus(s, -((weekday(s) + 2) % 7));
export const lastOfMonth = (s) => { const d = toDate(s); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
