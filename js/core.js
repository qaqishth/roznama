// The topics, tasks and goals every account starts with. They carry their own calculations
// (calories, spending, pages), so they live in code; people can still edit, stop or delete them.
export const TOPICS = [
  { id: 'pray', icon: 'pray', name: { ar: 'الصلاة', en: 'Prayer' } }, { id: 'food', icon: 'food', name: { ar: 'أكل صحي', en: 'Healthy eating' } }, { id: 'sport', icon: 'sport', name: { ar: 'رياضة', en: 'Sport' } },
  { id: 'vits', icon: 'pill', name: { ar: 'الفيتامينات', en: 'Vitamins' } }, { id: 'read', icon: 'read', name: { ar: 'قراءة', en: 'Reading' } }, { id: 'money', icon: 'money', name: { ar: 'المصاري', en: 'Money' } },
];
const N = (ar, en) => ({ ar, en });
export const TASKS = [
  ['fajr', 'pray', N('الفجر', 'Fajr')], ['dhuhr', 'pray', N('الظهر', 'Dhuhr')], ['asr', 'pray', N('العصر', 'Asr')], ['maghrib', 'pray', N('المغرب', 'Maghrib')], ['isha', 'pray', N('العشاء', 'Isha')], ['baqara', 'pray', N('سورة البقرة', 'Surah Al-Baqarah')],
  ['calories', 'food', N('الكالوريز', 'Calories'), { limit: 'calories', unit: N('كالوري', 'kcal') }], ['protein', 'food', N('البروتين', 'Protein'), { reach: 'protein', unit: N('غم', 'g') }], ['water', 'food', N('مي', 'Water'), { unit: N('كاسات', 'cups'), target: 10 }],
  ['train', 'sport', N('تمرين', 'Workout'), { unit: N('دقيقة', 'min'), target: 30 }], ['walk', 'sport', N('مشي', 'Walk'), { unit: N('دقيقة', 'min'), target: 30 }],
  ['vit-d', 'vits', N('فيتامين د', 'Vitamin D')], ['vit-b12', 'vits', N('فيتامين ب12', 'Vitamin B12')], ['vit-c', 'vits', N('فيتامين سي', 'Vitamin C')], ['omega', 'vits', N('أوميغا 3', 'Omega 3')],
  ['pages', 'read', N('صفحات اليوم', "Today's pages"), { unit: N('صفحة', 'pages'), target: 10 }],
  ['spend', 'money', N('مصروف اليوم', "Today's spending"), { limit: 'spend' }], ['extra', 'money', N('جمعت زيادة', 'Extra saved'), { bonus: true }],
];
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const GOALS = [
  { id: 'g-pray', kind: 'commit', target: 90, period: 'month', tasks: [...PRAYERS, 'baqara'], title: N('ألتزم بصلاتي', 'Keep my prayers'), note: N('90% من صلوات الشهر بوقتها، مع سورة البقرة', '90% of the month’s prayers, with Surah Al-Baqarah') },
  { id: 'g-weight', kind: 'weight', period: 'month', tasks: ['calories', 'protein', 'water', 'train', 'walk'], title: N('أوصل لوزني', 'Reach my weight'), note: N('الأكل والرياضة والمشي مع بعض بيوصلوني', 'Eating, training and walking get me there together') },
  { id: 'g-book', kind: 'book', period: 'year', tasks: ['pages'], title: N('كتب هالسنة', 'This year’s books'), note: N('أخلص الكتب اللي اخترتها لهالسنة', 'Finish the books I picked for this year') },
  { id: 'g-save', kind: 'save', period: 'year', target: 1200, tasks: ['spend', 'extra'], title: N('أدخر', 'Save money'), note: N('أصرف ضمن حدي اليومي، وأحول الادخار أول ما ينزل الراتب', 'Spend inside my daily limit and move savings on payday') },
  { id: 'g-fit', kind: 'sum', period: 'month', target: 900, tasks: ['train', 'walk'], title: N('أتحرك أكتر', 'Move more'), note: N('900 دقيقة تمرين ومشي بالشهر', '900 minutes of training and walking a month') },
];
export const CATEGORIES = { food: N('أكل', 'Food'), transport: N('مواصلات', 'Transport'), clothes: N('أواعي', 'Clothes'), shopping: N('تسوق', 'Shopping'), fun: N('طلعات', 'Going out'), home: N('البيت', 'Home'), health: N('صحة', 'Health'), gifts: N('هدايا', 'Gifts'), other: N('غير هيك', 'Other') };
/** fresh copies of the built-in items, starting on a day */
export function coreItems(from) {
  const topics = {}, tasks = {}, goals = {};
  TOPICS.forEach((x, i) => { topics[x.id] = { ...x, core: true, order: i + 1, from }; });
  TASKS.forEach(([id, topic, title, o = {}], i) => { tasks[id] = { id, topic, title, core: true, type: 'rep', order: i + 1, ...(o.limit && { limit: o.limit, unit: o.unit }), ...(o.reach && { reach: o.reach, unit: o.unit }), ...(o.bonus && { bonus: true }), sched: [{ from, kind: 'day', ...(!o.limit && !o.reach && o.unit && { unit: o.unit, target: o.target }) }] }; });
  GOALS.forEach((g, i) => { goals[g.id] = { ...g, core: true, order: i + 1, from }; });
  return { topics, tasks, goals };
}
