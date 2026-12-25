import { beforeAll, describe, expect, test } from "vitest";
import { admin, anonymous, signIn } from "../local-supabase";

type Client = Awaited<ReturnType<typeof signIn>>;
const TABLES = [
  "teachers",
  "students",
  "subjects",
  "units",
  "problems",
  "solutions",
  "assignments",
  "assignment_problems",
  "assignment_students",
  "assignment_pdfs",
  "assignment_results",
  "visuals",
  "issued_problems",
] as const;

let teacher: Client;
let outsider: Client;
let problems: string[];
let student: string;
const assignment = crypto.randomUUID();
const path = `${assignment}/problems.pdf`;
const pdf = new Blob(["%PDF-1.4"], { type: "application/pdf" });

const saveProblem = async (title: string, id?: string) => {
  const { data, error } = await teacher.rpc("save_problem", {
    p_id: id,
    p_subject: "数学",
    p_unit: "微分",
    p_title: title,
    p_body: "本文",
    p_solution: "解答",
  });
  if (error) throw error;
  return data;
};

beforeAll(async () => {
  [teacher, outsider] = await Promise.all([signIn(true), signIn(false)]);
  problems = [await saveProblem("P1"), await saveProblem("P2")];
  const { data } = await teacher
    .from("students")
    .insert({ display_name: "S" })
    .select("id")
    .single()
    .throwOnError();
  student = data.id;
  const { error } = await teacher.storage.from("pdfs").upload(path, pdf);
  if (error) throw error;
  await teacher
    .rpc("create_assignment", {
      p_id: assignment,
      p_title: "第1回",
      p_problem_ids: [problems[1], problems[0]],
      p_student_ids: [student],
      p_pdfs: { problems: path },
    })
    .throwOnError();
});

describe("教師以外", () => {
  test("ログインしていても何も見えず、何も書けない", async () => {
    for (const table of TABLES) {
      const { data } = await outsider.from(table as "students").select("*");
      expect(data, table).toEqual([]);
    }
    const { error } = await outsider.from("students").insert({ display_name: "x" });
    expect(error?.code).toBe("42501");
    const { data: me } = await outsider.auth.getUser();
    const promoted = await outsider.from("teachers").insert({ user_id: me.user!.id });
    expect(promoted.error?.code).toBe("42501");
    expect((await outsider.storage.from("pdfs").download(path)).error).not.toBeNull();
    expect((await outsider.storage.from("pdfs").upload("x.pdf", pdf)).error).not.toBeNull();
  });

  test("ログインしなければ、表そのものを読めない", async () => {
    const client = anonymous();
    for (const table of TABLES) {
      expect((await client.from(table as "students").select("*")).error?.code, table).toBe("42501");
    }
    expect((await client.storage.from("pdfs").download(path)).error).not.toBeNull();
  });

  test("自分でアカウントを作れない", async () => {
    const { error } = await anonymous().auth.signUp({
      email: `${crypto.randomUUID()}@example.com`,
      password: crypto.randomUUID(),
    });
    expect(error?.code).toBe("signup_disabled");
  });
});

