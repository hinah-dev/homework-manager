import "server-only";
import type { Supabase } from "@/lib/supabase/server";

/** 記録から外したPDFを保存場所から消す。消せなくても、記録の変更は済んでいるので続ける */
export async function removePdfs(supabase: Supabase, paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from("pdfs").remove(paths);
  if (error) console.error("removePdfs", error);
}
