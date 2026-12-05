import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export type BrowserDatabaseSchema = "core" | "taxiya" | "karrito" | "public";

export function createSupabaseBrowserClient(
  schema: BrowserDatabaseSchema = "core"
) {
  const { url, anonKey } = getSupabasePublicEnv();

  return createBrowserClient(url, anonKey, {
    db: { schema },
  });
}
