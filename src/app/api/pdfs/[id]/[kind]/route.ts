import { PDF_KIND_LABEL, type PdfKind } from "@/lib/pdf/document";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string; kind: string }> };

export async function GET(_: Request, { params }: Params) {
  const { id, kind } = await params;
  const supabase = await createClient();
  const { data: pdf } = await supabase
    .from("assignment_pdfs")
    .select("storage_path, assignments (title)")
    .eq("assignment_id", id)
    .eq("kind", kind)
    .maybeSingle();
  if (!pdf) return new Response("PDFが見つかりません。", { status: 404 });

  const title = pdf.assignments.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_");
  const { data } = await supabase.storage.from("pdfs").createSignedUrl(pdf.storage_path, 60, {
    download: `${title}_${PDF_KIND_LABEL[kind as PdfKind]}.pdf`,
  });
  if (!data) return new Response("PDFが見つかりません。", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
