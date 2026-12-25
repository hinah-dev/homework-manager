/** 科目の色。よく使う科目は決めておき、ほかの科目は名前から決めて、いつも同じ色にする */
const KNOWN: [name: string, badge: string, border: string][] = [
  ["数学", "bg-blue-700", "border-l-blue-700"],
  ["物理", "bg-orange-700", "border-l-orange-700"],
  ["化学", "bg-emerald-700", "border-l-emerald-700"],
  ["英語", "bg-pink-700", "border-l-pink-700"],
];
const OTHERS: [badge: string, border: string][] = [
  ["bg-cyan-700", "border-l-cyan-700"],
  ["bg-red-800", "border-l-red-800"],
  ["bg-indigo-700", "border-l-indigo-700"],
  ["bg-lime-800", "border-l-lime-800"],
  ["bg-stone-600", "border-l-stone-600"],
];

/** 「応用数学」「物理学」のように、よく使う科目の名前を含むものは同じ色にする */
export function subjectColor(subject: string): { badge: string; border: string } {
  const known = KNOWN.find(([name]) => subject.includes(name));
  if (known) return { badge: known[1], border: known[2] };
  const code = [...subject].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const [badge, border] = OTHERS[code % OTHERS.length];
  return { badge, border };
}
