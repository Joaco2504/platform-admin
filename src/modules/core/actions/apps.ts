"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  appFormSchema,
  changeAppStatusSchema,
  parseConfigJson,
  type AppFormValues,
} from "@/modules/core/schemas";
import type { ActionResult, AppStatus } from "@/modules/core/types";

function formatActionError(err: unknown, fallback: string): string {
  if (err instanceof SuperadminAuthError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export async function createAppAction(
  values: AppFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = appFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Revisá los campos del formulario.",
      };
    }

    const config = parseConfigJson(parsed.data.config_json);
    const admin = createSupabaseAdminClient(session, "core");

    const { error } = await admin.from("apps").insert({
      id: parsed.data.id,
      name: parsed.data.name,
      package_name: parsed.data.package_name || null,
      schema_name: parsed.data.schema_name || null,
      status: parsed.data.status,
      min_version: parsed.data.min_version,
      maintenance_message: parsed.data.maintenance_message || null,
      config,
    });

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: `Ya existe una aplicación con el slug "${parsed.data.id}". Elegí otro identificador.`,
        };
      }
      return {
        ok: false,
        error: `No se pudo crear la aplicación: ${error.message}`,
      };
    }

    revalidatePath("/", "layout");
    revalidatePath("/aplicaciones");

    return {
      ok: true,
      message: `Aplicación "${parsed.data.name}" creada.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo crear la aplicación. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateAppAction(
  values: AppFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = appFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Revisá los campos del formulario.",
      };
    }

    const config = parseConfigJson(parsed.data.config_json);
    const admin = createSupabaseAdminClient(session, "core");

    const { error } = await admin
      .from("apps")
      .update({
        name: parsed.data.name,
        package_name: parsed.data.package_name || null,
        schema_name: parsed.data.schema_name || null,
        status: parsed.data.status,
        min_version: parsed.data.min_version,
        maintenance_message: parsed.data.maintenance_message || null,
        config,
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar la aplicación: ${error.message}`,
      };
    }

    revalidatePath("/", "layout");
    revalidatePath("/aplicaciones");
    revalidatePath(`/aplicaciones/${parsed.data.id}`);

    return {
      ok: true,
      message: `Cambios guardados en "${parsed.data.name}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar la aplicación. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function changeAppStatusAction(input: {
  id: string;
  status: AppStatus;
  maintenance_message?: string | null;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = changeAppStatusSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de estado inválidos.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");

    const updatePayload: Record<string, unknown> = {
      status: parsed.data.status,
      updated_at: new Date().toISOString(),
    };

    if (parsed.data.maintenance_message !== undefined) {
      updatePayload.maintenance_message =
        parsed.data.maintenance_message?.trim() || null;
    }

    const { error } = await admin
      .from("apps")
      .update(updatePayload)
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo cambiar el estado: ${error.message}`,
      };
    }

    revalidatePath("/", "layout");
    revalidatePath("/aplicaciones");
    revalidatePath(`/aplicaciones/${parsed.data.id}`);

    const statusText =
      parsed.data.status === "active"
        ? "activa"
        : parsed.data.status === "maintenance"
          ? "en mantenimiento"
          : "deshabilitada";

    return {
      ok: true,
      message: `Estado actualizado a ${statusText}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo cambiar el estado. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}
