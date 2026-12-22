import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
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
  await page.getByRole("button", { name: "保存" }).click();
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
  // 保存する前に移動しようとすると、確認が出る
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "生徒", exact: true }).click();
  await expect(page).toHaveURL(/\/problems\/[0-9a-f-]{36}$/);
  await expect(page.getByText("保存していない変更があります。")).toBeVisible();
  await page.getByRole("button", { name: "保存" }).click();
  await expect(page.getByText("保存しました。")).toBeVisible();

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
  await page.getByRole("button", { name: "PDFを作る" }).click();
  await expect(page).toHaveURL(/\/assignments\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(page.getByRole("listitem").filter({ hasText: "第1問" })).toContainText(second);
  await expect(page.getByRole("listitem").filter({ hasText: "第2問" })).toContainText(first);

  for (const kind of ["問題", "解答", "問題と解答"]) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("main").getByRole("link", { name: kind, exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(`第1回 ${tag}_${kind}.pdf`);
    expect(
      readFileSync(await download.path())
        .subarray(0, 5)
        .toString(),
    ).toBe("%PDF-");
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

test("教師として登録されていないアカウントには何も見せない", async ({ page }) => {
  await login(page, false);
  await expect(page.getByText("教師として登録されていません")).toBeVisible();
  await expect(page.getByRole("link", { name: "生徒" })).toHaveCount(0);
});
