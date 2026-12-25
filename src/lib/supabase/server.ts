import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { supabaseKey, supabaseUrl } from "./env";

export async function createClient() {
  const store = await cookies();
  return createServerClient<Database>(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // 画面の描画中は Cookie を書けない。更新は proxy.ts が行う
        }
      },
    },
  });
}

/** ログインしている先生の番号。画面の出し分けにだけ使い、読み書きの権限はデータベースが確かめる */
export async function currentUserId(supabase: Supabase): Promise<string> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? "";
}

export type Supabase = Awaited<ReturnType<typeof createClient>>;

const PAGE = 1000;

/** Supabase は1回に1000行までしか返さないので、最後まで読み進める */
export async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: Error | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}
