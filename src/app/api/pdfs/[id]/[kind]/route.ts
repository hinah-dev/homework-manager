import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string; kind: string }> };

export async function GET(_: Request, { params }: Params) {
  const { id, kind } = await params;
  const supabase = await createClient();
  const { data: pdf } = await supabase
    .from("assignment_pdfs")
    .select("storage_path")
    .eq("assignment_id", id)
    .eq("kind", kind)
    .maybeSingle();
  const { data } = pdf
    ? await supabase.storage.from("pdfs").createSignedUrl(pdf.storage_path, 60)
    : { data: null };
  if (!data) return new Response("PDFが見つかりません。", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