describe("履歴", () => {
  test("選んだ順番と、出した相手が残る", async () => {
    const { data } = await teacher
      .from("assignment_problems")
      .select("problem_id")
      .eq("assignment_id", assignment)
      .order("position");
    expect(data?.map((p) => p.problem_id)).toEqual([problems[1], problems[0]]);
    const issued = await teacher.from("issued_problems").select("*").eq("student_id", student);
    expect(issued.data).toHaveLength(2);
  });

  test("教師でも、表を直接には書き換えたり消したりできない", async () => {
    await teacher.from("assignments").update({ title: "x" }).eq("id", assignment);
    await teacher.from("assignment_pdfs").delete().eq("assignment_id", assignment);
    await teacher.from("assignments").delete().eq("id", assignment);
    await teacher.storage.from("pdfs").remove([path]);
    const { data } = await admin
      .from("assignments")
      .select("title, assignment_pdfs (kind)")
      .eq("id", assignment)
      .single();
    expect(data).toEqual({ title: "第1回", assignment_pdfs: [{ kind: "problems" }] });
    expect((await teacher.storage.from("pdfs").download(path)).error).toBeNull();
  });

  test("出した問題と相手は消せない", async () => {
    const problem = await teacher.from("problems").delete().eq("id", problems[0]);
    expect(problem.error?.code).toBe("23503");
    const person = await teacher.from("students").delete().eq("id", student);
    expect(person.error?.code).toBe("23503");
  });

  test("記録に失敗したら何も残らず、使わなかったPDFは片付けられる", async () => {
    const id = crypto.randomUUID();
    const unused = `${id}/problems.pdf`;
    await teacher.storage.from("pdfs").upload(unused, pdf);
    const { error } = await teacher.rpc("create_assignment", {
      p_id: id,
      p_title: "失敗",
      p_problem_ids: [crypto.randomUUID()],
      p_student_ids: [student],
      p_pdfs: { problems: unused },
    });
    expect(error?.code).toBe("23503");
    expect((await admin.from("assignments").select("id").eq("id", id)).data).toEqual([]);
    await teacher.storage.from("pdfs").remove([unused]);
    expect((await admin.storage.from("pdfs").download(unused)).error).not.toBeNull();
  });
});

test("問題を上書きしても、科目や単元は重複しない", async () => {
  await saveProblem("P1改", problems[0]);
  const { data } = await teacher
    .from("problems")
    .select("title, units (name, subjects (name))")
    .in("id", problems);
  expect(data?.map((p) => p.title).sort()).toEqual(["P1改", "P2"]);
  const units = await teacher
    .from("units")
    .select("id, subjects!inner (name)")
    .eq("name", "微分")
    .eq("subjects.name", "数学");
  expect(units.data).toHaveLength(1);
});

test("タグは空と重複を除き、付けた順に残る", async () => {
  const { data: id } = await teacher
    .rpc("save_problem", {
      p_subject: "数学",
      p_unit: "微分",
      p_title: "タグ",
      p_body: "",
      p_solution: "",
      p_tags: ["頻出", " 増減表 ", "", "頻出"],
    })
    .throwOnError();
  const { data } = await teacher.from("problems").select("tags").eq("id", id).single();
  expect(data?.tags).toEqual(["頻出", "増減表"]);
});

test("生徒のコースは、編入か定期試験だけを受け付ける", async () => {
  const set = (course: string | null) =>
    teacher.from("students").update({ course }).eq("id", student);
  expect((await set("transfer")).error).toBeNull();
  expect((await set("other")).error?.code).toBe("23514");
});

test("教師は自分の表紙の設定だけを変えられる", async () => {
  const { data: me } = await teacher.auth.getUser();
  const id = me.user!.id;
  await teacher.from("teachers").update({ full_name: "本名" }).eq("user_id", id).throwOnError();
  const { data } = await teacher.from("teachers").select("full_name").eq("user_id", id).single();
  expect(data?.full_name).toBe("本名");
  const { data: other } = await outsider.auth.getUser();
  const moved = await teacher
    .from("teachers")
    .update({ user_id: other.user!.id })
    .eq("user_id", id);
  expect(moved.error?.code).toBe("42501");
  const { data: changed } = await outsider
    .from("teachers")
    .update({ full_name: "x" })
    .eq("user_id", id)
    .select();
  expect(changed).toEqual([]);
});

