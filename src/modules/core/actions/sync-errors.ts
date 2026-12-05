"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { deleteSyncErrorSchema } from "@/modules/core/schemas";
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

export async function deleteSyncErrorAction(input: {
  id: string;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = deleteSyncErrorSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Falta el identificador del error.",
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

    revalidatePath("/errores-sincronizacion");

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
    revalidatePath("/errores-sincronizacion");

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
