// The one place the pages read and write through. The preview keeps data in this browser;
// at launch the same methods are backed by the online database, and no page changes.
import { coreItems } from './core.js?v=9915d9d6a4';
import { today } from './dates.js?v=9915d9d6a4';
import { blank as firstVisit } from './first.js?v=9915d9d6a4';
export const KINDS = ['topics', 'tasks', 'days', 'goals', 'plans', 'weights', 'books', 'expenses', 'meals', 'foods', 'reads', 'cats', 'wishes', 'rewards', 'sizes'];
export const VERSION = 12;
/** data saved by an older version gets what came later: the vitamins, and ten cups of water */
function upgrade(d, seed) {
  if ((d.v || 1) >= VERSION) return d;
  // PREVIEW ONLY: the made-up account also gets a shopping list and the good weeks behind its rewards
  if (d.user?.email === 'demo@roznama.app' && d.topics?.work && !d.wishes) { const s = seed?.(); if (s) { Object.assign(d, { wishes: s.wishes, rewards: s.rewards }); d.topics.project = s.topics.project; for (const x of ['build', 'steps', 'name']) d.tasks[x] = s.tasks[x]; for (const x of s.great) if (d.days?.[x]) d.days[x] = { ...d.days[x], ...s.days[x] }; } }
  if (d.user?.email === 'demo@roznama.app' && d.topics?.work && !d.topics.sleep) { const s = seed?.(); if (s) { d.topics.sleep = s.topics.sleep; d.goals['g-sleep'] = s.goals['g-sleep']; d.days[today()] = { ...d.days[today()], 'off:wake': 1 }; for (const x of ['bed', 'wake']) d.tasks[x] = s.tasks[x]; } }
  if ((d.v || 1) >= 2) return Object.assign(d, { v: VERSION }); d.v = VERSION; const now = today(), core = coreItems(now);
  if (d.topics && !d.topics.vits && Object.values(d.topics).some((x) => x.core)) { d.topics.vits = { ...core.topics.vits, order: 3.5 }; for (const x of Object.values(core.tasks)) if (x.topic === 'vits') d.tasks[x.id] = x; }
  const w = d.tasks?.water; if (w?.sched?.at(-1)?.target === 8) d.tasks.water = { ...w, sched: [...w.sched.filter((s) => s.from < now), { ...w.sched.at(-1), from: now, target: 10 }] };
  return d;
}
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, clean = (email) => String(email || '').trim().toLowerCase();
/**
 * Every account has a drawer of its own, named after its email; signing in only ever opens that one drawer.
 * The preview has no server, so it can't check a password. Online, the same rule is enforced by the database.
 */
