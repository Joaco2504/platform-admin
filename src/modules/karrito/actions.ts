"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/modules/core/types";
import {
  appConfigFormSchema,
  deleteAppConfigSchema,
  type AppConfigFormValues,
} from "@/modules/karrito/schemas";

function formatActionError(err: unknown, fallback: string): string {
  if (err instanceof SuperadminAuthError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export async function createKarritoConfigAction(
  values: AppConfigFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = appConfigFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los campos de la clave de configuración.",
      };
    }

    const admin = createSupabaseAdminClient(session, "karrito");
    const { error } = await admin.from("app_config").insert({
      key: parsed.data.key,
      value: parsed.data.value,
      description: parsed.data.description?.trim() || null,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: `Ya existe una clave llamada "${parsed.data.key}" en karrito.app_config.`,
        };
      }
      return {
        ok: false,
        error: `No se pudo crear la clave: ${error.message}`,
      };
    }

    revalidatePath("/karrito");

    return {
      ok: true,
      message: `Clave "${parsed.data.key}" creada.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo crear la clave. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateKarritoConfigAction(
  values: AppConfigFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = appConfigFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los campos de la clave de configuración.",
      };
    }

    const admin = createSupabaseAdminClient(session, "karrito");
    const { error } = await admin
      .from("app_config")
      .update({
        value: parsed.data.value,
        description: parsed.data.description?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("key", parsed.data.key);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar la clave: ${error.message}`,
      };
    }

    revalidatePath("/karrito");

    return {
      ok: true,
      message: `Cambios guardados en "${parsed.data.key}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar la clave. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function deleteKarritoConfigAction(input: {
  key: string;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = deleteAppConfigSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Falta la clave de configuración a eliminar.",
      };
    }

    const admin = createSupabaseAdminClient(session, "karrito");
    const { error } = await admin
      .from("app_config")
      .delete()
      .eq("key", parsed.data.key);

    if (error) {
      return {
        ok: false,
        error: `No se pudo eliminar la clave: ${error.message}`,
      };
    }

    revalidatePath("/karrito");

    return {
      ok: true,
      message: `Clave "${parsed.data.key}" eliminada.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo eliminar la clave. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}
