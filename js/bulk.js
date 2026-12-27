// Turns pasted text into topics and tasks. A plain line is a topic, a line starting with "-" is a task,
// and "|" separates how often and how much. Understands Arabic and English.
const digits = (s) => s.replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
export const norm = (s) => s.replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase();
const DAYS = { احد: 0, اثنين: 1, اتنين: 1, تنين: 1, ثلاثاء: 2, ثلاثا: 2, تلاتا: 2, اربعاء: 3, اربعا: 3, خميس: 4, جمعه: 5, سبت: 6, sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tuesday: 2, wed: 3, wednesday: 3, thu: 4, thursday: 4, fri: 5, friday: 5, sat: 6, saturday: 6 };

function option(task, raw) {
  const z = norm(raw); let m;
  if (/^(كل يوم|يومي|يوميا|daily|every day)$/.test(z)) task.kind = 'day';
  else if (/^(اليوم|today)$/.test(z)) task.today = true;
  else if ((m = z.match(/^(?:كل شهر|شهري|monthly|every month)(?: يوم| on)?\s*(\d+)?$/))) { task.kind = 'month'; task.dom = Math.min(31, Math.max(1, +m[1] || 1)); }
  else {
    const words = z.replace(/^(كل|every) /, '').split(/[،,\s/]+/).map((w) => w.replace(/^و(?=ال)/, '').replace(/^ال/, '')).filter((w) => w && !['يوم', 'و', 'and'].includes(w));
    if (words.length && words.every((w) => w in DAYS)) { task.kind = 'week'; task.days = [...new Set(words.map((w) => DAYS[w]))].sort(); }
    else if ((m = raw.match(/^(\d+)\s*(\D.*)$/)) && +m[1] > 0) { task.target = +m[1]; task.unit = m[2].trim().slice(0, 20); }
    else (task.unknown ||= []).push(raw);
  }
}
export function parseBulk(text) {
  const topics = [], orphans = []; let topic = null;
  for (const rawLine of text.split('\n')) {
    const line = digits(rawLine).trim(); if (!line) continue;
    const item = line.match(/^[-–—•*]\s*(.+)$/);
    if (!item) { const name = line.replace(/^#+\s*/, '').replace(/[:：]\s*$/, '').trim().slice(0, 60); if (!name) continue; topic = topics.find((t) => norm(t.name) === norm(name)); if (!topic) topics.push((topic = { name, tasks: [] })); continue; }
    if (!topic) { orphans.push(item[1]); continue; }
    const [title, ...opts] = item[1].split('|').map((s) => s.trim()); if (!title) continue;
    const task = { title: title.slice(0, 120), kind: 'once' }; opts.filter(Boolean).forEach((o) => option(task, o));
    if (task.unit && task.kind === 'once') task.kind = 'day';
    if (!topic.tasks.some((t) => norm(t.title) === norm(title))) topic.tasks.push(task);
  }
  return { topics, orphans };
}
