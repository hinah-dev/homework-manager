import { readFileSync } from "node:fs";
import { expect, test, type Download, type Page } from "@playwright/test";
import { createUser } from "../local-supabase";

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

async function login(page: Page, teacher: boolean) {
  const { email, password } = await createUser(teacher);
  await page.goto("/problems");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード").fill(password);
  await page.getByRole("button", { name: "ログイン" }).click();
  await expect(page).toHaveURL(/\/problems$/);
}

async function addProblem(page: Page, title: string, body: string, solution: string) {
  await page.goto("/problems/new");
  await page.getByLabel("題名").fill(title);
  await page.getByLabel("科目").fill("数学");
  await page.getByLabel("単元").fill("微分");
  await page.getByRole("textbox", { name: "問題文" }).fill(body);
  await page.getByRole("tab", { name: "解答" }).click();
  await page.getByRole("textbox", { name: "解答" }).fill(solution);
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page).toHaveURL(/\/problems\/[0-9a-f-]{36}$/);
}

test("問題を作り、選んだ順にPDFにして、履歴から同じPDFを取り出せる", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  const [first, second, student] = [`極値 ${tag}`, `接線 ${tag}`, `生徒 ${tag}`];
  await login(page, true);

  await addProblem(page, first, "関数 $f(x)=x^2e^{-x}$ の極値を求めよ。", "$$f'(x)=x(2-x)e^{-x}$$");
  await addProblem(page, second, "接線の方程式を求めよ。", "略");

  // 画像を入れて保存し直す
  await page
    .getByLabel("画像")
    .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
  const image = page.getByLabel("プレビュー").getByRole("img");
  await expect(image).toBeVisible();
  expect(
    await image.evaluate((el: HTMLImageElement) => el.decode().then(() => el.naturalWidth)),
  ).toBe(1);
  await page.getByLabel("タグ（").fill(`タグ${tag}`);
  await page.getByLabel("タグ（").press("Enter");
  // 保存しないで移動しても、戻れば続きから書ける
  await page.getByRole("link", { name: "問題", exact: true }).click();
  await page
    .getByRole("row")
    .filter({ hasText: second })
    .filter({ hasText: "保存していない変更あり" })
    .getByRole("link")
    .click();
  await expect(page.getByText("前に書きかけた内容を表示しています。")).toBeVisible();
  await expect(image).toBeVisible();
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByText("保存しました。")).toBeVisible();
  await page.getByRole("link", { name: "問題", exact: true }).click();
  await page.getByRole("button", { name: `タグ${tag}` }).click();
  await expect(page.getByRole("row").filter({ hasText: tag })).toHaveCount(1);
  await expect(page.getByText("保存していない変更あり")).toHaveCount(0);
  // 使ったタグは、次の問題で候補に出る
  await page.getByRole("link", { name: "問題を作る" }).click();
  await page.getByLabel("タグ（").fill(tag);
  await page.getByRole("group", { name: "タグの候補" }).getByRole("button").click();
  await page.getByRole("button", { name: `タグ「タグ${tag}」を外す` }).click();

  await page.goto("/students");
  await page.getByLabel("名前", { exact: true }).fill(student);
  await page.getByRole("button", { name: "登録" }).click();
  await expect(page).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  await page.getByRole("main").getByRole("link", { name: "課題を作る" }).click();

  await expect(page.getByLabel(student)).toBeChecked();
  await page.getByLabel("キーワード").fill(tag);
  await page.getByRole("checkbox", { name: first }).check();
  await page.getByRole("checkbox", { name: second }).check();
  await page.getByRole("button", { name: `${second}を上へ` }).click();
  await page.getByLabel("課題名").fill(`第1回 ${tag}`);
  await page.getByLabel("提出期限").fill("2027-01-08");
  // 生徒が1人なら、宿題と回答がそのまま保存される
  const downloads: Download[] = [];
  page.on("download", (download) => downloads.push(download));
  await page.getByRole("button", { name: "PDFを作る" }).click();
  await expect(page).toHaveURL(/\/assignments\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect.poll(() => downloads.length).toBe(2);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
  expect(downloads.map((d) => d.suggestedFilename()).sort()).toEqual([
    `宿題_${student}_${today}出題.pdf`,
    `宿題回答_${student}_${today}出題.pdf`,
  ]);
  await expect(page.getByRole("listitem").filter({ hasText: "第1問" })).toContainText(second);
  await expect(page.getByRole("listitem").filter({ hasText: "第2問" })).toContainText(first);

  await page.getByRole("button", { name: "宿題と回答（2ファイル）" }).click();
  await expect.poll(() => downloads.length).toBe(4);
  for (const download of downloads) {
    const file = readFileSync(await download.path());
    expect(file.subarray(0, 5).toString()).toBe("%PDF-");
  }

  // 次に選ぶとき、出題済みだと分かる
  await page.getByRole("link", { name: "複製して新しい課題を作る" }).click();
  await expect(page.getByText("（2問）")).toBeVisible();
  await page.getByLabel("キーワード").fill(tag);
  await expect(page.getByText("出題済み")).toHaveCount(2);
  await page.getByLabel("出したことのある問題を隠す").check();
  await expect(page.getByText("該当する問題はありません。")).toBeVisible();

  await page.getByRole("link", { name: "履歴" }).click();
  await expect(page.getByRole("row").filter({ hasText: `第1回 ${tag}` })).toContainText(student);
});

test("数式に誤りがあれば、課題を記録せずに知らせる", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await addProblem(page, `誤り ${tag}`, "$\\frac{1}$", "");
  await page.goto("/students");
  await page.getByLabel("名前", { exact: true }).fill(`生徒 ${tag}`);
  await page.getByRole("button", { name: "登録" }).click();
  await expect(page).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  await page.getByRole("main").getByRole("link", { name: "課題を作る" }).click();
  await page.getByRole("checkbox", { name: `誤り ${tag}` }).check();
  await page.getByLabel("課題名").fill(`失敗 ${tag}`);
  await page.getByRole("button", { name: "PDFを作る" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(`「誤り ${tag}」の問題文`);
  await page.goto("/assignments");
  await expect(page.getByText(`失敗 ${tag}`)).toHaveCount(0);
});

test("AIの出力を取り込み、通信が遅くても押した直後に読み込み中と出す", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await page.getByRole("link", { name: "問題を作る" }).click();
  await page.getByText("AIに書き起こしてもらう").click();
  await expect(page.getByLabel("プロンプト")).toHaveValue(/【問題文】/);
  await page
    .getByLabel("AIの出力")
    .fill(`【題名】${tag}\n【科目】数学\n【単元】微分\n【問題文】\n\\(x^2\\) を微分せよ。`);
  await page.getByRole("button", { name: "取り込む" }).click();
  await expect(page.getByLabel("題名")).toHaveValue(tag);
  await expect(page.getByRole("textbox", { name: "問題文" })).toHaveValue("$x^2$ を微分せよ。");

  await page.route("**/students*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue().catch(() => {});
  });
  await page.getByRole("link", { name: "生徒", exact: true }).click();
  await expect(
    page.getByText("読み込み中…").or(page.locator("header .spinner:visible")).first(),
  ).toBeVisible({ timeout: 1000 });
  await expect(page.getByRole("heading", { name: "生徒", exact: true })).toBeVisible();
});

test("教師として登録されていないアカウントには何も見せない", async ({ page }) => {
  await login(page, false);
  await expect(page.getByText("教師として登録されていません")).toBeVisible();
  await expect(page.getByRole("link", { name: "生徒" })).toHaveCount(0);
});
