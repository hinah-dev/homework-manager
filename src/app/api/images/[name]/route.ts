import { IMAGE_NAME } from "@/components/content/render-markdown";
import { createClient } from "@/lib/supabase/server";

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!IMAGE_NAME.test(name)) return new Response(null, { status: 404 });
  const supabase = await createClient();
  const { data } = await supabase.storage.from("images").download(name);
  if (!data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": data.type,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
