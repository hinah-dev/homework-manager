/**
 * 1ページに収まる問題文は、途中でページをまたがないようにする。印刷用の Chromium の中で実行される。
 * 見出しのすぐ下の問題と、1ページより長い問題は、またがないようにすると前に大きな空白ができるので除く。
 * 解答は長くなりやすいので、どれも続けて印刷する。
 */
export function keepTogether(pageHeight: number) {
  for (const section of document.querySelectorAll<HTMLElement>("section.problem")) {
    if (section.previousElementSibling?.tagName !== "SECTION") continue;
    if (section.offsetHeight < pageHeight) section.classList.add("keep-together");
  }
}