test("完全に消せるのはゴミ箱の問題だけで、出題の記録は残る", async () => {
  const [unused, active] = [await saveProblem("未出題"), await saveProblem("使用中")];
  const issued = problems[0];
  await teacher
    .from("problems")
    .update({ archived_at: new Date().toISOString() })
    .in("id", [unused, issued])
    .throwOnError();
  const ids = [unused, active, issued];
  await teacher.from("problems").update({ intent: "意図" }).in("id", ids).throwOnError();
  await outsider.rpc("purge_own_problems", { p_ids: ids });
  const read = async () => {
    const { data } = await admin
      .from("problems")
      .select("id, title, body_md, intent, purged_at, solutions (body_md)")
      .in("id", ids);
    return new Map(data!.map((p) => [p.id, p]));
  };
  expect((await read()).get(issued)?.body_md).toBe("本文");

  await teacher.rpc("purge_own_problems", { p_ids: ids }).throwOnError();
  const after = await read();
  expect(after.has(unused)).toBe(false);
  expect(after.get(active)).toMatchObject({ body_md: "本文", intent: "意図" });
  expect(after.get(issued)).toMatchObject({
    ...{ body_md: "", intent: "" },
    solutions: { body_md: "" },
  });
  expect(after.get(issued)?.title).toMatch(/^P1/);
  const { data: history } = await teacher
    .from("assignment_problems")
    .select("problem_id")
    .eq("assignment_id", assignment);
  expect(history).toHaveLength(2);
});

test("参考元を問題と一緒に保存し、学校を消すと年度も消える", async () => {
  const save = async (school: string, id?: string) => {
    const { data } = await teacher
      .rpc("save_problem_with_intent", {
        p_intent: " 意図 ",
        p_id: id,
        p_subject: "数学",
        p_unit: "微分",
        p_title: "参考元",
        p_body: "本文",
        p_solution: "解答",
        p_source_school: school,
        p_source_year: 2026,
        p_adapted: true,
      })
      .throwOnError();
    const { data: row } = await teacher
      .from("problems")
      .select("id, source_school, source_year, adapted, intent")
      .eq("id", data as unknown as string)
      .single();
    return row!;
  };
  const saved = await save(" 東大 ");
  expect(saved).toMatchObject({
    source_school: "東大",
    source_year: 2026,
    adapted: true,
    intent: "意図",
  });
  expect(await save("", saved.id)).toEqual({
    id: saved.id,
    source_school: "",
    source_year: null,
    adapted: false,
    intent: "意図",
  });
});

test("1問に複数のジャンルを付け、空と重複を除いて順に残す", async () => {
  const save = async (genres: string[], id?: string) => {
    const { data, error } = await teacher.rpc("save_problem_with_genres", {
      ...{ p_id: id, p_genres: genres, p_subject: "数学", p_title: "ジャンル" },
      ...{ p_intent: "", p_body: "", p_solution: "", p_source_school: "", p_adapted: false },
    });
    if (error) return error.code;
    const { data: row } = await teacher
      .from("problems")
      .select("id, more_genres, units (name)")
      .eq("id", data as unknown as string)
      .single();
    return row!;
  };
  const saved = await save([" 積分 ", "", "微分", "積分", "重積分"]);
  expect(saved).toMatchObject({ units: { name: "積分" }, more_genres: ["微分", "重積分"] });
  const { id } = saved as { id: string };
  expect(await save(["微分"], id)).toMatchObject({ units: { name: "微分" }, more_genres: [] });
  expect(await save(["", " "])).toBe("23514");
});

test("出した問題にだけ結果を付けられ、後から直して消せる", async () => {
  const results = () => teacher.from("assignment_results");
  const key = { assignment_id: assignment, student_id: student, problem_id: problems[0] };
  await results()
    .upsert({ ...key, understanding: "none" })
    .throwOnError();
  await results()
    .upsert({ ...key, understanding: "partial" })
    .throwOnError();
  const { data } = await results().select("understanding").match(key);
  expect(data).toEqual([{ understanding: "partial" }]);
  const other = await saveProblem("出していない");
  const { error } = await results().insert({ ...key, problem_id: other, understanding: "clear" });
  expect(error?.code).toBe("23503");
  const denied = await outsider
    .from("assignment_results")
    .insert({ ...key, understanding: "partial" });
  expect(denied.error).not.toBeNull();
  await results().delete().match(key).throwOnError();
  expect((await results().select("understanding").match(key)).data).toEqual([]);
});

