import { readFileSync } from "node:fs";
import { expect, test, type Download, type Page } from "@playwright/test";
import { admin, createUser } from "../local-supabase";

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
  return { email, password };
}

/** 問題を保存すると、その問題のプレビューへ移る */
async function saveProblem(page: Page, title: string) {
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByText(`「${title}」を保存しました。`)).toBeVisible();
  await expect(page).toHaveURL(/\/problems\/[0-9a-f-]{36}\?saved=1$/);
}

async function openEditor(page: Page) {
  await page.getByRole("link", { name: "編集する", exact: true }).click();
  await expect(page).toHaveURL(/\/problems\/[0-9a-f-]{36}\/edit$/);
}

async function addProblem(page: Page, title: string, body: string, solution: string) {
  await page.goto("/problems/new");
  await page.getByLabel("題名").fill(title);
  await page.getByRole("button", { name: "数学", exact: true }).click();
  await page.getByRole("button", { name: "微分", exact: true }).click();
  await page.getByRole("button", { name: "積分", exact: true }).click();
  await page.getByRole("textbox", { name: "問題文", exact: true }).fill(body);
  await page.getByRole("textbox", { name: "解答", exact: true }).fill(solution);
  await saveProblem(page, title);
  await openEditor(page);
}

/** 生徒が1人でもいると、登録の欄は閉じている */
async function openStudentForm(page: Page) {
  const name = page.getByLabel("名前", { exact: true });
  await expect(page.getByText("生徒を登録する")).toBeVisible();
  if (!(await name.isVisible())) await page.getByText("生徒を登録する").click();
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
    .first()
    .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
  const image = page.getByRole("group", { name: "問題文のプレビュー" }).getByRole("img");
  await expect(image).toBeVisible();
  expect(
    await image.evaluate((el: HTMLImageElement) => el.decode().then(() => el.naturalWidth)),
  ).toBe(1);
  await page.getByLabel("テクニック（").fill(`タグ${tag}`);
  await page.getByLabel("テクニック（").press("Enter");
  await page.getByLabel("志望校（").fill(`大学${tag}`);
  await page.getByLabel("志望校（").press("Enter");
  // 保存しないで移動しても、戻れば続きから書ける
  await page.getByRole("link", { name: "問題管理", exact: true }).click();
  await page
    .getByRole("listitem")
    .filter({ hasText: second })
    .filter({ hasText: "編集途中です" })
    .getByRole("link")
    .click();
  await expect(page.getByText("前に書きかけた内容を表示しています。")).toBeVisible();
  await expect(image).toBeVisible();
  await saveProblem(page, second);
  await page.getByRole("link", { name: "問題管理", exact: true }).click();
  await page.getByText("志望校とテクニックで絞り込む").click();
  await page.getByRole("button", { name: `タグ${tag}` }).click();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "検索をリセット" }).click();
  await expect(page.getByRole("button", { name: "検索をリセット" })).toHaveCount(0);
  const subject = page.getByRole("group", { name: "科目" }).getByRole("button", { name: "数学" });
  await subject.click();
  await page
    .getByRole("group", { name: "ジャンル" })
    .getByRole("button", { name: "積分", exact: true })
    .click();
  await expect(
    page.getByRole("group", { name: "テクニック" }).getByRole("button", { name: `タグ${tag}` }),
  ).toBeVisible();
  await expect(subject).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("キーワード").fill(second);
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
  await expect(page.getByText("編集途中です")).toHaveCount(0);
  // 使ったタグは、次の問題で候補に出る
  await page.getByRole("link", { name: "新しい問題" }).click();
  // 候補は20件までなので、入力して絞り込む
  await page.getByLabel("志望校（").fill(tag);
  await expect(
    page.getByRole("group", { name: "志望校の候補" }).getByRole("button", { name: `大学${tag}` }),
  ).toBeVisible();
  await page.getByLabel("志望校（").fill("");
  await page.getByLabel("テクニック（").fill(tag);
  await page.getByRole("group", { name: "テクニックの候補" }).getByRole("button").click();
  await page.getByRole("button", { name: `テクニック「タグ${tag}」を外す` }).click();

  await page.goto("/students");
  await openStudentForm(page);
  await page.getByLabel("名前", { exact: true }).fill(student);
  await page.getByLabel("編入コース").check();
  await page.getByRole("button", { name: "登録" }).click();
  await expect(page).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  await page.getByRole("main").getByRole("link", { name: "宿題を作る" }).click();

  await expect(page.getByLabel(student)).toBeChecked();
  await page.getByLabel("キーワード").fill(tag);
  await page.getByRole("checkbox", { name: first }).check();
  await page.getByRole("checkbox", { name: second }).check();
  await page.getByRole("button", { name: "選んだ2問と設定" }).click();
  await page.getByRole("button", { name: `${second}を上へ` }).click();
  // 出題日は今日から始まり、変えるとPDFの名前と表題も変わる
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
  await expect(page.getByLabel("出題日")).toHaveValue(today);
  await page.getByLabel("出題日").fill("2027-01-05");
  await page.getByLabel("提出期限").fill("2027-01-08");
  // 生徒が1人なら、宿題と回答がそのまま保存される
  const downloads: Download[] = [];
  page.on("download", (download) => downloads.push(download));
  await page.getByRole("button", { name: "PDFを作る" }).click();
  await expect(page).toHaveURL(/\/assignments\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect.poll(() => downloads.length).toBe(2);
  await expect(page.getByRole("heading", { name: "宿題（1月5日出題）" })).toBeVisible();
  expect(downloads.map((d) => d.suggestedFilename()).sort()).toEqual([
    `宿題_${student}_2027-01-05出題.pdf`,
    `宿題回答_${student}_2027-01-05出題.pdf`,
  ]);
  await expect(page.getByRole("listitem").filter({ hasText: "第1問" })).toContainText(second);
  await expect(page.getByRole("listitem").filter({ hasText: "第2問" })).toContainText(first);

  // 結果を後から入れる。押し直すと未入力に戻り、生徒の画面にも出る
  const result = (n: number, name: string) =>
    page
      .getByRole("group", { name: `${student}さんの第${n}問の理解度` })
      .getByRole("button", { name, exact: true });
  await result(1, "方針がわかった").click();
  await expect(result(1, "方針がわかった")).toBeEnabled();
  await result(2, "方針がわかった").click();
  await expect(result(2, "方針がわかった")).toBeEnabled();
  await result(2, "方針がわかった").click();
  await expect(result(2, "方針がわかった")).toBeEnabled();
  await page.reload();
  await expect(result(1, "方針がわかった")).toHaveAttribute("aria-pressed", "true");
  await expect(result(2, "方針がわかった")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("main").getByRole("link", { name: student }).click();
  await expect(page.getByText(/方針がわかった 1問理解度は未入力 1問/)).toBeVisible();
  await result(2, "まったくわからなかった").click();
  await expect(page.getByText(/方針がわかった 1問まったくわからなかった 1問/)).toBeVisible();
  await page
    .getByRole("listitem")
    .getByRole("link", { name: "宿題（1月5日出題）", exact: true })
    .click();

  await page.getByRole("button", { name: "宿題と回答（2ファイル）" }).click();
  await expect.poll(() => downloads.length).toBe(4);
  for (const download of downloads) {
    const file = readFileSync(await download.path());
    expect(file.subarray(0, 5).toString()).toBe("%PDF-");
  }

  // 編集画面でも、AIのプロンプトを使える
  await page.getByRole("link", { name: first }).click();
  await openEditor(page);
  await expect(page.getByRole("button", { name: "この問題の類題を作る" })).toBeVisible();
  // 長い編集画面から、いつでも上へ戻れる
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.getByRole("button", { name: "上へ戻る" }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await page.goBack();

  // 次に選ぶとき、出題済みだと分かる
  await page.getByRole("link", { name: "複製して新しい宿題を作る" }).click();
  await expect(page.getByRole("button", { name: "選んだ2問と設定" })).toBeVisible();
  await page.getByLabel("キーワード").fill(tag);
  await expect(page.getByText("出題済み")).toHaveCount(2);
  await expect(page.getByText(`${student}　2027/01/05`)).toHaveCount(2);
  await page.getByLabel("出したことのある問題を隠す").check();
  await expect(page.getByText("該当する問題はありません。")).toBeVisible();

  await page.getByRole("link", { name: "宿題管理" }).first().click();
  await expect(page.getByRole("listitem").filter({ hasText: student })).toContainText("2027/01/05");
});

test("生徒を複数選ぶと、1人ずつ氏名を入れて作る", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await addProblem(page, `共通 ${tag}`, "$x$ を求めよ。", "$1$");
  for (const name of [`甲 ${tag}`, `乙 ${tag}`]) {
    await page.goto("/students");
    await openStudentForm(page);
    await page.getByLabel("名前", { exact: true }).fill(name);
    await page.getByLabel("編入コース").check();
    await page.getByRole("button", { name: "登録" }).click();
    await expect(page).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  }
  await page.goto("/assignments/new");
  await page.getByLabel(`甲 ${tag}`).check();
  await page.getByLabel(`乙 ${tag}`).check();
  await page.getByRole("checkbox", { name: `共通 ${tag}` }).check();
  const names: string[] = [];
  page.on("download", (download) => names.push(download.suggestedFilename()));
  await page.getByRole("button", { name: "PDFを作る" }).click();
  await expect(page).toHaveURL(/\/assignments$/, { timeout: 30_000 });
  await expect(page.getByRole("listitem").filter({ hasText: tag })).toHaveCount(2);
  await expect.poll(() => names.length).toBe(4);
  expect(names.filter((n) => n.includes(`甲 ${tag}`))).toHaveLength(2);
});

