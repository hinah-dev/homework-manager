/**
 * 小問 (1. や (1)) と場合分け ((i) や (a)) を、Markdown の入れ子の番号付きリストに直す。
 *
 * AI や手書きの原稿では、小問の続きの行や別行の数式が字下げされていないことが多い。
 * そのまま Markdown にすると続きがリストの外に出て、番号より左に表示されてしまう。
 */

type Kind = "number" | "roman" | "alpha";
type Level = { kind: Kind; last: number; width: number };
type Marker = { kind: Kind; n: number; rest: string; native: boolean };

/** Markdown の番号は数字だけなので、(i) と (a) は大きな番号で区別し、HTML にするときに戻す */
export const LIST_OFFSET = { roman: 1000, alpha: 2000 } as const;

const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
const MARKER =
  /^[ \t]*(?:[-*][ \t]+)?(?:\*\*)?[(（][ \t]*(\d{1,2}|[ivx]+|[a-h])[ \t]*[)）](?:\*\*)?[ \t]*(.*)$/;
/** 「(1)、(2) より」のように、前の小問を指しているだけの行 */
const REFERENCE = /^(?:[,，、・〜～]|と|より|から)/;

function readMarker(line: string): Marker | null {
  const native = line.match(/^ {0,1}(\d{1,3})[.)](?:[ \t]+(.*))?$/);
  if (native) {
    return { kind: "number", n: Number(native[1]), rest: native[2] ?? "", native: true };
  }
  const match = line.match(MARKER);
  if (!match || REFERENCE.test(match[2])) return null;
  const [, label, rest] = match;
  if (/^\d/.test(label)) return { kind: "number", n: Number(label), rest, native: false };
  const roman = ROMAN.indexOf(label) + 1;
  if (roman > 0) return { kind: "roman", n: roman, rest, native: false };
  if (label.length > 1) return null;
  return { kind: "alpha", n: label.charCodeAt(0) - 96, rest, native: false };
}

const indentOf = (line: string) => line.match(/^[ \t]*/)![0].length;
/** 見出しと【別解】のような行は、小問の続きではない */
const isHeading = (line: string) => /^(?:#{1,6}[ \t]|【|(?:-{3,}|\*{3,})[ \t]*$)/.test(line);
/** 場合分けを終えて、全体をまとめる文 */
const isConclusion = (line: string) =>
  /^(?:以上|(?:よって|したがって)?[、，]?[(（]i[)）])/.test(line);

/** 別行の数式とコードブロックの中かどうかを、行ごとに調べる */
function findVerbatim(lines: string[]): boolean[] {
  let fence = "";
  return lines.map((line) => {
    const text = (readMarker(line)?.rest ?? line).trim();
    if (fence) {
      if (text.startsWith(fence)) fence = "";
      return true;
    }
    const open = text.match(/^(\$\$|```|~~~)/)?.[0];
    if (open && !text.slice(open.length).includes(open)) fence = open;
    return false;
  });
}

/**
 * @param wholeSolution 解答では、最後の小問の後の文もその小問の続きとみなす。
 *   問題文では「ただし…」のような全体への注意のことが多いので、空行があれば小問の外に置く。
 */
export function normalizeOutline(markdown: string, wholeSolution = false): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const verbatim = findVerbatim(lines);
  const out: string[] = [];
  let stack: Level[] = [];
  /** 番号だけの行。次の行の内容を、番号と同じ行に置く */
  let pending = "";

  const width = () => stack.reduce((sum, level) => sum + level.width, 0);
  const find = (kind: Kind) => stack.findIndex((level) => level.kind === kind);
  /** 番号が続いているか、新しい並びの初めであるときだけ、番号とみなす */
  const accepts = (m: Marker) => {
    if (m.native) return true;
    const at = find(m.kind);
    return m.n === (at < 0 ? 1 : stack[at].last + 1);
  };
  /** この後に、同じ並びの次の番号が出てくるか */
  const continues = (from: number, level: Level) => {
    for (let i = from; i < lines.length; i++) {
      if (verbatim[i]) continue;
      if (isHeading(lines[i])) return false;
      const m = readMarker(lines[i]);
      if (!m) continue;
      if (m.kind === level.kind) return m.n === level.last + 1;
      if (m.kind === "number" && level.kind !== "number") return false;
    }
    return false;
  };
  const push = (text: string) => {
    out.push(pending ? pending + text.trimStart() : " ".repeat(width()) + text);
    pending = "";
  };
  const separate = () => {
    if (out.length > 0 && out.at(-1)!.trim() !== "") out.push("");
  };

  lines.forEach((line, i) => {
    if (!verbatim[i]) {
      if (line.trim() === "") {
        if (!pending) out.push("");
        return;
      }
      let marker = readMarker(line);
      if (marker && accepts(marker)) {
        // 「1. (i) …」のように、番号が2つ続くこともある
        let prefix = "";
        while (marker && accepts(marker)) {
          const at = find(marker.kind);
          if (at < 0 && !prefix) separate();
          if (at >= 0) stack = stack.slice(0, at);
          if (!prefix) prefix = " ".repeat(width());
          const offset = marker.kind === "number" ? 0 : LIST_OFFSET[marker.kind];
          const label = `${marker.n + offset}. `;
          stack.push({ kind: marker.kind, last: marker.n, width: label.length });
          prefix += label;
          const rest: string = marker.rest;
          const next = readMarker(rest);
          if (!next || next.kind === "number" || !accepts(next)) {
            if (rest.trim()) out.push(prefix + rest);
            else pending = prefix;
            return;
          }
          marker = next;
        }
        return;
      }
      if (stack.length > 0 && !pending) {
        const before = stack.length;
        const afterBlank = out.at(-1)?.trim() === "";
        if (isHeading(line)) {
          stack = [];
        } else if (afterBlank || isConclusion(line.trim())) {
          if (isConclusion(line.trim())) {
            stack = stack.filter((level) => level.kind === "number");
          }
          // 別行の数式は、空行があっても小問の続きとみなす
          if (!wholeSolution && indentOf(line) < 2 && !line.trim().startsWith("$$")) {
            while (stack.length > 0 && !continues(i, stack.at(-1)!)) stack.pop();
          }
        }
        if (stack.length < before) separate();
      }
    }
    push(line.slice(Math.min(indentOf(line), width())));
  });
  if (pending) out.push(pending);
  return out.join("\n");
}
