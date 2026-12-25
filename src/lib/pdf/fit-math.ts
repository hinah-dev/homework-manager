/**
 * 用紙の幅を超える数式を、幅に収まるように直す。印刷用の Chromium の中で実行される。
 * 1. 少し長い別行の数式は縮める
 * 2. それでは小さくなりすぎるときは、= や + の後で改行する
 * 3. 行列のように改行できない数式は縮める
 * それでも収まらない問題の名前と、はみ出した所の書き出しを返す。
 */
export function fitMath(): string[] {
  const SHRINK_FIRST = 0.8;
  const SMALLEST = 0.5;
  // KaTeX は添字の右に見えない 2px の部品を置く。行の終わりに添字が来ると、見た目は
  // 収まっていてもその分だけはみ出すので、端数の丸めの 1px と合わせて無視する
  const INVISIBLE = 3;
  const overflowing: string[] = [];
  for (const section of document.querySelectorAll<HTMLElement>("section")) {
    for (const display of section.querySelectorAll<HTMLElement>(".katex-display")) {
      let ratio = display.clientWidth / display.scrollWidth;
      if (ratio < SHRINK_FIRST) {
        display.classList.add("wrap");
        ratio = display.clientWidth / display.scrollWidth;
      }
      // 字の幅は画素に丸められ、縮めた割合どおりにならないことがあるので、収まるまで繰り返す
      let size = 1;
      for (let i = 0; i < 4 && ratio < 1 && size > SMALLEST; i++) {
        size = Math.max(size * ratio * 0.98, SMALLEST);
        display.style.fontSize = `${size}em`;
        ratio = display.clientWidth / display.scrollWidth;
      }
    }
    for (const math of section.querySelectorAll<HTMLElement>(".katex")) {
      if (math.closest(".katex-display")) continue;
      const block = math.closest<HTMLElement>("p, li, td, th, blockquote, .body")!;
      const style = getComputedStyle(block);
      const room =
        block.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const widest = Math.max(
        ...[...math.querySelectorAll(".base")].map((b) => b.getBoundingClientRect().width),
      );
      if (widest > room) {
        const size = parseFloat(getComputedStyle(math).fontSize);
        math.style.fontSize = `${size * Math.max((room / widest) * 0.98, SMALLEST)}px`;
      }
    }
    if (section.scrollWidth > section.clientWidth + INVISIBLE) {
      const limit = section.getBoundingClientRect().right + INVISIBLE;
      const element = [...section.querySelectorAll(".body *")].find(
        (e) => !e.closest(".katex-mathml") && e.getBoundingClientRect().right > limit,
      );
      const source =
        element?.closest(".katex")?.querySelector("annotation")?.textContent ??
        element?.textContent ??
        "";
      const start = source.replace(/\s+/g, " ").trim().slice(0, 40);
      overflowing.push(`${section.dataset.label ?? ""}${start && `の「${start}…」の所`}`);
    }
  }
  return overflowing;
}