test("公開中の図だけを、番号を知っている人がログインせずに読める", async () => {
  const { data } = await teacher
    .from("visuals")
    .insert({ title: "円", html: "<p>図</p>" })
    .select("id")
    .single()
    .throwOnError();
  const read = async () => (await anonymous().rpc("published_visual", { p_id: data.id })).data;
  expect(await read()).toBe("<p>図</p>");
  const attack = await outsider.from("visuals").update({ html: "x" }).eq("id", data.id).select();
  expect(attack.data ?? []).toEqual([]);
  await teacher.from("visuals").update({ published: false }).eq("id", data.id).throwOnError();
  expect(await read()).toBeNull();
});

describe("宿題と生徒の編集と削除", () => {
  const id = crypto.randomUUID();
  const [oldPdf, newPdf] = [`${id}/1/problems.pdf`, `${id}/2/problems.pdf`];
  let person: string;
  const understanding = async () =>
    (await teacher.from("assignment_results").select("problem_id").eq("assignment_id", id)).data;

  beforeAll(async () => {
    const { data } = await teacher
      .from("students")
      .insert({ display_name: "T" })
      .select("id")
      .single()
      .throwOnError();
    person = data.id;
    await teacher.storage.from("pdfs").upload(oldPdf, pdf);
    await teacher.storage.from("pdfs").upload(newPdf, pdf);
    await teacher
      .rpc("create_assignment", {
        p_id: id,
        p_title: "前",
        p_problem_ids: problems,
        p_student_ids: [person],
        p_pdfs: { problems: oldPdf },
      })
      .throwOnError();
    await teacher
      .from("assignment_results")
      .insert(
        problems.map((problem_id) => ({
          ...{ assignment_id: id, student_id: person, problem_id },
          understanding: "clear",
        })),
      )
      .throwOnError();
  });

  test("教師でなければ、直すことも消すこともできない", async () => {
    const values = { p_id: id, p_title: "x", p_problem_ids: problems, p_pdfs: {} };
    for (const { error } of [
      await outsider.rpc("update_assignment", values),
      await outsider.rpc("update_dated_assignment", { ...values, p_issued_on: "2026-01-05" }),
      await outsider.rpc("create_dated_assignment", {
        ...values,
        p_issued_on: "2026-01-05",
        p_student_ids: [person],
      }),
      await outsider.rpc("set_assignment_closed", { p_id: id, p_closed: true }),
      await outsider.rpc("save_lesson_note", {
        p_assignment_id: id,
        p_student_id: student,
        p_progress: "a",
        p_next_plan: "b",
      }),
      await outsider.rpc("set_assignment_trashed", { p_id: id, p_trashed: true }),
      await outsider.rpc("delete_assignments", { p_ids: [id] }),
      await outsider.rpc("delete_student", { p_id: person }),
      await anonymous().rpc("delete_student", { p_id: person }),
    ]) {
      expect(error?.code).toBe("42501");
    }
  });

  test("問題を入れ替えて並べ直しても、続けて出す問題の理解度と、学習状況の記録は残る", async () => {
    const added = await saveProblem("P3");
    await teacher
      .rpc("save_lesson_note", {
        p_assignment_id: id,
        p_student_id: person,
        p_progress: "状況",
        p_next_plan: "方針",
      })
      .throwOnError();
    const { data: old } = await teacher
      .rpc("update_dated_assignment", {
        p_issued_on: "2026-01-05",
        p_id: id,
        p_title: "後",
        p_problem_ids: [added, problems[0]],
        p_pdfs: { problems: newPdf },
      })
      .throwOnError();
    expect(old).toEqual([oldPdf]);
    const { data } = await teacher
      .from("assignment_problems")
      .select("problem_id")
      .eq("assignment_id", id)
      .order("position");
    expect(data?.map((p) => p.problem_id)).toEqual([added, problems[0]]);
    expect(await understanding()).toEqual([{ problem_id: problems[0] }]);
    const notes = await teacher
      .from("assignment_students")
      .select("progress, next_plan")
      .eq("assignment_id", id);
    expect(notes.data).toEqual([{ progress: "状況", next_plan: "方針" }]);
    const issued = await teacher.from("issued_problems").select("*").eq("student_id", person);
    // 日本時間の 2026-01-05
    expect(issued.data?.map((i) => Date.parse(i.last_issued_at!))).toEqual(
      Array(2).fill(Date.parse("2026-01-04T15:00:00Z")),
    );
    await teacher.storage.from("pdfs").remove([oldPdf]);
    expect((await admin.storage.from("pdfs").download(oldPdf)).error).not.toBeNull();
  });

  test("ゴミ箱の宿題は、出題済みに数えない。戻せば数える", async () => {
    const issued = async () =>
      (await teacher.from("issued_problems").select("problem_id").eq("student_id", person)).data;
    const trash = (p_trashed: boolean) =>
      teacher.rpc("set_assignment_trashed", { p_id: id, p_trashed }).throwOnError();
    await trash(true);
    expect(await issued()).toEqual([]);
    await trash(false);
    expect(await issued()).toHaveLength(2);
  });

  test("生徒を消すと、その生徒の宿題も消え、ほかの宿題と問題は残る", async () => {
    const { data: paths } = await teacher.rpc("delete_student", { p_id: person }).throwOnError();
    expect(paths).toEqual([newPdf]);
    expect(await understanding()).toEqual([]);
    const ids = [id, assignment];
    const left = await admin.from("assignments").select("id").in("id", ids);
    expect(left.data).toEqual([{ id: assignment }]);
    expect((await admin.from("problems").select("id").in("id", problems)).data).toHaveLength(2);
  });
});

