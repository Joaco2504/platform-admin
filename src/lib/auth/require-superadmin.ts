import "server-only";
import { redirect } from "next/navigation";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const SUPERADMIN_TOKEN = Symbol("SUPERADMIN_VERIFIED_TOKEN");

export type SuperadminErrorCode =
  | "CONFIG_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "VERIFICATION_FAILED";

export class SuperadminAuthError extends Error {
  readonly code: SuperadminErrorCode;
  readonly statusCode: number;

  constructor(code: SuperadminErrorCode, message: string, statusCode: number) {
    super(message);
    this.name = "SuperadminAuthError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface SuperadminSession {
  readonly userId: string;
  readonly email: string | null;
  readonly fullName: string | null;
  readonly isSuperadmin: true;
  readonly verifiedAt: string;
  readonly [SUPERADMIN_TOKEN]: true;
}

export function isVerifiedSuperadminSession(
  value: unknown
): value is SuperadminSession {
  return (
    typeof value === "object" &&
    value !== null &&
    SUPERADMIN_TOKEN in value &&
    (value as SuperadminSession)[SUPERADMIN_TOKEN] === true &&
    (value as SuperadminSession).isSuperadmin === true
  );
}

interface RequireSuperadminOptions {
  onFailure?: "redirect" | "throw";
}

function handleAuthFailure(
  onFailure: "redirect" | "throw",
  code: SuperadminErrorCode,
  message: string,
  statusCode: number,
  redirectPath: string
): never {
  if (onFailure === "throw") {
    throw new SuperadminAuthError(code, message, statusCode);
  }
  redirect(redirectPath);
}

/**
 * Valida la sesión actual contra Supabase Auth y confirma `is_superadmin = true`
 * en `core.profiles` antes de habilitar vistas o acciones privilegiadas.
 */
export async function requireSuperadmin(
  options: RequireSuperadminOptions = {}
): Promise<SuperadminSession> {
  const onFailure = options.onFailure ?? "redirect";

  if (!hasSupabasePublicEnv()) {
    handleAuthFailure(
      onFailure,
      "CONFIG_ERROR",
      "Faltan las variables públicas de Supabase en el entorno.",
      500,
      "/login?error=configuracion"
    );
  }

  const supabase = await createSupabaseServerClient("core");
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    handleAuthFailure(
      onFailure,
      "UNAUTHENTICATED",
      "Tu sesión venció o no iniciaste sesión.",
      401,
      "/login"
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, is_superadmin")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    handleAuthFailure(
      onFailure,
      "VERIFICATION_FAILED",
      "No se pudo verificar el permiso de superadministrador en core.profiles.",
      503,
      "/login?error=verificacion"
    );
  }

  if (!profile || profile.is_superadmin !== true) {
    handleAuthFailure(
      onFailure,
      "FORBIDDEN",
      "Tu cuenta no tiene permisos de superadministrador.",
      403,
      "/login?error=sin-permisos"
    );
  }

  const rawFullName =
    typeof profile.full_name === "string" && profile.full_name.trim()
      ? profile.full_name.trim()
      : null;

  return {
    userId: user.id,
    email: user.email ?? null,
    fullName: rawFullName,
    isSuperadmin: true,
    verifiedAt: new Date().toISOString(),
    [SUPERADMIN_TOKEN]: true,
  };
}

export async function requireSuperadminOrThrow(): Promise<SuperadminSession> {
  return requireSuperadmin({ onFailure: "throw" });
}
