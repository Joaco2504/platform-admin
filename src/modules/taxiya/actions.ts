"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/modules/core/types";
import {
  DRIVER_STATUS_LABELS,
  LANDMARK_STATUS_LABELS,
  SUPPORT_TICKET_STATUS_LABELS,
} from "@/modules/taxiya/constants";
import {
  companyFormSchema,
  deleteLandmarkSchema,
  moderateDriverStatusSchema,
  moderateLandmarkSchema,
  toggleCompanyStatusSchema,
  updateDriverAssignmentSchema,
  updateLandmarkSchema,
  updateSupportTicketStatusSchema,
  type CompanyFormValues,
  type ModerateDriverStatusInput,
  type UpdateDriverAssignmentInput,
  type UpdateLandmarkValues,
} from "@/modules/taxiya/schemas";
import { tryDeleteTaxiyaCompanyLogo } from "@/modules/taxiya/storage";
import type { LandmarkStatus, SupportTicketStatus } from "@/modules/taxiya/types";

function formatActionError(err: unknown, fallback: string): string {
  if (err instanceof SuperadminAuthError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export async function moderateDriverStatusAction(
  input: ModerateDriverStatusInput
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = moderateDriverStatusSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los datos del estado del conductor.",
      };
    }

    const { user_id, status } = parsed.data;

    // Protección anti-autobloqueo en servidor.
    if (user_id === session.userId && status !== "active") {
      return {
        ok: false,
        error:
          "No podés suspender, revocar ni pasar a pendiente tu propia cuenta de superadministrador.",
      };
    }

    const coreAdmin = createSupabaseAdminClient(session, "core");

    if (status === "revoked") {
      // Primero sincronizamos core.app_memberships a 'suspended' vía RPC oficial.
      const { error: rpcError } = await coreAdmin.rpc("admin_set_user_status", {
        p_user_id: user_id,
        p_status: "suspended",
        p_app_id: "taxiya_conductores",
      });

      if (rpcError) {
        return {
          ok: false,
          error: `No se pudo suspender la membresía en core: ${rpcError.message}`,
        };
      }

      // Luego aplicamos el estado exclusivo 'revoked' en taxiya.profiles.
      const taxiyaAdmin = createSupabaseAdminClient(session, "taxiya");
      const { error: revokeError } = await taxiyaAdmin
        .from("profiles")
        .update({ account_status: "revoked" })
        .eq("id", user_id);

      if (revokeError) {
        return {
          ok: false,
          error: `No se pudo marcar el legajo como revocado: ${revokeError.message}`,
        };
      }
    } else {
      const coreStatus =
        status === "pending"
          ? "pending_verification"
          : status === "suspended"
            ? "suspended"
            : "active";

      const { error: rpcError } = await coreAdmin.rpc("admin_set_user_status", {
        p_user_id: user_id,
        p_status: coreStatus,
        p_app_id: "taxiya_conductores",
      });

      if (rpcError) {
        return {
          ok: false,
          error: `No se pudo actualizar el estado del conductor: ${rpcError.message}`,
        };
      }
    }

    revalidatePath("/taxiya");
    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${user_id}`);
    revalidatePath("/");

    return {
      ok: true,
      message: `Legajo actualizado a ${DRIVER_STATUS_LABELS[status].toLowerCase()}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el estado del conductor. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateDriverAssignmentAction(
  input: UpdateDriverAssignmentInput
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = updateDriverAssignmentSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá la empresa y la fecha de vencimiento de la habilitación.",
      };
    }

    const { user_id, permit_expiry_date } = parsed.data;
    const normalizedCompanyId = parsed.data.company_id?.trim() || null;

    const admin = createSupabaseAdminClient(session, "taxiya");

    if (normalizedCompanyId) {
      const { data: company, error: companyErr } = await admin
        .from("taxi_companies")
        .select("id")
        .eq("id", normalizedCompanyId)
        .maybeSingle();

      if (companyErr) {
        return {
          ok: false,
          error: `No se pudo validar la empresa: ${companyErr.message}`,
        };
      }

      if (!company) {
        return {
          ok: false,
          error: "La empresa seleccionada no existe en taxiya.taxi_companies.",
        };
      }
    }

    const { error } = await admin
      .from("driver_details")
      .update({
        company_id: normalizedCompanyId,
        permit_expiry_date,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user_id);

    if (error) {
      return {
        ok: false,
        error: `No se pudieron guardar los datos del legajo: ${error.message}`,
      };
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: "Empresa y vencimiento de habilitación actualizados.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudieron guardar los datos del legajo. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function createTaxiCompanyAction(
  values: CompanyFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = companyFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los campos de la empresa.",
      };
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const { error } = await admin.from("taxi_companies").insert({
      name: parsed.data.name,
      locality_id: parsed.data.locality_id,
      badge_color: parsed.data.badge_color.toUpperCase(),
      logo_url: parsed.data.logo_url?.trim() || null,
      is_active: parsed.data.is_active,
    });

    if (error) {
      return {
        ok: false,
        error: `No se pudo crear la empresa: ${error.message}`,
      };
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: `Empresa "${parsed.data.name}" creada.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo crear la empresa. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateTaxiCompanyAction(
  values: CompanyFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = companyFormSchema.safeParse(values);

    if (!parsed.success || !parsed.data.id?.trim()) {
      return {
        ok: false,
        error:
          parsed.success
            ? "Falta el identificador de la empresa."
            : (parsed.error.issues[0]?.message ??
              "Revisá los campos de la empresa."),
      };
    }

    const companyId = parsed.data.id.trim();
    const nextLogoUrl = parsed.data.logo_url?.trim() || null;
    const admin = createSupabaseAdminClient(session, "taxiya");

    const { data: existing } = await admin
      .from("taxi_companies")
      .select("logo_url")
      .eq("id", companyId)
      .maybeSingle();

    const previousLogoUrl =
      existing && typeof existing.logo_url === "string"
        ? existing.logo_url
        : null;

    const { error } = await admin
      .from("taxi_companies")
      .update({
        name: parsed.data.name,
        locality_id: parsed.data.locality_id,
        badge_color: parsed.data.badge_color.toUpperCase(),
        logo_url: nextLogoUrl,
        is_active: parsed.data.is_active,
      })
      .eq("id", companyId);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar la empresa: ${error.message}`,
      };
    }

    if (previousLogoUrl && previousLogoUrl !== nextLogoUrl) {
      await tryDeleteTaxiyaCompanyLogo(admin, previousLogoUrl);
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: `Cambios guardados en "${parsed.data.name}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar la empresa. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function toggleTaxiCompanyActiveAction(input: {
  id: string;
  is_active: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = toggleCompanyStatusSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const { error } = await admin
      .from("taxi_companies")
      .update({ is_active: parsed.data.is_active })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo cambiar el estado de la empresa: ${error.message}`,
      };
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: parsed.data.is_active
        ? "Empresa activada."
        : "Empresa desactivada.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo cambiar el estado de la empresa. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function moderateLandmarkAction(input: {
  id: string;
  status: LandmarkStatus;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = moderateLandmarkSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const { error } = await admin
      .from("landmarks")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo moderar el punto de referencia: ${error.message}`,
      };
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: `Punto marcado como ${LANDMARK_STATUS_LABELS[parsed.data.status].toLowerCase()}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo moderar el punto de referencia. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateLandmarkAction(
  input: UpdateLandmarkValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = updateLandmarkSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá el nombre y la categoría del punto de referencia.",
      };
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const { error } = await admin
      .from("landmarks")
      .update({
        name: parsed.data.name,
        category: parsed.data.category,
      })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el punto de referencia: ${error.message}`,
      };
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: `Cambios guardados en "${parsed.data.name}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el punto de referencia. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function deleteLandmarkAction(input: {
  id: string;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = deleteLandmarkSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Falta el identificador del punto.",
      };
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const { error } = await admin
      .from("landmarks")
      .delete()
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo eliminar el punto de referencia: ${error.message}`,
      };
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: "Punto de referencia eliminado.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo eliminar el punto de referencia. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateSupportTicketStatusAction(input: {
  id: string;
  status: SupportTicketStatus;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = updateSupportTicketStatusSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const { error } = await admin
      .from("support_tickets")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el ticket: ${error.message}`,
      };
    }

    revalidatePath("/taxiya");

    return {
      ok: true,
      message: `Ticket actualizado a ${SUPPORT_TICKET_STATUS_LABELS[parsed.data.status].toLowerCase()}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el ticket. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}
