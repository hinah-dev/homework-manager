import type { Element, Root, RootContent } from "hast";
import { renderTree, stringifyNodes, type RenderOptions } from "./render-markdown";

type Item = { n: number; nodes: RootContent[] };
type Split = { before: RootContent[]; items: Item[]; after: RootContent[] };

const isElement = (node: RootContent, tagName: string): node is Element =>
  node.type === "element" && node.tagName === tagName;

/** 小問の番号のリスト。(i) や (a) のリストには className が付いている */
const isQuestionList = (node: RootContent): node is Element =>
  isElement(node, "ol") && !node.properties.className;

/** 1から続く小問ごとに分ける。リストが途中で切れても、番号が続いていれば1つの並びとみなす */
function splitItems(nodes: RootContent[]): Split {
  const before: RootContent[] = [];
  const items: Item[] = [];
  let rest: RootContent[] = [];
  for (const node of nodes) {
    if (isQuestionList(node) && Number(node.properties.start ?? 1) === items.length + 1) {
      items.at(-1)?.nodes.push(...rest);
      rest = [];
      for (const li of node.children) {
        if (li.type !== "element") continue;
        const n = items.length + 1;
        const list: Element = { ...node, properties: { start: n }, children: [li] };
        items.push({ n, nodes: [list] });
      }
    } else if (items.length === 0) before.push(node);
    else rest.push(node);
  }
  return { before, items, after: rest };
}

/** 解答を【理論】などの見出しで区切り、問題と同じ数の小問がある所を探す */
function splitSolution(root: Root, count: number): Split | null {
  const sections: { name: string; nodes: RootContent[] }[] = [{ name: "", nodes: [] }];
  for (const node of root.children) {
    if (isElement(node, "h2")) {
      const [text] = node.children;
      sections.push({ name: text?.type === "text" ? text.value : "", nodes: [] });
    }
    sections.at(-1)!.nodes.push(node);
  }
  const found = sections
    .map(({ name, nodes }, index) => ({ name, index, split: splitItems(nodes) }))
    .filter(({ name, split }) => split.items.length === count && !name.includes("理論"));
  const chosen = found.find(({ name }) => name.includes("解説")) ?? found[0];
  if (!chosen) return null;
  const nodesOf = (list: typeof sections) => list.flatMap(({ nodes }) => nodes);
  return {
    before: [...nodesOf(sections.slice(0, chosen.index)), ...chosen.split.before],
    items: chosen.split.items,
    after: [...chosen.split.after, ...nodesOf(sections.slice(chosen.index + 1))],
  };
}

/**
 * 問題文を入れた解答。小問の数が問題と解答で同じなら、小問ごとに問題と解答を並べる。
 * 分けられないときは、問題文の全体を解答の前に置く。
 */
export function renderWithQuestions(
  body: string,
  solution: string,
  options: Omit<RenderOptions, "solution">,
): string {
  const question = (nodes: RootContent[]) => {
    const html = stringifyNodes(nodes).trim();
    return html && `<div class="question">${html}</div>`;
  };
  const bodyTree = renderTree(body, options);
  const solutionTree = renderTree(solution, { ...options, solution: true });
  const asked = splitItems(bodyTree.children);
  const answered = asked.items.length > 0 ? splitSolution(solutionTree, asked.items.length) : null;
  if (!answered) return question(bodyTree.children) + stringifyNodes(solutionTree.children);
  return [
    // 小問の後の「ただし…」は全体への注意なので、初めの説明と一緒に出す
    question([...asked.before, ...asked.after]),
    stringifyNodes(answered.before),
    ...asked.items.map((item, i) => question(item.nodes) + stringifyNodes(answered.items[i].nodes)),
    stringifyNodes(answered.after),
  ].join("");
}