test("数式に誤りがあれば、宿題を記録せずに知らせる", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await addProblem(page, `誤り ${tag}`, "$\\frac{1}$", "");
  await page.goto("/students");
  await openStudentForm(page);
  await page.getByLabel("名前", { exact: true }).fill(`生徒 ${tag}`);
  await page.getByLabel("編入コース").check();
  await page.getByRole("button", { name: "登録" }).click();
  await expect(page).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  await page.getByRole("main").getByRole("link", { name: "宿題を作る" }).click();
  // 題名は出さず、カードの問題文を押しても選べる
  const choice = page.getByRole("checkbox", { name: `誤り ${tag}` });
  await page.getByRole("listitem").filter({ has: choice }).click();
  await expect(choice).toBeChecked();
  // 作っている間は、Esc でも閉じず、ほかの所を押せない。失敗したら元に戻る
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/assignments/new**", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await page.getByRole("button", { name: "PDFを作る" }).click();
  const busy = page.getByRole("dialog", { name: "PDFを作っています" });
  await expect(busy).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(busy).toBeVisible();
  const menu = page.getByRole("banner").locator("a", { hasText: "問題管理" });
  await expect(menu.click({ trial: true, timeout: 500 })).rejects.toThrow();
  release();
  await expect(page.locator("main").getByRole("alert")).toContainText(`「誤り ${tag}」の問題文`);
  await expect(busy).toHaveCount(0);
  await menu.click({ trial: true });
  await page.goto("/assignments");
  await expect(page.getByRole("heading", { name: "宿題管理" })).toBeVisible();
  await expect(page.getByText("宿題はありません。")).toBeVisible();
});

