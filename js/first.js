// The first visit, one small step at a time: pick topics, fill each with tasks, choose goals, add the numbers that need you.
// Nothing here is personal; it is the same for every new account, and everything can be changed later.
import { TASKS } from './core.js?v=eaca601604';
import { lang, local } from './i18n.js?v=eaca601604';
const N = (ar, en) => ({ ar, en }), MIN = N('دقيقة', 'min');
/* a ready task: key, title, chosen at first, hint, and its plan. A key found in core.js brings that task's own calculation */
const T = (key, title, on, hint, plan) => ({ key, title, on: !!on, hint, plan });
export const SECTIONS = [
  [N('الصحة', 'Health'), [
    { id: 'food', icon: 'food', name: N('أكل صحي', 'Healthy eating'), on: 1, about: N('سجل وجباتك، والكالوريز والبروتين بينحسبوا لحالهم', 'Log your meals; calories and protein add up by themselves'), goal: N('ألتزم بأكلي الصحي', 'Keep eating well'), tasks: [T('calories', N('الكالوريز', 'Calories'), 1, N('حدك اليومي من طولك ووزنك', 'Your daily limit from your height and weight')), T('protein', N('البروتين', 'Protein'), 0, N('كم غرام لازم باليوم', 'How many grams a day')), T('water', N('مي', 'Water'), 1, N('10 كاسات، كل كبسة كاسة', '10 cups, one press each')), T('veg', N('خضار أو فواكه', 'Fruit or vegetables'), 0), T('home', N('وجبة من البيت', 'A home-cooked meal'), 0)] },
    { id: 'sport', icon: 'sport', name: N('رياضة', 'Sport'), on: 1, about: N('حتى 10 دقايق بتفرق. الدقايق بتتجمع لأهدافك', 'Even 10 minutes count, and they add up towards your goals'), goal: N('أتحرك أكتر', 'Move more'), tasks: [T('train', N('تمرين', 'Workout'), 1, N('30 دقيقة، وبتقدر تغيرها', '30 minutes, change it any time')), T('walk', N('مشي', 'Walk'), 1, N('30 دقيقة', '30 minutes')), T('stretch', N('تمارين تمديد', 'Stretching'), 0)] },
    { id: 'sleep', icon: 'sleep', name: N('النوم', 'Sleep'), on: 1, about: N('النوم المنيح بيسهل كل إشي بعده', 'Good sleep makes everything after it easier'), goal: N('أنام منيح', 'Sleep well'), tasks: [T('bed', N('نوم الساعة 10', 'In bed by 10'), 1), T('wake', N('صحيان بكير', 'Up early'), 1), T('noscreen', N('بدون تلفون قبل النوم', 'No phone before bed'), 0)] },
    { id: 'vits', icon: 'pill', name: N('الفيتامينات', 'Vitamins'), about: N('اختار بس اللي بتاخده أصلاً أو وصفه الدكتور', 'Pick only what you already take or your doctor advised'), goal: N('ما أنسى فيتاميناتي', 'Never miss my vitamins'), tasks: [T('vit-d', N('فيتامين د', 'Vitamin D'), 1), T('vit-b12', N('فيتامين ب12', 'Vitamin B12'), 0), T('vit-c', N('فيتامين سي', 'Vitamin C'), 0), T('omega', N('أوميغا 3', 'Omega 3'), 0)] },
    { id: 'care', icon: 'heart', name: N('العناية بنفسي', 'Self-care'), about: N('وقت صغير إلك كل يوم', 'A little time for you each day'), goal: N('أهتم بنفسي', 'Look after myself'), tasks: [T('skin', N('روتين البشرة', 'Skin routine'), 1), T('teeth', N('تفريش الأسنان مرتين', 'Brush teeth twice'), 1), T('calm', N('10 دقايق هدوء', '10 quiet minutes'), 0)] }]],
  [N('الشغل والدراسة', 'Work and study'), [
    { id: 'work', icon: 'work', name: N('الشغل', 'Work'), on: 1, off: true, about: N('مهام أيام الشغل. أيام العطلة ما بتنقص سكورك، وإذا اشتغلت فيها بتزيده', 'Tasks for working days. Days off never cost points, and working on one adds some'), goal: N('ألتزم بشغلي', 'Keep up with work'), tasks: [T('plan', N('ترتيب مهام اليوم', 'Plan the day'), 1, N('5 دقايق أول الدوام', 'Five minutes at the start')), T('focus', N('شغل بتركيز', 'Focused work'), 1, N('60 دقيقة بدون مقاطعة', '60 minutes without breaks'), { unit: MIN, target: 60 }), T('mail', N('الرد على الرسائل', 'Answer messages'), 0)] },
    { id: 'study', icon: 'study', name: N('الدراسة', 'Study'), about: N('شوي كل يوم أحسن من ليلة الامتحان', 'A little daily beats the night before the exam'), goal: N('أدرس بانتظام', 'Study regularly'), tasks: [T('study', N('دراسة', 'Study'), 1, N('60 دقيقة', '60 minutes'), { unit: MIN, target: 60 }), T('review', N('مراجعة سريعة', 'Quick review'), 0), T('course', N('درس من كورس', 'One course lesson'), 0)] },
    { id: 'project', icon: 'star', name: N('مشروعي الخاص', 'My own project'), about: N('نص ساعة باليوم بتطلع مشروع كامل بسنة', 'Half an hour a day is a whole project in a year'), goal: N('أكبر مشروعي', 'Grow my project'), tasks: [T('step', N('شغل على المشروع', 'Work on it'), 1, N('30 دقيقة', '30 minutes'), { unit: MIN, target: 30 }), T('idea', N('كتابة الخطوة الجاي', 'Write the next step'), 0)] },
    { id: 'read', icon: 'read', name: N('قراءة', 'Reading'), about: N('بتسجل صفحاتك، ومنحكيلك متى بيخلص الكتاب', 'Log your pages and see when the book will end'), goal: N('أقرأ كل يوم', 'Read every day'), tasks: [T('pages', N('صفحات اليوم', "Today's pages"), 1, N('10 صفحات', '10 pages'))] }]],
  [N('الحياة', 'Life'), [
    { id: 'money', icon: 'money', name: N('المصاري', 'Money'), about: N('حد يومي من راتبك، وحصالة بتكبر', 'A daily limit from your salary and a piggy bank that grows'), goal: N('أصرف ضمن حدي', 'Spend inside my limit'), tasks: [T('spend', N('مصروف اليوم', "Today's spending"), 1, N('حدك اليومي بينحسب من الراتب', 'Your daily limit comes from your salary')), T('extra', N('جمعت زيادة', 'Extra saved'), 1, N('اختياري، وبيزيد السكور بس', 'Optional; it only adds points'))] },
    { id: 'home', icon: 'home', name: N('البيت', 'Home'), about: N('ترتيب صغير كل يوم بدل يوم كامل', 'A little each day instead of a whole day'), goal: N('بيتي مرتب', 'Keep my home tidy'), tasks: [T('tidy', N('ترتيب 10 دقايق', '10 minutes of tidying'), 1), T('wash', N('غسيل', 'Laundry'), 0, N('مرة بالأسبوع', 'Once a week'), 'week')] },
    { id: 'people', icon: 'family', name: N('أهلي وصحابي', 'Family and friends'), about: N('الناس اللي بتحبهم إلهم وقت بيومك', 'The people you love get a place in your day'), goal: N('وقت أكتر مع اللي بحبهم', 'More time with people I love'), tasks: [T('together', N('وقت مع العيلة', 'Family time'), 1), T('call', N('مكالمة حدا اشتقتله', 'Call someone you miss'), 1, N('مرة بالأسبوع', 'Once a week'), 'week')] },
    { id: 'pray', icon: 'pray', name: N('الصلاة', 'Prayer'), about: N('الصلوات الخمس، كل وحدة بكبسة', 'The five prayers, one press each'), goal: N('ألتزم بصلاتي', 'Keep my prayers'), tasks: [T('fajr', N('الفجر', 'Fajr'), 1), T('dhuhr', N('الظهر', 'Dhuhr'), 1), T('asr', N('العصر', 'Asr'), 1), T('maghrib', N('المغرب', 'Maghrib'), 1), T('isha', N('العشاء', 'Isha'), 1), T('baqara', N('سورة البقرة', 'Surah Al-Baqarah'), 0)] },
    { id: 'hobby', icon: 'music', name: N('هوايتي', 'A hobby'), about: N('إشي بتعمله لأنك بتحبه وبس', 'Something you do just because you love it'), goal: N('وقت لهوايتي', 'Make time for my hobby'), tasks: [T('fun', N('وقت للهواية', 'Hobby time'), 1, N('30 دقيقة', '30 minutes'), { unit: MIN, target: 30 })] }]],
];
export const CATALOG = SECTIONS.flatMap((x) => x[1]);
/* ---- the draft, kept with the account so a closed tab picks up where it stopped ---- */
export const blank = (extra = {}) => ({ step: 0, pick: Object.fromEntries(CATALOG.filter((c) => c.on).map((c) => [c.id, 1])), off: {}, mine: [], own: {}, goals: {}, days: lang === 'en' ? [6, 0] : [5, 6], ...extra });
export const all = (g) => [...CATALOG, ...g.mine], chosen = (g) => all(g).filter((c) => g.pick[c.id]);
export const isOn = (g, c, x) => g.off[`${c.id}/${x.key}`] ?? x.on, count = (g, c) => (c.tasks || []).filter((x) => isOn(g, c, x)).length + (g.own[c.id] || []).length;
const has = (g, id, key) => chosen(g).some((c) => c.id === id && c.tasks.some((x) => x.key === key && isOn(g, c, x)));
export const needs = (g) => [['health', 'heart', has(g, 'food', 'calories') || has(g, 'food', 'protein')], ['money', 'coin', has(g, 'money', 'spend')], ['book', 'book', has(g, 'read', 'pages')]].filter((x) => x[2]);
export const steps = (g) => ['hi', 'topics', ...chosen(g).map((c) => `t:${c.id}`), 'goals', ...(needs(g).length ? ['numbers'] : []), 'ready'];
export const goalOf = (g, c) => g.goals[c.id] ?? 80;

