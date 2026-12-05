"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  deleteSyncErrorSchema,
  toggleSyncErrorResolvedSchema,
} from "@/modules/core/schemas";
import type { ActionResult } from "@/modules/core/types";

function formatActionError(err: unknown, fallback: string): string {
  if (err instanceof SuperadminAuthError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

function revalidateSyncErrorRoutes() {
  revalidatePath("/errores-sincronizacion");
  revalidatePath("/", "layout");
}

export async function toggleSyncErrorResolvedAction(input: {
  id: string;
  resolved: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = toggleSyncErrorResolvedSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Falta el identificador del error.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const resolvedAt = parsed.data.resolved ? new Date().toISOString() : null;

    const { error } = await admin
      .from("sync_errors")
      .update({ resolved_at: resolvedAt })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el estado del error: ${error.message}`,
      };
    }

    revalidateSyncErrorRoutes();

    return {
      ok: true,
      message: parsed.data.resolved
        ? "Error marcado como resuelto."
        : "Error reabierto como pendiente.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el estado del error. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function deleteSyncErrorAction(input: {
  id: string;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = deleteSyncErrorSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Falta el identificador del error.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("sync_errors")
      .delete()
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo eliminar el error: ${error.message}`,
      };
    }

    revalidateSyncErrorRoutes();

    return {
      ok: true,
      message: "Error de sincronización eliminado.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo eliminar el error. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function purgeOldSyncErrorsAction(): Promise<
  ActionResult<{ deletedCount: number }>
> {
  try {
    const session = await requireSuperadminOrThrow();
    const admin = createSupabaseAdminClient(session, "core");

    const sevenDaysAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { error, count } = await admin
      .from("sync_errors")
      .delete({ count: "exact" })
      .lt("created_at", sevenDaysAgo);

    if (error) {
      return {
        ok: false,
        error: `No se pudieron eliminar los errores antiguos: ${error.message}`,
      };
    }

    const deletedCount = count ?? 0;
    revalidateSyncErrorRoutes();

    return {
      ok: true,
      message:
        deletedCount === 0
          ? "No había errores anteriores a 7 días para eliminar."
          : deletedCount === 1
            ? "Se eliminó 1 error anterior a 7 días."
            : `Se eliminaron ${deletedCount} errores anteriores a 7 días.`,
      data: { deletedCount },
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudieron eliminar los errores antiguos. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function deleteResolvedSyncErrorsAction(): Promise<
  ActionResult<{ deletedCount: number }>
> {
  try {
    const session = await requireSuperadminOrThrow();
    const admin = createSupabaseAdminClient(session, "core");

    const { error, count } = await admin
      .from("sync_errors")
      .delete({ count: "exact" })
      .not("resolved_at", "is", null);

    if (error) {
      return {
        ok: false,
        error: `No se pudieron eliminar los errores resueltos: ${error.message}`,
      };
    }

    const deletedCount = count ?? 0;
    revalidateSyncErrorRoutes();

    return {
      ok: true,
      message:
        deletedCount === 0
          ? "No había errores resueltos para eliminar."
          : deletedCount === 1
            ? "Se eliminó 1 error resuelto."
            : `Se eliminaron ${deletedCount} errores resueltos.`,
      data: { deletedCount },
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudieron eliminar los errores resueltos. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}