test("AIの出力を取り込み、通信が遅くても押した直後に読み込み中と出す", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await page.getByRole("link", { name: "新しい問題" }).click();
  await page.getByText("プロンプトを見る").click();
  await expect(page.getByLabel("プロンプト", { exact: true })).toHaveValue(/【問題文】/);
  await page
    .getByLabel("AIの出力")
    .fill(`【題名】${tag}\n【科目】数学\n【ジャンル】微分\n【問題文】\n\\(x^2\\) を微分せよ。`);
  await page.getByRole("button", { name: "取り込む" }).click();
  await expect(page.getByLabel("題名")).toHaveValue(tag);
  await expect(page.getByRole("textbox", { name: "問題文", exact: true })).toHaveValue(
    "$x^2$ を微分せよ。",
  );
  // 貼り付けた文は残り、取り込んだ合図が出る。文を変えると合図は消える
  await expect(page.getByLabel("AIの出力")).toHaveValue(new RegExp(tag));
  await expect(page.getByText(/^取り込みました（/)).toBeVisible();

  // 解答の途中のHTMLは、その場所のリンクになる
  await page
    .getByLabel("AIの出力")
    .fill(
      `【出題意図】AIの意図\n【解答】\nまず図を見る。\n<!doctype html><html><head><title>図${tag}</title></head><body>a</body></html>\n次に解く。`,
    );
  await page.getByRole("button", { name: "この問題に取り込む" }).click();
  await expect(page.getByText("動かせる図も1つ公開しました")).toBeVisible();
  await expect(page.getByLabel("出題意図（")).toHaveValue("AIの意図");
  await expect(page.getByRole("textbox", { name: "解答", exact: true })).toHaveValue(
    /^まず図を見る。\n\n\[動かせる図：図.*\]\(visual:.*\)\n\n次に解く。$/,
  );
  await expect(page.getByRole("listitem").filter({ hasText: `図${tag}` })).toContainText("公開中");

  // 保存した後に編集画面を開いても、貼り付けた文が残っている。もう一度取り込んでも図は増えない
  await saveProblem(page, tag);
  await openEditor(page);
  await expect(page.getByLabel("AIの出力")).toHaveValue(new RegExp(`<title>図${tag}`));
  await expect(page.getByText(/^取り込みました（/)).toBeVisible();
  const solution = page.getByRole("textbox", { name: "解答", exact: true });
  const imported = await solution.inputValue();
  await solution.fill("直した解答");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "もう一度取り込む" }).click();
  await expect(solution).toHaveValue(imported);
  await page.getByRole("button", { name: "貼り付けた文を消す" }).click();
  await expect(page.getByLabel("AIの出力")).toHaveValue("");
  await expect(page.getByText(/^取り込みました（/)).toHaveCount(0);

  await page.route("**/students*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue().catch(() => {});
  });
  await page.getByRole("link", { name: "生徒管理" }).click();
  await expect(
    page.getByText("読み込み中…").or(page.locator("header .spinner:visible")).first(),
  ).toBeVisible({ timeout: 1000 });
  await expect(page.getByRole("heading", { name: "生徒管理" })).toBeVisible();
});

