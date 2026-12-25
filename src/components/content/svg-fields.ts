/**
 * 問題文や解答の中の SVG を、文章と別の欄で直せるように分ける。
 * 文章には、図の代わりに「［SVGの図1］」の印を置く。保存する形は変えない。
 */
export type SvgFigure = { n: number; svg: string };
export type SplitText = { text: string; figures: SvgFigure[] };

const SVG =
  /^([ \t]*)(?:```[ \t]*(?:svg|xml|html)?[ \t]*\n[ \t]*(<svg[\s>][^]*?<\/svg>)[ \t]*\n[ \t]*```|(<svg[\s>][^]*?<\/svg>))[ \t]*$/gm;

export const figureMark = (n: number) => `［SVGの図${n}］`;

/** すでに分けた図があれば、その続きの番号を付ける */
export function splitFigures(markdown: string, known: SvgFigure[] = []): SplitText {
  const figures = [...known];
  const text = markdown.replace(
    SVG,
    (_, indent: string, fenced: string | undefined, raw: string | undefined) => {
      const n = Math.max(0, ...figures.map((f) => f.n)) + 1;
      figures.push({ n, svg: fenced ?? raw! });
      return indent + figureMark(n);
    },
  );
  return { text, figures };
}

/** 印を図に戻す。文章に印のない図は入らない */
export function joinFigures({ text, figures }: SplitText): string {
  return text.replace(/［SVGの図(\d+)］/g, (mark, n: string) => {
    return figures.find((f) => f.n === Number(n))?.svg ?? mark;
  });
}
