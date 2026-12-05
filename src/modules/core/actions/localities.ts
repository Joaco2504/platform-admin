"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  localityFormSchema,
  toggleLocalityStatusSchema,
  type LocalityFormValues,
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

export async function createLocalityAction(
  values: LocalityFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = localityFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Revisá los campos del formulario.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin.from("localities").insert({
      id: parsed.data.id,
      name: parsed.data.name,
      province: parsed.data.province,
      country: parsed.data.country,
      is_active: parsed.data.is_active,
    });

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: `Ya existe una localidad con el slug "${parsed.data.id}". Elegí otro identificador.`,
        };
      }
      return {
        ok: false,
        error: `No se pudo crear la localidad: ${error.message}`,
      };
    }

    revalidatePath("/localidades");
    revalidatePath("/");

    return {
      ok: true,
      message: `Localidad "${parsed.data.name}" creada.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo crear la localidad. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateLocalityAction(
  values: LocalityFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = localityFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Revisá los campos del formulario.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("localities")
      .update({
        name: parsed.data.name,
        province: parsed.data.province,
        country: parsed.data.country,
        is_active: parsed.data.is_active,
      })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar la localidad: ${error.message}`,
      };
    }

    revalidatePath("/localidades");
    revalidatePath("/");

    return {
      ok: true,
      message: `Cambios guardados en "${parsed.data.name}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar la localidad. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function toggleLocalityStatusAction(input: {
  id: string;
  is_active: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = toggleLocalityStatusSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("localities")
      .update({ is_active: parsed.data.is_active })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo cambiar el estado: ${error.message}`,
      };
    }

    revalidatePath("/localidades");
    revalidatePath("/");

    return {
      ok: true,
      message: parsed.data.is_active
        ? "Localidad activada."
        : "Localidad desactivada.",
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