test("一覧のまま問題文を見られ、問題を開いて戻っても絞り込みが残る", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  const long = Array.from({ length: 60 }, (_, i) => `${i}行目`).join("\n\n");
  await addProblem(page, `甲 ${tag}`, `甲の本文 ${tag}\n\n${long}\n\n甲の終わり ${tag}`, "略");
  await page.getByRole("button", { name: "編入", exact: true }).click();
  await page.getByLabel("出題意図（").fill("$x^2$ の微分を見る");
  await expect(
    page.getByRole("group", { name: "出題意図のプレビュー" }).locator(".katex"),
  ).toBeVisible();
  await saveProblem(page, `甲 ${tag}`);
  await addProblem(page, `乙 ${tag}`, `乙の本文 ${tag}`, "略");
  await page.getByRole("link", { name: "問題管理", exact: true }).click();

  const row = (name: string) => page.getByRole("listitem").filter({ hasText: `${name} ${tag}` });
  await expect(row("乙")).toBeVisible();
  await page.getByRole("button", { name: "編入", exact: true }).click();
  await expect(row("乙")).toHaveCount(0);
  await expect(row("甲")).toContainText(`甲の本文 ${tag}`);
  await expect(row("甲").locator(".note .katex")).toBeVisible();
  // 長い問題文は途中で切れていて、押すと下まで出る
  const last = row("甲").getByText(`甲の終わり ${tag}`);
  await expect(last).not.toBeInViewport();
  await page.getByRole("button", { name: `「甲 ${tag}」の問題文を下まで表示` }).click();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(page).toHaveURL(/\/problems$/);

  await row("甲").getByRole("link").click();
  await expect(page).toHaveURL(/\/problems\/[0-9a-f-]{36}$/);
  await page.goBack();
  await expect(row("甲")).toContainText(`甲の本文 ${tag}`);
  await expect(row("乙")).toHaveCount(0);
  await page.reload();
  await expect(row("甲")).toBeVisible();
  await expect(row("乙")).toHaveCount(0);
  await page.getByRole("button", { name: /リセット/ }).click();
  await expect(row("乙")).toBeVisible();
});

test("教師として登録されていないアカウントには何も見せない", async ({ page }) => {
  await login(page, false);
  await expect(page.getByText("先生として登録されていないか")).toBeVisible();
  await expect(page.getByRole("link")).toHaveCount(0);
});

