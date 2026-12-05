import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export type DatabaseSchema = "core" | "taxiya" | "karrito" | "public";

export async function createSupabaseServerClient(
  schema: DatabaseSchema = "core"
) {
  const { url, anonKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    db: { schema },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies directly; proxy.ts handles refresh.
        }
      },
    },
  });
}

export function createCoreServerClient() {
  return createSupabaseServerClient("core");
}

export function createTaxiyaServerClient() {
  return createSupabaseServerClient("taxiya");
}

export function createKarritoServerClient() {
  return createSupabaseServerClient("karrito");
}

export function createPublicServerClient() {
  return createSupabaseServerClient("public");
}
