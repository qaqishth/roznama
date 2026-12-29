// The same store the pages already use, kept in step with the database.
// Every change is written on the device first, then sent; what couldn't be sent waits and goes out later.
import { KINDS, Store, VERSION } from './store.js?v=33945aaab6';
const ALL = ['prefs', ...KINDS], BATCH = 200, PAGE = 1000;
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const drop = (k) => { try { localStorage.removeItem(k); } catch {} };
const offline = (e) => !navigator.onLine || e?.name === 'AuthRetryableFetchError' || e?.status === 0 || /fetch|network|load failed/i.test(e?.message || '');

export class OnlineStore extends Store {
  constructor(db) { super(); Object.assign(this, { online: true, db, uid: '', dirty: new Set(), sent: new Map(), cursor: '', loading: true, recovering: false, saving: 'ok', stuck: false, was: {} }); }
  get mode() { return 'mine'; }
  get key() { return `roznama-${this.uid}`; }
  load() { Object.assign(this, this.blank(), { prefs: { lang: 'ar', look: 'system', ...read('roznama-gate') }, user: null }); }
  tell() { this.subs.forEach((f) => f()); }

  /* ---- opening and closing an account ---- */
  async open() {
    this.db.auth.onAuthStateChange((event, session) => setTimeout(() => {
      if (event === 'PASSWORD_RECOVERY') { this.recovering = true; this.shut(); }
      else if (event === 'SIGNED_OUT') this.shut();
      else if (session && !this.recovering && session.user.id !== this.uid) this.enterAs(session.user);
    }, 0));
    addEventListener('online', () => this.sync()); addEventListener('visibilitychange', () => (document.hidden ? this.push() : this.sync()));
    const { data } = await this.db.auth.getSession(); if (this.recovering) return;
    if (data?.session) await this.enterAs(data.session.user); else { this.loading = false; this.tell(); }
  }
  shut() { clearTimeout(this.timer); const { lang, look } = this.prefs; Object.assign(this, { uid: '', who: '', user: null, dirty: new Set(), sent: new Map(), cursor: '', loading: false, stuck: false, saving: 'ok', was: {} }); Object.assign(this, this.blank()); this.prefs = { lang, look }; this.tell(); }
  async enterAs(user) {
    if (this.uid === user.id) return; const { lang, look } = this.prefs;
    this.uid = this.who = user.id; Object.assign(this, this.blank(), { dirty: new Set(), sent: new Map(), cursor: '', user: null, loading: true, stuck: false, was: {} }); this.prefs = { lang, look };
    const kept = read(this.key);
    if (kept?.data) { for (const k of ALL) this[k] = kept.data[k] || {}; this.dirty = new Set(kept.dirty); this.cursor = kept.cursor || ''; this.was = kept.was || {}; this.mark0(); this.user = { email: user.email }; this.loading = false; this.tell(); return this.sync(); }
    this.tell(); this.mail = user.email; return this.first(user);
  }
  /** a device that never saw this account waits for the database; only an account with nothing in it gets the starting topics */
  async first(user) {
    const uid = user.id, rows = await this.pull(); if (this.uid !== uid) return;
    if (rows == null) { this.stuck = true; this.tell(); return; }
    this.user = { email: user.email }; this.loading = this.stuck = false;
    if (!rows) { this.fresh(); return this.changed(); }
    this.keep(); this.tell();
  }
  retry() { this.stuck = false; this.tell(); return this.db.auth.getSession().then(({ data }) => (data?.session ? this.first(data.session.user) : this.shut())); }