test("書きかけの問題は一覧に残り、類題の取り込み、破棄、ゴミ箱からの復元ができる", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await addProblem(page, `元 ${tag}`, "$x^2=1$ を解け。", "因数分解する。$x=\\pm1$");
  const row = (name: string) => page.getByRole("listitem").filter({ hasText: `${name} ${tag}` });
  await page.getByRole("button", { name: "定期試験", exact: true }).click();
  await page.keyboard.press("Control+s");
  await expect(page.getByText("保存しました。")).toBeVisible();

  // 類題のプロンプトには、元の問題と解答と、自由に書いた指示が入る
  await page.getByLabel("問題文、出題意図、AIへの指示").fill(`指示 ${tag}`);
  await page.getByRole("button", { name: "この問題の類題を作る" }).click();
  await expect(page.getByText("この問題は変わりません。")).toBeVisible();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  for (const text of ["類題を1問作り", "$x^2=1$ を解け。", "因数分解する。", `指示 ${tag}`]) {
    expect(prompt).toContain(text);
  }
  await page
    .getByLabel("AIの出力")
    .fill(
      `【題名】類題 ${tag}\n【タグ】因数分解\n【問題文】\n$x^2=4$ を解け。\n【解答】\n<svg viewBox="0 0 10 10" onclick="x"><circle cx="5" cy="5" r="4"/></svg>`,
    );
  await page.getByRole("button", { name: "新しい問題として取り込む" }).click();
  await expect(page.getByLabel("題名")).toHaveValue(`類題 ${tag}`);
  for (const name of ["数学", "微分", "積分"]) {
    await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await expect(page.getByRole("button", { name: "定期試験", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const figure = page.getByRole("group", { name: "解答のプレビュー" }).locator("svg.figure");
  await expect(figure.locator("circle")).toHaveCount(1);
  await expect(figure).not.toHaveAttribute("onclick", /./);
  // 図のコードは文章と別の欄で直せる
  await expect(page.getByRole("textbox", { name: "解答", exact: true })).toHaveValue(
    "［SVGの図1］",
  );
  await page
    .getByLabel("解答［SVGの図1］")
    .fill(
      '<svg viewBox="0 0 10 10"><rect width="4" height="4"/><rect width="2" height="2"/></svg>',
    );
  await expect(figure.locator("rect")).toHaveCount(2);

  // 保存しなくても一覧に出る。「新しい問題」は白紙から始まる
  await page.getByRole("link", { name: "問題管理", exact: true }).click();
  await expect(row("類題")).toContainText("まだ保存していません");
  await expect(row("元")).toContainText("定期試験");
  await page.getByRole("link", { name: "新しい問題" }).click();
  await expect(page.getByLabel("題名")).toHaveValue("");
  await expect(page.getByLabel("問題文、出題意図、AIへの指示")).toHaveValue("");
  await page.getByRole("link", { name: "問題管理", exact: true }).click();
  page.on("dialog", (dialog) => dialog.accept());
  await row("類題").getByRole("button", { name: "下書きを破棄" }).click();
  await expect(row("類題")).toHaveCount(0);

  // 絞り込んだ問題だけを、AI用にコピーする
  await page.getByLabel("キーワード").fill(`元 ${tag}`);
  await page.getByRole("button", { name: "この1問と違う型の問題をAIで作る" }).click();
  await expect(page.getByText("1問の内容と難易度を入れた")).toBeVisible();
  const variety = await page.evaluate(() => navigator.clipboard.readText());
  expect(variety).toContain("$x^2=1$ を解け。");
  // ①に書いた内容は、その問題だけで使う
  expect(variety).not.toContain(`指示 ${tag}`);

  // 編集の破棄
  await row("元").getByRole("link").click();
  await openEditor(page);
  await page.getByLabel("題名").fill("書きかけ");
  await page.getByRole("button", { name: "変更を破棄する" }).click();
  await expect(page.getByLabel("題名")).toHaveValue(`元 ${tag}`);

  await page.getByRole("button", { name: "削除" }).click();
  await expect(page).toHaveURL(/\/problems$/);
  await expect(page.getByRole("button", { name: /ゴミ箱を見る/ })).toBeVisible();
  await expect(row("元")).toHaveCount(0);
  await page.getByRole("button", { name: /ゴミ箱を見る/ }).click();
  await row("元").getByRole("button", { name: "元に戻す" }).click();
  await expect(row("元")).toHaveCount(0);
  await page.getByRole("button", { name: "問題の一覧へ戻る" }).click();
  await expect(row("元")).toHaveCount(1);

  // 完全な削除。ほかのテストの問題を消さないよう、1問だけ選ぶ
  await row("元").getByRole("button", { name: "削除" }).click();
  await page.getByRole("button", { name: /ゴミ箱を見る/ }).click();
  await row("元").getByRole("button", { name: "完全に削除" }).click();
  await expect(row("元")).toHaveCount(0);
  await page.reload();
  // 読み込み直しても、ゴミ箱を見ているまま
  await expect(page.getByRole("button", { name: "問題の一覧へ戻る" })).toBeVisible();
  await expect(row("元")).toHaveCount(0);
});

test("設定した名前と注意事項を、読み込み直しても使う", async ({ page }) => {
  await login(page, true);
  await page.goto("/assignments/new");
  await expect(page.getByText("名前を登録すると")).toBeVisible();
  await page.getByRole("link", { name: "設定", exact: true }).first().click();
  await page.getByLabel("名前（あなたの問題").fill("教師 花子");
  await expect(page.getByText("著作権は，各問題の作成者に帰属します")).toBeVisible();
  await page.getByLabel("宿題の注意事項").fill("一行目\n二行目");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByText("保存しました。")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("名前（あなたの問題")).toHaveValue("教師 花子");
  await expect(page.getByLabel("宿題の注意事項")).toHaveValue("一行目\n二行目");
  await expect(page.getByLabel("連絡のお願い")).toHaveValue(/ご連絡ください/);
  await page.goto("/assignments/new");
  await expect(page.getByRole("heading", { name: "宿題を作る" })).toBeVisible();
  await expect(page.getByText("名前を登録すると")).toHaveCount(0);
});

test("今のパスワードを確かめて、新しいパスワードに変える", async ({ page }) => {
  const { email, password } = await login(page, true);
  await page.goto("/settings");
  const change = async (current: string, next: string, confirm = next) => {
    await page.getByLabel("今のパスワード").fill(current);
    await page.getByLabel("新しいパスワード（8文字以上）").fill(next);
    await page.getByLabel("新しいパスワード（確認").fill(confirm);
    await page.getByRole("button", { name: "パスワードを変更する" }).click();
  };
  const next = crypto.randomUUID();
  await change(password, next, `${next}x`);
  await expect(page.getByText("確認の欄と違います")).toBeVisible();
  await change("wrong-password", next);
  await expect(page.getByText("今のパスワードが違います")).toBeVisible();
  await change(password, next);
  await expect(page.getByText("変更しました。")).toBeVisible();

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/login$/);
  const signIn = async (value: string) => {
    await page.getByLabel("メールアドレス").fill(email);
    await page.getByLabel("パスワード").fill(value);
    await page.getByRole("button", { name: "ログイン" }).click();
  };
  await signIn(password);
  await expect(page.getByText("メールアドレスかパスワードが違います。")).toBeVisible();
  await signIn(next);
  await expect(page).toHaveURL(/\/problems$/);
});

test("生徒の基本情報と、問題の参考元を登録する", async ({ page }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await page.goto("/students");
  await openStudentForm(page);
  await page.getByLabel("名前", { exact: true }).fill(`生徒 ${tag}`);
  await page.getByLabel("編入コース").check();
  await page.getByLabel("担当科目（").fill("数学、物理");
  await page.getByLabel("週のコマ数").fill("2");
  await page.getByLabel("志望校（").fill(`大学${tag}`);
  await page.getByLabel("目標（").fill(`80点${tag}`);
  // 最後の欄は、Enterを押さずに登録しても入る
  await page.getByRole("button", { name: "登録", exact: true }).click();
  await expect(page).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  for (const text of ["数学、物理", /^2$/, `大学${tag}`, `80点${tag}`]) {
    await expect(page.getByRole("definition").filter({ hasText: text })).toBeVisible();
  }

  // 生徒に付けた志望校は、問題の候補にも出る
  await addProblem(page, `参考 ${tag}`, "$x$ を求めよ。", "$1$");
  // 候補は20件までなので、入力して絞り込む
  await page.getByLabel("志望校（").fill(tag);
  await expect(
    page.getByRole("group", { name: "志望校の候補" }).getByText(`大学${tag}`),
  ).toBeVisible();
  await page.getByLabel("参考元の学校").fill("東大");
  await page.getByLabel("参考元の年度").fill("2026");
  await expect(page.getByText("「東大 2026年 参考」と載ります")).toBeVisible();
  await page.getByLabel("改", { exact: true }).check();
  await page.getByRole("button", { name: "3年", exact: true }).click();
  await page.getByLabel("出題意図（").fill(`意図 ${tag}`);
  // 描き直せなかった図の場所には、貼り付けた画像が入る
  await page.getByRole("textbox", { name: "問題文", exact: true }).fill("前\n（図：写真）\n後");
  await expect(page.getByText("「（図：写真）」に図の画像が必要です。")).toBeVisible();
  await page
    .getByLabel("画像")
    .first()
    .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("textbox", { name: "問題文", exact: true })).toHaveValue(
    /^前\n\n!\[図\]\(img:.*\)\n\n後$/,
  );
  await expect(page.getByText("図の画像が必要です。")).toHaveCount(0);
  await saveProblem(page, `参考 ${tag}`);
  await openEditor(page);
  await expect(page.getByText("「東大 2026年 改」と載ります")).toBeVisible();
  await page.goto("/problems");
  await page.getByRole("button", { name: "3年", exact: true }).click();
  const row = page.getByRole("listitem").filter({ hasText: `参考 ${tag}` });
  for (const text of ["東大 2026年 改", "3年", `意図 ${tag}`])
    await expect(row).toContainText(text);
});

