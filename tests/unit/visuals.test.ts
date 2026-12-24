import { splitGenres } from "@/features/problems/genres";
import { expect, test } from "vitest";
import { buildVarietyPrompt, parseAiOutput } from "@/features/problems/ai-import";
import { insertBlock, visualIds, visualLink } from "@/features/visuals/link";
import { withPolicy } from "@/features/visuals/policy";
import { buildVisualPrompt, extractHtml, takeVisuals } from "@/features/visuals/prompt";

const id = "0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b";

test("解答に入れたリンクから、図の番号を読み取る", () => {
  const link = visualLink(id, "円[1]\n$x$");
  expect(link).not.toMatch(/\n|\$/);
  expect(visualIds(`前\n${link}\n${link}`)).toEqual([id]);
});

test("カーソルのある行の下に入れ、なければ最後に入れる", () => {
  expect(insertBlock("一行目\n二行目", "図", 1)).toBe("一行目\n\n図\n\n二行目");
  expect(insertBlock("一行目\n二行目\n", "図", null)).toBe("一行目\n二行目\n\n図");
  expect(insertBlock("", "図", null)).toBe("図");
});

test("AIの返事からHTMLだけを取り出す", () => {
  const html = "<!DOCTYPE html><html><head><title>円の写り方</title></head></html>";
  const reply = `作りました。\n\`\`\`html\n${html}\n\`\`\`\n以上です。`;
  expect(extractHtml(reply)).toEqual({ html, title: "円の写り方" });
  expect(extractHtml("作れませんでした。")).toBeNull();
  expect(withPolicy(html)).toMatch(/<head><meta http-equiv="Content-Security-Policy"/);
});

test("図のプロンプトに、説明する部分と、選んだ見せ方だけを入れる", () => {
  const request = { part: "半径を動かす", parameters: true, threeD: false };
  const problem = { body: "$w=z^2$", solution: "略" };
  const flat = buildVisualPrompt({ ...request, ...problem });
  expect(flat).toContain("# 説明する部分\n半径を動かす");
  expect(flat).toContain("スライダー");
  expect(flat).toContain("# 問題\n$w=z^2$\n\n# 解答\n略");
  expect(flat).not.toContain("Three.js");
  expect(buildVisualPrompt({ ...request, ...problem, threeD: true })).toContain("Three.js");
});

test("違う型の問題を作るプロンプトに、今ある問題と難易度を入れる", () => {
  const problem = {
    ...{ number: 3, title: "留数", subject: "数学", genres: ["複素解析", "積分"], difficulty: 4 },
    ...{ tags: ["編入"], body: "積分を求めよ。", intent: "極の位数を見分ける" },
  };
  const prompt = buildVarietyPrompt([problem], { genres: splitGenres([problem]) });
  expect(prompt).toContain(
    "## No.3 留数\n科目: 数学、ジャンル: 複素解析、積分、難易度: 難関、タグ: 編入\n出題意図: 極の位数を見分ける\n積分を求めよ。",
  );
});

test("AIの解答の途中にあるHTMLを、その場所のリンクに置き換える", () => {
  const html =
    "<!doctype html><html><head><title>傾き</title></head><script>`【解答】`</script></html>";
  for (const figure of [html, `\`\`\`html\n${html}\n\`\`\``]) {
    const { rest, visuals } = takeVisuals(
      `\`\`\`\n【解答】\n1. 傾きを見る。\n${figure}\n2. 接線を引く。\n\`\`\``,
    );
    expect(visuals).toMatchObject([{ title: "傾き", html }]);
    expect(parseAiOutput(rest)).toEqual({
      solution: `1. 傾きを見る。\n\n${visualLink(visuals[0].id, "傾き")}\n\n2. 接線を引く。`,
    });
  }
});
