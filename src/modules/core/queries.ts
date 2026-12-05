import "server-only";
import { createCoreServerClient } from "@/lib/supabase/server";
import type {
  CoreAppSummary,
  CoreAppsConnectionResult,
} from "@/modules/core/types";

type RawAppRow = Record<string, unknown>;

function normalizeAppRow(row: RawAppRow, index: number): CoreAppSummary {
  const idCandidate = row.id ?? row.slug ?? row.code ?? row.app_id;
  const nameCandidate = row.name ?? row.display_name ?? row.title ?? idCandidate;
  const activeCandidate =
    typeof row.is_active === "boolean"
      ? row.is_active
      : typeof row.active === "boolean"
        ? row.active
        : null;

  return {
    id: String(idCandidate ?? `app-${index + 1}`),
    name: String(nameCandidate ?? "Sin nombre"),
    isActive: activeCandidate,
  };
}

/**
 * Consulta `core.apps` para confirmar conectividad y lectura del esquema `core`
 * con la sesión actual del superadministrador.
 */
export async function getCoreAppsConnectionStatus(): Promise<CoreAppsConnectionResult> {
  try {
    const supabase = await createCoreServerClient();
    const { data, count, error } = await supabase
      .from("apps")
      .select("*", { count: "exact" })
      .limit(20);
    const checkedAt = new Date().toISOString();

    if (error) {
      return {
        connected: false,
        errorMessage: error.message,
        errorCode: error.code ?? null,
        checkedAt,
      };
    }

    const rows = Array.isArray(data) ? (data as RawAppRow[]) : [];

    return {
      connected: true,
      totalCount: count ?? rows.length,
      apps: rows.map(normalizeAppRow),
      checkedAt,
    };
  } catch (err) {
    return {
      connected: false,
      errorMessage:
        err instanceof Error
          ? err.message
          : "Error inesperado al consultar core.apps.",
      errorCode: null,
      checkedAt: new Date().toISOString(),
    };
  }
}