test("動かせる図を公開し、ログインしていない人がリンクから開く", async ({ page, browser }) => {
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await addProblem(page, `図 ${tag}`, "$y=ax$ のグラフをかけ。", "傾きを見る。");
  await page.getByText("解答に動かせる図（3Dなど）を付ける").click();
  const html = `<!doctype html><html><head><title>傾き ${tag}</title></head><body>
<input type="range" min="0" max="9" value="1" aria-label="a"><output>1</output><p id="cookie"></p>
<script>
const range = document.querySelector("input");
range.oninput = () => (document.querySelector("output").value = range.value);
try { document.cookie; } catch { document.querySelector("#cookie").textContent = "Cookieは読めない"; }
</script></body></html>`;
  await page.getByLabel("図のHTML").fill(`できました。\n\`\`\`html\n${html}\n\`\`\``);
  await expect(page.getByLabel("図の名前")).toHaveValue(`傾き ${tag}`);
  const preview = page.frameLocator('iframe[title="動かせる図のプレビュー"]');
  await preview.getByLabel("a").fill("5");
  await expect(preview.locator("output")).toHaveText("5");
  await page.getByRole("button", { name: "公開して解答に入れる" }).click();
  await expect(page.getByText("解答にリンクを入れました")).toBeVisible();
  await saveProblem(page, `図 ${tag}`);
  const link = page.getByRole("main").getByRole("link", { name: /^動かせる図/ });
  await expect(link).toContainText(`動かせる図：傾き ${tag}`);
  const url = (await link.getAttribute("href"))!;

  const student = await (await browser.newContext()).newPage();
  await student.goto(url);
  await student.getByLabel("a").fill("7");
  await expect(student.locator("output")).toHaveText("7");
  // ログイン中の教師が開いても、図のスクリプトはCookieを読めない
  await page.goto(url);
  await expect(page.getByText("Cookieは読めない")).toBeVisible();

  await page.goBack();
  await openEditor(page);
  await page.getByRole("button", { name: "公開をやめる" }).click();
  await expect(page.getByText("公開していません")).toBeVisible();
  expect((await student.reload())!.status()).toBe(404);
});

