import "server-only";
import { createClient } from "@supabase/supabase-js";
import {
  isVerifiedSuperadminSession,
  requireSuperadminOrThrow,
  SuperadminAuthError,
  type SuperadminSession,
} from "@/lib/auth/require-superadmin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import type { DatabaseSchema } from "@/lib/supabase/server";

function getServiceRoleKey(): string {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!serviceRoleKey) {
    throw new SuperadminAuthError(
      "CONFIG_ERROR",
      "Falta SUPABASE_SERVICE_ROLE_KEY en el entorno del servidor.",
      500
    );
  }

  return serviceRoleKey;
}

/**
 * Crea un cliente administrativo con `SUPABASE_SERVICE_ROLE_KEY`.
 * Exige una sesión ya validada por `requireSuperadmin()`.
 */
export function createSupabaseAdminClient(
  session: SuperadminSession,
  schema: DatabaseSchema = "core"
) {
  if (!isVerifiedSuperadminSession(session)) {
    throw new SuperadminAuthError(
      "FORBIDDEN",
      "Se requiere una sesión de superadministrador validada para usar la clave de servicio.",
      403
    );
  }

  const { url } = getSupabasePublicEnv();
  const serviceRoleKey = getServiceRoleKey();

  return createClient(url, serviceRoleKey, {
    db: { schema },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function getAuthorizedAdminClient(
  schema: DatabaseSchema = "core"
) {
  const session = await requireSuperadminOrThrow();
  return createSupabaseAdminClient(session, schema);
}
