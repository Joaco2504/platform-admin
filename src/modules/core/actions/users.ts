"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  MEMBERSHIP_STATUS_LABELS,
  PLAN_TIER_SHORT_LABELS,
} from "@/modules/core/constants";
import {
  setUserStatusSchema,
  setUserSubscriptionSchema,
  updateUserProfileNameSchema,
  type SetUserStatusInput,
  type SetUserSubscriptionInput,
  type UpdateUserProfileNameInput,
} from "@/modules/core/schemas";
import type { ActionResult, MembershipStatus } from "@/modules/core/types";
import { CORE_TO_KARRITO_PLAN_MAP } from "@/modules/karrito/constants";

function formatActionError(err: unknown, fallback: string): string {
  if (err instanceof SuperadminAuthError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export async function setUserStatusAction(
  input: SetUserStatusInput
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = setUserStatusSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los parámetros de estado del usuario.",
      };
    }

    const { p_user_id, p_status, p_app_id } = parsed.data;

    // Protección anti-autobloqueo obligatoria en servidor.
    if (p_user_id === session.userId && p_status !== "active") {
      return {
        ok: false,
        error:
          "No podés banear ni suspender tu propia cuenta de superadministrador.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");

    if (p_app_id !== null) {
      const { data: existingApp, error: appError } = await admin
        .from("apps")
        .select("id")
        .eq("id", p_app_id)
        .maybeSingle();

      if (appError) {
        return {
          ok: false,
          error: `No se pudo validar la aplicación: ${appError.message}`,
        };
      }

      if (!existingApp) {
        return {
          ok: false,
          error: `La aplicación "${p_app_id}" no existe en core.apps.`,
        };
      }
    }

    const { error } = await admin.rpc("admin_set_user_status", {
      p_user_id,
      p_status,
      p_app_id,
    });

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el estado: ${error.message}`,
      };
    }

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${p_user_id}`);
    revalidatePath("/");

    if (p_app_id === null) {
      return {
        ok: true,
        message:
          p_status === "banned"
            ? "Cuenta baneada globalmente."
            : "Cuenta reactivada.",
      };
    }

    const statusLabel =
      MEMBERSHIP_STATUS_LABELS[p_status as MembershipStatus] ?? p_status;
    return {
      ok: true,
      message: `Estado de membresía actualizado a ${statusLabel.toLowerCase()}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo cambiar el estado del usuario. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function setUserSubscriptionAction(
  input: SetUserSubscriptionInput
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = setUserSubscriptionSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los datos de la suscripción.",
      };
    }

    const { p_user_id, p_app_id, p_tier, p_expires_at } = parsed.data;
    const admin = createSupabaseAdminClient(session, "core");

    const { data: existingApp, error: appError } = await admin
      .from("apps")
      .select("id")
      .eq("id", p_app_id)
      .maybeSingle();

    if (appError) {
      return {
        ok: false,
        error: `No se pudo validar la aplicación: ${appError.message}`,
      };
    }

    if (!existingApp) {
      return {
        ok: false,
        error: `La aplicación "${p_app_id}" no existe en core.apps.`,
      };
    }

    const normalizedExpiresAt =
      p_tier === "free" || !p_expires_at?.trim()
        ? null
        : new Date(p_expires_at.trim()).toISOString();

    const { error } = await admin.rpc("admin_set_subscription", {
      p_user_id,
      p_app_id,
      p_tier,
      p_expires_at: normalizedExpiresAt,
    });

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el plan: ${error.message}`,
      };
    }

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${p_user_id}`);
    revalidatePath("/");

    const tierLabel = PLAN_TIER_SHORT_LABELS[p_tier];
    if (p_app_id === "karrito") {
      const karritoPlan = CORE_TO_KARRITO_PLAN_MAP[p_tier];
      return {
        ok: true,
        message: `Plan actualizado a ${tierLabel} (${karritoPlan} en Karrito).`,
      };
    }

    return {
      ok: true,
      message: `Plan actualizado a ${tierLabel}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el plan. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateUserProfileNameAction(
  input: UpdateUserProfileNameInput
): Promise<ActionResult<{ full_name: string }>> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = updateUserProfileNameSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Ingresá un nombre válido de 1 a 60 caracteres.",
      };
    }

    const { p_user_id, p_full_name } = parsed.data;
    const admin = createSupabaseAdminClient(session, "core");

    const { error } = await admin.rpc("admin_update_profile_name", {
      p_user_id,
      p_full_name,
    });

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el nombre: ${error.message}`,
      };
    }

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${p_user_id}`);
    revalidatePath("/");

    return {
      ok: true,
      message: `Nombre actualizado a "${p_full_name}".`,
      data: { full_name: p_full_name },
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el nombre. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}
