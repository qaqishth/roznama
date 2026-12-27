import { t, cash, dShort, local, num } from '../i18n.js?v=d17591ce61';
import { esc, icon, iconButton, tone } from '../ui.js?v=d17591ce61';
/** the sentence under a goal: what the current pace leads to */
export function outlookText(g, r, life) {
  if (r.setup) return t.noPlan;
  if (g.kind === 'weight') { const b = r.body; return b.low ? t.tooLow(b.floor) : [b.losing && b.month > 0 ? t.weightLine(b.month) : t.weightKeep, b.eta ? t.weightEta(dShort(b.eta)) : ''].filter(Boolean).join(t.comma); }
  if (g.kind === 'book') return r.books.left ? [t.bookLeft(num(r.books.left)), r.books.need <= life.pace() * 3 && t.needDaily(r.books.need), r.books.eta ? t.yearEta(dShort(r.books.eta)) : ''].filter(Boolean).join(t.comma) : t.st.reached;
  if (g.kind === 'project') return r.eta ? t.projEta(dShort(r.eta)) : '';
  if (g.kind === 'pay') return r.pct >= 100 ? t.st.reached : r.eta ? t.payEta(dShort(r.eta)) : '';
  if (g.kind === 'save') return r.pct >= 100 ? t.st.reached : t.saveLeft(cash(r.need - r.have));
  return local(g.note) || '';
}
/** a goal inside its topic's card: how far it is, and how well its tasks were kept in the chosen span */
export function goalBlock(book, life, g, span) {
  const r = life.share(book, g, span), id = esc(g.id), f = r.money ? cash : (n) => `${num(n, 1)}${r.unit || ''}${g.kind === 'project' ? ` ${t.hoursW}` : r.part === 'pages' ? ` ${t.pagesW}` : g.kind === 'weight' && r.part !== 'kept' ? ` ${t.kg}` : ''}`, plan = { weight: 'health', save: 'money', book: 'book' }[g.kind], o = g.kind === 'weight' && !r.setup && !r.part && r.body, kept = { day: r.today, month: r.month, year: r.year }[span];
  const ends = r.setup ? null : o ? [`${t.gFrom(f(o.start))}`, f(r.have), t.gTo(f(r.need))] : ['', `${f(r.have)}${g.kind === 'book' && !r.part ? ` ${t.booksW}` : ''}`, t.gNeed(f(r.need))];
  return `<div class="goal-b"><header>${icon('goals')}<h3>${esc(local(g.title))}</h3>${iconButton('edit', `${t.edit}: ${local(g.title)}`, `id="ge-${id}" data-do="edit-goal" data-id="${id}"`)}</header>${r.setup ? `<button type="button" class="main small" data-do="plan" data-kind="${r.setup}">${t.startPlan}</button>` : `<p class="way-p"><b dir="ltr">${r.pct}%</b> ${r.part === 'all' ? t.gDone : t.gShare[span]}<span>${r.part === 'kept' ? t.gByTasks : r.part === 'lost' ? t.gLost : ''}</span></p><div class="road" ${tone(r.pct)}><i data-glide="goal-${id}" data-g="${r.pct}" style="--g:${r.pct}"></i></div><p class="ends"><span><bdi>${ends[0]}</bdi></span><b><bdi>${ends[1]}</bdi></b><span><bdi>${ends[2]}</bdi></span></p><p class="why">${esc(outlookText(g, r, life))}</p><footer><span>${t.gKept[span]} <b dir="ltr">${kept ?? 0}%</b></span>${plan ? `<button type="button" class="text" data-do="plan" data-kind="${plan}">${plan === 'book' ? t.addBook : t.editPlan}</button>` : ''}${plan === 'book' ? `<button type="button" class="text" data-do="year-books">${t.yearPick}</button>` : ''}</footer>`}</div>`;
}