export class Store {
  constructor(seed, own) { this.seed = seed; this.own = own; this.subs = new Set(); this.who = read('roznama-who') || ''; this.load(); }
  get mode() { return this.who === 'demo' ? 'demo' : 'mine'; }
  get key() { return this.who === 'demo' ? 'mashtal-preview-1' : this.who === this.own?.email ? 'roznama-mine-1' : `roznama-u-${this.who}`; }
  load() {
    if (!this.who) { Object.assign(this, this.blank(), { prefs: { lang: 'ar', look: 'system', ...read('roznama-gate') }, user: null }); return; }
    const owner = this.who === this.own?.email; let d = read(this.key); if (d && owner) d = this.own.patch(d);
    if (d) Object.assign(this, this.blank(), upgrade(d, this.seed));
    else if (this.mode === 'demo') Object.assign(this, this.blank(this.seed?.()));
    else if (owner) { const m = this.own(); Object.assign(this, this.blank(m)); this.prefs = { ...this.prefs, touched: m.touched, reading: m.reading }; }
    else { this.prefs = { lang: this.prefs?.lang || 'ar', look: this.prefs?.look || 'system' }; this.fresh(); }
    this.user = { email: this.who === 'demo' ? 'demo@roznama.app' : this.who };
  }
  /** opens an account's drawer and closes the one that was open; nothing is copied between them */
  enter(who) { if (who === this.who) return; const { lang, look } = this.prefs; this.who = who; write('roznama-who', who); this.prefs = { lang, look }; this.load(); if (!who) this.prefs = { lang, look }; this.changed(); }
  blank(d) { return { user: null, prefs: this.prefs || { lang: 'ar', look: 'system' }, ...Object.fromEntries(KINDS.map((k) => [k, d?.[k] || {}])) }; }
  /** a new account starts empty, with the guide that fills it step by step */
  fresh() { Object.assign(this, Object.fromEntries(KINDS.map((k) => [k, {}]))); const { tour, ...rest } = this.prefs; this.prefs = { ...rest, guide: firstVisit() }; }
  reset(withSeed) { this.enter('demo'); if (withSeed) { const { guide, tour, ...rest } = this.prefs; this.prefs = rest; } if (withSeed) Object.assign(this, this.blank(this.seed?.())); else this.fresh(); this.user = { email: 'demo@roznama.app' }; this.changed(); }
  changed() { if (this.who) { const { user, prefs } = this; write(this.key, { v: VERSION, user, prefs, ...Object.fromEntries(KINDS.map((k) => [k, this[k]])) }); } else write('roznama-gate', { lang: this.prefs.lang, look: this.prefs.look }); this.subs.forEach((f) => f()); }
  subscribe(f) { this.subs.add(f); }
  list(kind) { return Object.values(this[kind]); }
  put(kind, item) { this[kind] = { ...this[kind], [item.id]: item }; this.changed(); }
  drop(kind, id) { const { [id]: _, ...rest } = this[kind]; this[kind] = rest; this.changed(); }
  mark(day, taskId, value) { this.prefs = { ...this.prefs, touched: Date.now() }; this.days = { ...this.days, [day]: { ...this.days[day], [taskId]: value } }; this.changed(); }
  /** several items of one kind in a single change; an entry of zero pages is dropped */
  putAll(kind, items) { const all = { ...this[kind] }; for (const x of items) if (x.n === 0) delete all[x.id]; else all[x.id] = x; this[kind] = all; this.changed(); }
  /** the monthly saving is a transfer that adds when done and never costs when it isn't */
  setSaving(amount, dom) { const id = 'move', old = this.tasks[id]; if (amount > 0) this.put('tasks', { paid: {}, from: today(), order: 90, ...old, id, topic: 'money', title: { ar: 'تحويل الادخار', en: 'Move savings' }, type: 'bill', saving: true, amount, dom }); else if (old) this.drop('tasks', id); }
  /** plans are kept as versions, so a change counts from today on */
  setPlan(kind, plan) { const from = today(), old = this.plans[kind]?.versions || []; this.put('plans', { id: kind, versions: [...old.filter((v) => v.from < from), { ...plan, from }] }); }
  setPref(k, v) { this.prefs = { ...this.prefs, [k]: v }; this.changed(); }
  /** everything the account holds, for a backup file; and the way back, which replaces what is there */
  backup() { return { app: 'roznama', v: VERSION, at: new Date().toISOString(), prefs: this.prefs, ...Object.fromEntries(KINDS.map((k) => [k, this[k]])) }; }
  restore(d) {
    const box = (x) => x && typeof x === 'object' && !Array.isArray(x), ok = d?.app === 'roznama' && KINDS.every((k) => d[k] === undefined || (box(d[k]) && Object.entries(d[k]).every(([id, x]) => box(x) && /^[\w:.-]{1,120}$/.test(id)))) && box(d.topics);
    if (!ok) return false; const { user } = this, { lang, look } = this.prefs, data = upgrade({ ...structuredClone(d), user: this.user });
    Object.assign(this, this.blank(data), { user }); this.prefs = { ...(box(d.prefs) ? d.prefs : {}), lang, look }; this.changed(); return true;
  }
  async signIn(email) { this.enter(clean(email)); return {}; }
  async signUp(email) { this.enter(clean(email)); return {}; }
  async sendReset() { return {}; }
  async signOut() { this.enter(''); }
  /* the drawer stays as an empty one, so deleted data never comes back by signing in again */
  async deleteAccount() { this.fresh(); this.prefs = { lang: this.prefs.lang, look: this.prefs.look }; this.changed(); this.enter(''); }
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