  /* ---- noticing changes: an item that isn't the very object that was sent last has changed ---- */
  * items() { yield ['prefs', 'main', this.prefs]; for (const kind of KINDS) for (const id of Object.keys(this[kind])) yield [kind, id, this[kind][id]]; }
  mark0() { this.sent = new Map(); for (const [kind, id, data] of this.items()) this.sent.set(`${kind}/${id}`, data); }
  changed() {
    if (!this.user) { write('roznama-gate', { lang: this.prefs.lang, look: this.prefs.look }); return this.tell(); }
    const seen = new Set(); for (const [kind, id, data] of this.items()) { const key = `${kind}/${id}`; seen.add(key); if (this.sent.get(key) !== data) { if (!this.dirty.has(key)) this.was[key] = this.sent.get(key) ?? null; this.sent.set(key, data); this.dirty.add(key); } }
    for (const key of this.sent.keys()) if (!seen.has(key)) { this.sent.delete(key); this.dirty.add(key); }
    if (this.dirty.size) this.saving = 'wait'; this.keep(); this.tell(); clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 500);
  }
  keep() { write(this.key, { v: VERSION, cursor: this.cursor, dirty: [...this.dirty], was: this.was, data: Object.fromEntries(ALL.map((k) => [k, this[k]])) }); write('roznama-gate', { lang: this.prefs.lang, look: this.prefs.look }); }
  at(key) { const i = key.indexOf('/'), kind = key.slice(0, i), id = key.slice(i + 1); return { kind, id, data: kind === 'prefs' ? this.prefs : this[kind]?.[id] }; }

  /* ---- sending and receiving; one at a time ---- */
  async push() {
    if (this.busy) return this.busy.then(() => this.dirty.size && this.push()); if (!this.uid || !this.dirty.size) return true;
    const uid = this.uid; this.busy = (async () => {
      // what another device wrote meanwhile comes in first, so the two are joined instead of one erasing the other
      if ((await this.pull()) == null) { if (this.uid !== uid) return false; return this.later(false); }
      while (this.dirty.size && this.uid === uid) {
        const keys = [...this.dirty].slice(0, BATCH), sending = keys.map((k) => this.at(k)), rows = sending.map(({ kind, id, data }) => ({ user_id: uid, kind, id, data: data ?? {}, gone: data == null }));
        let error; try { ({ error } = await this.db.from('items').upsert(rows, { onConflict: 'user_id,kind,id' })); } catch (e) { error = e; }
        if (this.uid !== uid) return false;
        if (error) return this.later(!offline(error));
        keys.forEach((k, i) => { if (this.at(k).data === sending[i].data) { this.dirty.delete(k); delete this.was[k]; } });
      }
      this.saving = 'ok'; this.failed = false; this.keep(); this.tell(); return true;
    })();
    try { return await this.busy; } finally { this.busy = null; }
  }
  later(failed) { this.saving = 'wait'; this.failed = failed; this.keep(); clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 20000); this.tell(); return false; }
  /** both sides changed one item: this device's own edits stay, everything else comes from the database */
  join(key, theirs) {
    const { kind, id, data: mine } = this.at(key), base = this.was[key] || {}; if (!mine) return; const out = { ...theirs };
    for (const k of new Set([...Object.keys(mine), ...Object.keys(base)])) if (JSON.stringify(mine[k]) !== JSON.stringify(base[k])) { if (mine[k] === undefined) delete out[k]; else out[k] = mine[k]; }
    if (JSON.stringify(out) === JSON.stringify(mine)) return; this.was[key] = theirs; this.sent.set(key, out); if (kind === 'prefs') this.prefs = out; else this[kind] = { ...this[kind], [id]: out }; return true;
  }
  /** brings what changed since last time; anything still waiting to be sent from here is joined with it. Gives the number of rows, or null when it couldn't */
  async pull() {
    const uid = this.uid, since = this.cursor ? new Date(Date.parse(this.cursor) - 10000).toISOString() : null; let n = 0, last = this.cursor, touched = false;
    for (let from = 0; ; from += PAGE) {
      let q = this.db.from('items').select('kind,id,data,gone,updated_at').order('updated_at').order('kind').order('id').range(from, from + PAGE - 1); if (since) q = q.gt('updated_at', since);
      let data, error; try { ({ data, error } = await q); } catch (e) { error = e; } if (error || this.uid !== uid) return null;
      for (const r of data) {
        const key = `${r.kind}/${r.id}`; n++; if (r.updated_at > last) last = r.updated_at; if (!ALL.includes(r.kind)) continue; if (this.dirty.has(key)) { if (!r.gone && this.join(key, r.data)) touched = true; continue; }
        const now = this.at(key).data; if (r.gone ? now == null : now && JSON.stringify(now) === JSON.stringify(r.data)) continue; touched = true;
        if (r.kind === 'prefs') { this.prefs = { ...r.data }; this.sent.set(key, this.prefs); }
        else if (r.gone) { const { [r.id]: _, ...rest } = this[r.kind]; this[r.kind] = rest; this.sent.delete(key); }
        else { this[r.kind] = { ...this[r.kind], [r.id]: r.data }; this.sent.set(key, r.data); }
      }
      if (data.length < PAGE) break;
    }
    this.cursor = last; this.news = touched; return n;
  }
  async sync() { if (!this.uid || !this.user) return; await this.push(); if ((await this.pull()) != null && this.user) { this.keep(); if (this.news) this.tell(); } }

  /* ---- accounts ---- */
  fault(e) { const c = e?.code || '', m = e?.message || ''; return offline(e) ? 'net' : c === 'invalid_credentials' ? 'wrong' : c === 'email_not_confirmed' ? 'confirm' : c === 'weak_password' ? 'weak' : c === 'user_already_exists' || c === 'email_exists' ? 'taken' : c === 'same_password' ? 'same' : /rate_limit/.test(c) || e?.status === 429 ? 'slow' : /not.authorized/i.test(c + m) ? 'closed' : 'other'; }
  async signIn(email, password) { const { data, error } = await this.db.auth.signInWithPassword({ email, password }); if (error) return { error: this.fault(error) }; await this.enterAs(data.user); return {}; }
  async signUp(email, password) {
    const room = await this.db.rpc('has_room'); if (room.error) return { error: offline(room.error) ? 'net' : 'other' }; if (!room.data) return { go: 'full' };
    const { data, error } = await this.db.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } }); if (error) return { error: this.fault(error) };
    if (!data.session) return { go: 'confirm' }; await this.enterAs(data.user); return {};
  }
  async sendReset(email) { const { error } = await this.db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); return error ? { error: this.fault(error) } : { go: 'sent' }; }
  async newPassword(password) { const { data, error } = await this.db.auth.updateUser({ password }); if (error) return { error: this.fault(error) }; this.recovering = false; await this.enterAs(data.user); return {}; }
  /** the copy on this device is removed once everything reached the database */
  async signOut() { const key = this.key; await this.push(); const clean = !this.dirty.size; await this.db.auth.signOut({ scope: 'local' }); if (clean) drop(key); if (this.uid) this.shut(); }
  /** the address and key a phone shortcut needs to send today's steps; a new key turns the old one off */
  async stepKey() { const { data, error } = await this.db.rpc('new_step_key', { zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }); return error ? { error: this.fault(error) } : { key: data, url: `${this.db.supabaseUrl}/rest/v1/rpc/log_steps`, api: this.db.supabaseKey }; }
  async deleteAccount() { const key = this.key, { error } = await this.db.rpc('delete_me'); if (error) return { error: this.fault(error) }; this.dirty.clear(); drop(key); await this.db.auth.signOut({ scope: 'local' }).catch(() => {}); if (this.uid) this.shut(); return {}; }
}
