// Admin が先生のアカウントを作る。アカウントを作れる鍵は、アプリには置かず、この関数の中だけで使う

const url = Deno.env.get("SUPABASE_URL")!;
const key = (name: string) => JSON.parse(Deno.env.get(name)!)["default"] as string;
const secret = { apikey: key("SUPABASE_SECRET_KEYS"), "Content-Type": "application/json" };
const publishable = key("SUPABASE_PUBLISHABLE_KEYS");

const reply = (status: number, body: Record<string, string>) => Response.json(body, { status });

Deno.serve(async (request) => {
  // 呼んだ人の権限で確かめる
  const check = await fetch(`${url}/rest/v1/rpc/is_admin`, {
    method: "POST",
    headers: {
      apikey: publishable,
      Authorization: request.headers.get("Authorization") ?? "",
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (!check.ok || (await check.json()) !== true) return reply(403, { error: "not_admin" });

  const { email, password, fullName } = await request.json().catch(() => ({}));
  if (![email, password, fullName].every((v) => typeof v === "string" && v.trim())) {
    return reply(400, { error: "invalid" });
  }

  const created = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: secret,
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const user = await created.json();
  if (!created.ok) {
    console.error("create user", created.status, user.error_code);
    return reply(created.status === 422 ? 422 : 500, { error: user.error_code ?? "unknown" });
  }

  const added = await fetch(`${url}/rest/v1/teachers`, {
    method: "POST",
    headers: secret,
    body: JSON.stringify({ user_id: user.id, full_name: fullName.trim() }),
  });
  if (!added.ok) {
    console.error("add teacher", added.status, await added.text());
    // 今作ったアカウントだけが残ると、同じメールアドレスでやり直せない
    await fetch(`${url}/auth/v1/admin/users/${user.id}`, { method: "DELETE", headers: secret });
    return reply(500, { error: "unknown" });
  }
  return reply(200, { id: user.id });
});