/** turns the draft into real topics, tasks and goals; what is already there is never touched */
export function build(store, g, day, newId) {
  const topics = [], tasks = [], goals = []; let o = 1 + Math.max(0, ...Object.values(store.topics).map((x) => (x.order < 1e6 ? x.order : 0)));
  const plan = (kind) => ({ every: { kind: 'day' }, workdays: { kind: 'week', days: [0, 1, 2, 3, 4, 5, 6].filter((d) => !g.days.includes(d)) }, weekly: { kind: 'week', days: [g.days[0] ?? 6] } }[kind] || { kind: 'day' });
  for (const c of chosen(g)) {
    if (store.topics[c.id] || !count(g, c)) continue; const core = TASKS.some((x) => x[1] === c.id), ids = []; let k = 0;
    topics.push({ id: c.id, icon: c.icon, name: c.name, order: o++, from: day, ...(core && { core: true }), ...(c.tint && { tint: c.tint }), ...(c.off && g.days.length && { off: g.days }) });
    for (const x of c.tasks || []) { if (!isOn(g, c, x)) continue;
      const own = TASKS.find((q) => q[0] === x.key && q[1] === c.id), m = own?.[3] || {}, id = own || ['bed', 'wake'].includes(x.key) ? x.key : `${c.id}-${x.key}`; if (store.tasks[id]) continue; ids.push(id);
      const body = own ? { core: true, ...(m.limit && { limit: m.limit, unit: m.unit }), ...(m.reach && { reach: m.reach, unit: m.unit }), ...(m.bonus && { bonus: true }) } : {}, amount = own && !m.limit && !m.reach && m.unit ? { unit: m.unit, target: m.target } : typeof x.plan === 'object' ? x.plan : {};
      tasks.push({ id, topic: c.id, title: x.title, type: 'rep', order: o * 100 + k++, ...body, sched: [{ from: day, ...plan(x.plan === 'week' ? 'weekly' : 'every'), ...amount }] }); }
    for (const x of g.own[c.id] || []) { const id = newId() + k; tasks.push(x.kind === 'once' ? { id, topic: c.id, title: x.title, type: 'once', order: o * 100 + k++, due: null, runs: [{ from: day, to: null, end: null }] } : { id, topic: c.id, title: x.title, type: 'rep', order: o * 100 + k++, sched: [{ from: day, ...plan(x.kind) }] }); if (x.kind !== 'once') ids.push(id); }
    const n = goalOf(g, c), linked = ids.filter((id) => id !== 'extra'); if (n && linked.length && !store.goals[`g-${c.id}`]) goals.push({ id: `g-${c.id}`, kind: 'commit', target: n, period: 'month', order: o, from: day, tasks: linked, title: c.goal || c.name });
  }
  if (tasks.some((x) => x.id === 'calories') && !store.goals['g-weight'] && store.plans.health) goals.push({ id: 'g-weight', kind: 'weight', period: 'month', order: o++, from: day, tasks: tasks.filter((x) => ['food', 'sport'].includes(x.topic) && x.type === 'rep').map((x) => x.id), title: N('أوصل لوزني', 'Reach my weight') });
  if (tasks.some((x) => x.id === 'pages') && !store.goals['g-book'] && Object.keys(store.books).length) goals.push({ id: 'g-book', kind: 'book', period: 'year', order: o++, from: day, tasks: ['pages'], title: N('كتب هالسنة', 'This year’s books') });
  return { topics, tasks, goals };
}