describe("先生どうし", () => {
  let other: Client;
  let shared: string;
  let secret: string;
  const image = `${crypto.randomUUID()}.png`;
  const hidden = `${crypto.randomUUID()}.png`;
  const png = new Blob(["x"], { type: "image/png" });
  const theirs = crypto.randomUUID();
  const theirPdf = `${theirs}/problems.pdf`;
  let theirStudent: string;
  const assign = (client: Client, id: string, problem: string, to: string, pdfPath: string) =>
    client.rpc("create_dated_assignment", {
      ...{ p_issued_on: "2026-12-24", p_id: id, p_title: "共有", p_problem_ids: [problem] },
      ...{ p_student_ids: [to], p_pdfs: { problems: pdfPath } },
    });

  beforeAll(async () => {
    other = await signIn(true);
    [shared, secret] = [await saveProblem("共有"), await saveProblem("秘密")];
    await teacher
      .from("problems")
      .update({ shared: true, body_md: `![図](img:${image})` })
      .eq("id", shared)
      .throwOnError();
    for (const name of [image, hidden]) await teacher.storage.from("images").upload(name, png);
    const { data } = await other
      .from("students")
      .insert({ display_name: "U" })
      .select("id")
      .single()
      .throwOnError();
    theirStudent = data.id;
    await other.storage.from("pdfs").upload(theirPdf, pdf);
  });

  test("生徒、宿題、PDF、共有していない問題は、ほかの先生に見えない", async () => {
    const tables = TABLES.filter((t) => t.startsWith("assignment") || t === "issued_problems");
    for (const table of tables) {
      expect((await other.from(table as "students").select("*")).data, table).toEqual([]);
    }
    expect((await other.from("students").select("id")).data).toEqual([{ id: theirStudent }]);
    expect((await other.from("visuals").select("id")).data).toEqual([]);
    const { data } = await other.from("problems").select("id").in("id", [shared, secret]);
    expect(data).toEqual([{ id: shared }]);
    const solutions = await other
      .from("solutions")
      .select("problem_id")
      .in("problem_id", [shared, secret]);
    expect(solutions.data).toEqual([{ problem_id: shared }]);
    expect((await other.storage.from("pdfs").download(path)).error).not.toBeNull();
    expect((await other.storage.from("images").download(image)).error).toBeNull();
    expect((await other.storage.from("images").download(hidden)).error).not.toBeNull();
  });

  test("共有した問題も、直せるのは作った先生だけ", async () => {
    const values = { p_subject: "x", p_unit: "x", p_title: "x", p_body: "x", p_solution: "x" };
    expect((await other.rpc("save_problem", { ...values, p_id: shared })).error).not.toBeNull();
    const { data } = await other
      .from("solutions")
      .update({ body_md: "x" })
      .eq("problem_id", shared)
      .select();
    expect(data).toEqual([]);
    const mine = (await other.auth.getUser()).data.user!.id;
    const taken = await other.from("problems").update({ owner_id: mine }).eq("id", shared).select();
    expect(taken.data).toEqual([]);
    const forged = await other.from("students").insert({
      display_name: "x",
      owner_id: (await teacher.auth.getUser()).data.user!.id,
    });
    expect(forged.error?.code).toBe("42501");
  });

  test("ほかの先生の宿題と生徒は、番号を知っていても変えられない", async () => {
    const p_id = assignment;
    const values = { p_id, p_title: "x", p_problem_ids: [shared], p_pdfs: {} };
    for (const { error } of [
      await other.rpc("update_assignment", values),
      await other.rpc("update_dated_assignment", { ...values, p_issued_on: "2026-01-05" }),
      await other.rpc("set_assignment_closed", { p_id, p_closed: true }),
      await other.rpc("set_assignment_trashed", { p_id, p_trashed: true }),
      await other.rpc("delete_assignments", { p_ids: [p_id] }),
      await other.rpc("delete_student", { p_id: student }),
    ]) {
      expect(error?.code).toBe("42501");
    }
    const note = await other.rpc("save_lesson_note", {
      p_assignment_id: p_id,
      p_student_id: student,
      p_progress: "a",
      p_next_plan: "b",
    });
    expect(note.error?.code).toBe("P0002");
    const kept = await teacher.from("assignment_problems").select("*").eq("assignment_id", p_id);
    expect(kept.data).toHaveLength(2);
  });

  test("共有した問題だけを宿題に使え、共有をやめて完全に消しても記録が残る", async () => {
    const id = crypto.randomUUID();
    expect((await assign(other, id, secret, theirStudent, theirPdf)).error?.code).toBe("23503");
    expect((await assign(other, id, shared, student, theirPdf)).error?.code).toBe("23503");
    await assign(other, theirs, shared, theirStudent, theirPdf).throwOnError();

    const archived_at = new Date().toISOString();
    await teacher.from("problems").update({ shared: false, archived_at }).eq("id", shared);
    const read = async () =>
      (await other.from("problems").select("title, body_md").eq("id", shared)).data;
    expect(await read()).toEqual([{ title: "共有", body_md: `![図](img:${image})` }]);
    await other.rpc("purge_own_problems", { p_ids: [shared] }).throwOnError();
    expect(await read()).toEqual([{ title: "共有", body_md: `![図](img:${image})` }]);
    await teacher.rpc("purge_own_problems", { p_ids: [shared] }).throwOnError();
    expect(await read()).toEqual([{ title: "共有", body_md: "" }]);
  });

  test("Adminだけが先生を追加し、止められる", async () => {
    const add = (client: Client, email: string) =>
      client.functions.invoke("create-teacher", {
        body: { email, password: crypto.randomUUID(), fullName: "追加" },
      });
    const id = (await teacher.auth.getUser()).data.user!.id;
    const target = (await other.auth.getUser()).data.user!.id;
    const email = `${crypto.randomUUID()}@example.com`;
    const stop = () => teacher.rpc("set_teacher_disabled", { p_user_id: target, p_disabled: true });
    for (const client of [teacher, outsider, anonymous()]) {
      expect((await add(client, email)).error?.context.status).toBe(403);
    }
    expect((await stop()).error?.code).toBe("42501");
    const self = await teacher.from("teachers").update({ is_admin: true }).eq("user_id", id);
    expect(self.error?.code).toBe("42501");

    await admin.from("teachers").update({ is_admin: true }).eq("user_id", id).throwOnError();
    expect((await add(teacher, email)).error).toBeNull();
    expect((await add(teacher, email)).error?.context.status).toBe(422);
    await stop().throwOnError();
    expect((await other.from("students").select("id")).data).toEqual([]);
    expect((await other.from("students").insert({ display_name: "x" })).error?.code).toBe("42501");
    const me = await teacher.rpc("set_teacher_disabled", { p_user_id: id, p_disabled: true });
    expect(me.error?.code).toBe("P0002");
  });
});
