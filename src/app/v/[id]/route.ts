import { VISUAL_POLICY } from "@/features/visuals/policy";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

const page = (html: string, status = 200) =>
  new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // sandbox を付けると別のサイトとして扱われ、図の中のスクリプトから教師のログイン情報を読めない
      "Content-Security-Policy": `${VISUAL_POLICY}; sandbox allow-scripts`,
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-cache",
    },
  });

/** 動かせる図。リンクを知っていれば、ログインしなくても見られる */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (isUuid(id)) {
    const { data, error } = await (await createClient()).rpc("published_visual", { p_id: id });
    if (error) {
      console.error("published_visual", error);
      return page("<p>読み込めませんでした。少し待ってから開き直してください。</p>", 500);
    }
    if (data) return page(data);
  }
  return page("<p>この図は公開されていません。</p>", 404);
}