test("宿題を直し、解説済みやゴミ箱へ移し、生徒ごと完全に消す", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const tag = crypto.randomUUID().slice(0, 8);
  await login(page, true);
  await addProblem(page, `前 ${tag}`, "$x$ を求めよ。", "$x = 1$");
  await addProblem(page, `後 ${tag}`, "$y$ を求めよ。", "$2$");
  await page.goto("/students");
  await openStudentForm(page);
  await page.getByLabel("名前", { exact: true }).fill(`生徒 ${tag}`);
  await page.getByLabel("編入コース").check();
  await page.getByRole("button", { name: "登録", exact: true }).click();
  await expect(page).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  const studentUrl = page.url();
  await page.getByRole("main").getByRole("link", { name: "宿題を作る" }).click();
  await page.getByRole("checkbox", { name: `前 ${tag}` }).check();
  await page.getByRole("button", { name: "PDFを作る" }).click();
  await expect(page).toHaveURL(/\/assignments\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  const url = page.url();
  const clear = page.getByRole("button", { name: "方針がわかった" }).first();
  await clear.click();
  await expect(clear).toBeEnabled();

  await page.getByRole("link", { name: "編集", exact: true }).click();
  await page.getByLabel("出題日").fill("2026-02-03");
  await page.getByRole("checkbox", { name: `後 ${tag}` }).check();
  await page.getByRole("button", { name: "選んだ2問と設定" }).click();
  await page.getByRole("button", { name: `後 ${tag}を上へ` }).click();
  await page.getByRole("button", { name: "保存してPDFを作り直す" }).click();
  await expect(page).toHaveURL(url, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "宿題（2月3日出題）" })).toBeVisible();
  const items = page.getByRole("main").getByRole("listitem");
  await expect(items.first()).toContainText(`後 ${tag}`);
  await expect(items.nth(1).getByRole("button", { name: "方針がわかった" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect((await page.request.get(`/api/pdfs/${url.split("/").pop()}/both`)).ok()).toBe(true);

  await page.goto("/assignments");
  const row = page.getByRole("listitem").filter({ hasText: `生徒 ${tag}` });
  const status = page.getByRole("group", { name: "宿題の状態" });
  const show = (name: RegExp) => status.getByRole("button", { name }).click();
  await show(/^解説前（/);
  const press = async (target: typeof row, name: RegExp) => {
    await target.getByRole("button", { name }).click();
    await expect(target).toHaveCount(0);
  };
  const open = (name: RegExp) => page.getByRole("link", { name }).click();
  await press(row, /解説済みにする$/);
  await show(/^解説済み（/);
  await press(row, /解説前に戻す$/);
  await show(/^解説前（/);
  await press(row, /を削除$/);
  await show(/^ゴミ箱（/);
  await press(row, /元に戻す$/);
  await show(/^すべて（/);
  await expect(row).toHaveCount(1);

  // 学習状況と方針を書き、生徒を選ぶとまとめて出る。選んだ生徒は、戻っても残る
  await page.getByRole("button", { name: "学習状況と方針を書く" }).click();
  await page.getByLabel("現在の学習状況").fill(`状況 ${tag}`);
  await page.getByLabel("次回の宿題の方針").fill(`方針 ${tag}`);
  await page.getByRole("button", { name: "記録を保存" }).click();
  await expect(page.getByRole("button", { name: "学習状況と方針を書く" })).toBeVisible();
  await page.getByRole("button", { name: `生徒 ${tag}`, exact: true }).click();
  const overview = page.getByRole("region", { name: `生徒 ${tag}さんの今の状況` });
  await expect(overview).toContainText(`状況 ${tag}`);
  await expect(overview).toContainText(`方針 ${tag}`);
  await page
    .getByRole("listitem")
    .getByRole("link", { name: "宿題（2月3日出題）", exact: true })
    .click();
  await expect(page).toHaveURL(url);
  await expect(page.getByText(`方針 ${tag}`)).toBeVisible();
  await page.goBack();
  await expect(overview).toBeVisible();
  await page.getByRole("button", { name: "全員" }).click();
  await expect(overview).toHaveCount(0);

  // 設定した文を添えて、宿題の形式を説明する文をコピーする
  await page.goto("/settings");
  await page.getByLabel("終わりに添える文").fill(`添える文 ${tag}`);
  await page.getByRole("button", { name: "メッセージを保存" }).click();
  await expect(page.getByText("保存しました。")).toBeVisible();
  await page.goto("/assignments");
  await page.getByRole("button", { name: "コピー", exact: true }).click();
  await expect(page.getByText("コピーしました。")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(new RegExp(`■ 宿題のPDF[^]*■ 動かせる図[^]*添える文 ${tag}$`));

  await page.getByRole("link", { name: "更新情報" }).click();
  await expect(page.getByText("ver 1.0", { exact: true })).toBeVisible();

  // 担当終了にした生徒には、新しい宿題を作れない
  await page.goto("/students");
  const person = page.getByRole("row").filter({ hasText: `生徒 ${tag}` });
  await press(person, /担当終了にする$/);
  await page.goto("/assignments/new");
  await expect(page.getByRole("heading", { name: "宿題を作る" })).toBeVisible();
  await expect(page.getByLabel(`生徒 ${tag}`)).toHaveCount(0);
  await page.goto("/students?view=ended");
  await press(person, /担当中に戻す$/);

  // ゴミ箱に移しただけなら、宿題ごと元に戻せる
  await page.goto(studentUrl);
  await page.getByRole("button", { name: "削除", exact: true }).click();
  await expect(page.getByText("この生徒はゴミ箱に入っています")).toBeVisible();
  await page.goto("/assignments");
  await expect(page.getByRole("heading", { name: "宿題管理" })).toBeVisible();
  await expect(row).toHaveCount(0);
  await page.goto("/students?view=trash");
  await press(person, /元に戻す$/);
  await page.goto("/assignments");
  await expect(row).toHaveCount(1);

  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/students");
  await press(person, /を削除$/);
  await open(/^ゴミ箱（/);
  await press(person, /完全に削除$/);
  // 読み込み中の表示を先に返すので、状態コードでなく画面で確かめる
  await page.goto(url);
  await expect(page.getByText("見つかりません").first()).toBeVisible();
});

test("Adminが先生を追加し、その先生は共有された問題だけを見て宿題に使う", async ({
  page,
  browser,
}) => {
  const tag = crypto.randomUUID().slice(0, 8);
  const { email } = await login(page, true);
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = data.users.find((u) => u.email === email)!;
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "パスワードの変更" })).toBeVisible();
  await expect(page.getByText("先生を追加する")).toHaveCount(0);
  await admin
    .from("teachers")
    .update({ is_admin: true, full_name: `花子${tag}` })
    .eq("user_id", user.id)
    .throwOnError();
  await addProblem(page, `共有 ${tag}`, "共有の問題文", "共有の解答");
  await page.getByRole("button", { name: "共有する" }).click();
  await expect(page.getByRole("button", { name: "共有をやめる" })).toBeVisible();
  await addProblem(page, `秘密 ${tag}`, "本文", "解答");

  await page.goto("/settings");
  await page.getByLabel("先生の名前").fill(`太郎${tag}`);
  await page.getByLabel("先生のメールアドレス").fill(email);
  await page.getByRole("button", { name: "追加する" }).click();
  await expect(page.getByText("すでに登録されています")).toBeVisible();
  const added = `${crypto.randomUUID()}@example.com`;
  await page.getByLabel("先生のメールアドレス").fill(added);
  await page.getByRole("button", { name: "追加する" }).click();
  const notice = page.getByRole("status").filter({ hasText: `太郎${tag}さんを追加しました` });
  await expect(notice).toContainText(added);
  const password = await notice.locator("dd").last().innerText();

  const other = await (await browser.newContext({ locale: "ja-JP" })).newPage();
  await other.goto("/login");
  await other.getByLabel("メールアドレス").fill(added);
  await other.getByLabel("パスワード").fill(password);
  await other.getByRole("button", { name: "ログイン" }).click();
  await other.getByRole("searchbox", { name: "キーワード" }).fill(tag);
  const row = other.getByRole("listitem").filter({ hasText: `共有 ${tag}` });
  await expect(row).toContainText(`作成：花子${tag}`);
  await expect(row.getByRole("button")).toHaveCount(0);
  await expect(other.getByText(`秘密 ${tag}`)).toHaveCount(0);
  await row.getByRole("link").click();
  await expect(other.getByText("共有の解答")).toBeVisible();
  await expect(other.getByRole("button", { name: "保存" })).toHaveCount(0);

  await other.goto("/students");
  await openStudentForm(other);
  await other.getByLabel("名前", { exact: true }).fill(`生徒 ${tag}`);
  await other.getByLabel("編入コース").check();
  await other.getByRole("button", { name: "登録", exact: true }).click();
  await expect(other).toHaveURL(/\/students\/[0-9a-f-]{36}$/);
  await other.goto("/assignments/new");
  await other.getByLabel(`生徒 ${tag}`).check();
  await other.getByLabel(`共有 ${tag}`).check();
  await other.getByRole("button", { name: "PDFを作る" }).click();
  await expect(other).toHaveURL(/\/assignments\/[0-9a-f-]{36}$/, { timeout: 30_000 });

  await page.reload();
  await page.getByRole("button", { name: `太郎${tag}さんの利用を停止する` }).click();
  await expect(page.getByRole("button", { name: `太郎${tag}さんの利用を再開する` })).toBeVisible();
  await other.goto("/problems");
  await expect(other.getByText("利用を停止されています")).toBeVisible();
});
