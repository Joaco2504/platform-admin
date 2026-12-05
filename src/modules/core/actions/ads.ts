"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  adPackageFormSchema,
  advertiserFormSchema,
  campaignFormSchema,
  changeAdvertiserBillingSchema,
  deleteCampaignSchema,
  finishCampaignSchema,
  toggleAdPackageSchema,
  toggleCampaignActiveSchema,
  type AdPackageFormValues,
  type AdvertiserFormValues,
  type CampaignFormValues,
} from "@/modules/core/ads-schemas";
import { tryDeleteCorePublicImage } from "@/modules/core/ads-storage";
import type { AdvertiserBillingStatus } from "@/modules/core/ads-types";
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

function buildDeduplicatedTargets(
  campaignId: string,
  targetAppIds: string[],
  allLocalities: boolean,
  targetLocalityIds: string[]
): { campaign_id: string; app_id: string; locality_id: string | null }[] {
  const uniqueApps = Array.from(
    new Set(targetAppIds.map((id) => id.trim()).filter(Boolean))
  );

  if (allLocalities || targetLocalityIds.length === 0) {
    return uniqueApps.map((appId) => ({
      campaign_id: campaignId,
      app_id: appId,
      locality_id: null,
    }));
  }

  const uniqueLocalities = Array.from(
    new Set(targetLocalityIds.map((id) => id.trim()).filter(Boolean))
  );

  const seen = new Set<string>();
  const rows: {
    campaign_id: string;
    app_id: string;
    locality_id: string | null;
  }[] = [];

  for (const appId of uniqueApps) {
    for (const localityId of uniqueLocalities) {
      const key = `${appId}::${localityId}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      rows.push({
        campaign_id: campaignId,
        app_id: appId,
        locality_id: localityId,
      });
    }
  }

  return rows;
}

function revalidateAdsRoutes() {
  revalidatePath("/publicidad");
  revalidatePath("/");
}

// ============================================================================
// CAMPAÑAS (core.ad_campaigns + core.ad_campaign_targets)
// ============================================================================

export async function createCampaignAction(
  values: CampaignFormValues
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = campaignFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los campos de la campaña.",
      };
    }

    const data = parsed.data;
    const admin = createSupabaseAdminClient(session, "core");

    const { data: inserted, error: insertError } = await admin
      .from("ad_campaigns")
      .insert({
        title: data.title,
        is_house_ad: data.is_house_ad,
        advertiser_id: data.advertiser_id?.trim() || null,
        package_id: data.package_id?.trim() || null,
        image_url: data.image_url,
        placement: data.placement,
        action_type: data.action_type,
        action_value:
          data.action_type === "none" ? null : data.action_value?.trim() || null,
        priority_weight: data.priority_weight,
        agreed_price: data.agreed_price,
        currency: data.currency.toUpperCase(),
        starts_at: new Date(data.starts_at).toISOString(),
        expires_at: new Date(data.expires_at).toISOString(),
        is_active: data.is_active,
      })
      .select("id")
      .single();

    if (insertError || !inserted?.id) {
      return {
        ok: false,
        error: `No se pudo crear la campaña: ${insertError?.message ?? "respuesta vacía"}`,
      };
    }

    const campaignId = String(inserted.id);
    const targetRows = buildDeduplicatedTargets(
      campaignId,
      data.target_app_ids,
      data.all_localities,
      data.target_locality_ids
    );

    const { error: targetsError } = await admin
      .from("ad_campaign_targets")
      .insert(targetRows);

    if (targetsError) {
      await admin.from("ad_campaigns").delete().eq("id", campaignId);
      return {
        ok: false,
        error: `No se pudo guardar la segmentación de la campaña: ${targetsError.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: `Campaña "${data.title}" creada.`,
      data: { id: campaignId },
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo crear la campaña. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateCampaignAction(
  values: CampaignFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = campaignFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los campos de la campaña.",
      };
    }

    const data = parsed.data;
    const campaignId = data.id?.trim();
    if (!campaignId) {
      return { ok: false, error: "Falta el identificador de la campaña." };
    }

    const admin = createSupabaseAdminClient(session, "core");

    const [existingRes, previousTargetsRes] = await Promise.all([
      admin
        .from("ad_campaigns")
        .select("id, image_url")
        .eq("id", campaignId)
        .maybeSingle(),
      admin
        .from("ad_campaign_targets")
        .select("campaign_id, app_id, locality_id")
        .eq("campaign_id", campaignId),
    ]);

    if (existingRes.error || !existingRes.data) {
      return {
        ok: false,
        error:
          existingRes.error?.message ??
          "No se encontró la campaña que intentás editar.",
      };
    }

    const previousImageUrl =
      typeof existingRes.data.image_url === "string"
        ? existingRes.data.image_url
        : null;

    const { error: updateError } = await admin
      .from("ad_campaigns")
      .update({
        title: data.title,
        is_house_ad: data.is_house_ad,
        advertiser_id: data.advertiser_id?.trim() || null,
        package_id: data.package_id?.trim() || null,
        image_url: data.image_url,
        placement: data.placement,
        action_type: data.action_type,
        action_value:
          data.action_type === "none" ? null : data.action_value?.trim() || null,
        priority_weight: data.priority_weight,
        agreed_price: data.agreed_price,
        currency: data.currency.toUpperCase(),
        starts_at: new Date(data.starts_at).toISOString(),
        expires_at: new Date(data.expires_at).toISOString(),
        is_active: data.is_active,
      })
      .eq("id", campaignId);

    if (updateError) {
      return {
        ok: false,
        error: `No se pudo actualizar la campaña: ${updateError.message}`,
      };
    }

    // Reemplazo limpio de destinos sin violar `idx_ad_targets_unique`.
    const { error: deleteTargetsError } = await admin
      .from("ad_campaign_targets")
      .delete()
      .eq("campaign_id", campaignId);

    if (deleteTargetsError) {
      return {
        ok: false,
        error: `No se pudo limpiar la segmentación anterior: ${deleteTargetsError.message}`,
      };
    }

    const newTargets = buildDeduplicatedTargets(
      campaignId,
      data.target_app_ids,
      data.all_localities,
      data.target_locality_ids
    );

    const { error: insertTargetsError } = await admin
      .from("ad_campaign_targets")
      .insert(newTargets);

    if (insertTargetsError) {
      if (
        !previousTargetsRes.error &&
        Array.isArray(previousTargetsRes.data) &&
        previousTargetsRes.data.length > 0
      ) {
        await admin
          .from("ad_campaign_targets")
          .insert(previousTargetsRes.data);
      }
      return {
        ok: false,
        error: `No se pudo actualizar la segmentación: ${insertTargetsError.message}`,
      };
    }

    if (previousImageUrl && previousImageUrl !== data.image_url) {
      await tryDeleteCorePublicImage(admin, previousImageUrl);
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: `Cambios guardados en "${data.title}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar la campaña. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function toggleCampaignActiveAction(input: {
  id: string;
  is_active: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = toggleCampaignActiveSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Parámetros inválidos.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("ad_campaigns")
      .update({ is_active: parsed.data.is_active })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo cambiar el estado de la campaña: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: parsed.data.is_active
        ? "Campaña activada."
        : "Campaña pausada.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo cambiar el estado de la campaña. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function deleteCampaignAction(input: {
  id: string;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = deleteCampaignSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Identificador inválido.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { data: existing, error: fetchError } = await admin
      .from("ad_campaigns")
      .select("id, image_url")
      .eq("id", parsed.data.id)
      .maybeSingle();

    if (fetchError) {
      return {
        ok: false,
        error: `No se pudo ubicar la campaña: ${fetchError.message}`,
      };
    }

    await admin
      .from("ad_campaign_targets")
      .delete()
      .eq("campaign_id", parsed.data.id);

    const { error: deleteError } = await admin
      .from("ad_campaigns")
      .delete()
      .eq("id", parsed.data.id);

    if (deleteError) {
      return {
        ok: false,
        error: `No se pudo eliminar la campaña: ${deleteError.message}`,
      };
    }

    if (existing && typeof existing.image_url === "string") {
      await tryDeleteCorePublicImage(admin, existing.image_url);
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: "Campaña eliminada.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo eliminar la campaña. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function finishCampaignAction(input: {
  id: string;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = finishCampaignSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Identificador inválido.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("ad_campaigns")
      .update({
        is_active: false,
        expires_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo finalizar la campaña: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: "Campaña finalizada.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo finalizar la campaña. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

// ============================================================================
// ANUNCIANTES (core.advertisers)
// ============================================================================

export async function createAdvertiserAction(
  values: AdvertiserFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = advertiserFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los campos del anunciante.",
      };
    }

    const data = parsed.data;
    const admin = createSupabaseAdminClient(session, "core");

    const { error } = await admin.from("advertisers").insert({
      business_name: data.business_name,
      contact_name: data.contact_name?.trim() || null,
      whatsapp: data.whatsapp?.trim() || null,
      locality_id: data.locality_id?.trim() || null,
      billing_status: data.billing_status,
      notes: data.notes?.trim() || null,
    });

    if (error) {
      return {
        ok: false,
        error: `No se pudo crear el anunciante: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: `Anunciante "${data.business_name}" creado.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo crear el anunciante. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateAdvertiserAction(
  values: AdvertiserFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = advertiserFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los campos del anunciante.",
      };
    }

    const data = parsed.data;
    const advertiserId = data.id?.trim();
    if (!advertiserId) {
      return { ok: false, error: "Falta el identificador del anunciante." };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("advertisers")
      .update({
        business_name: data.business_name,
        contact_name: data.contact_name?.trim() || null,
        whatsapp: data.whatsapp?.trim() || null,
        locality_id: data.locality_id?.trim() || null,
        billing_status: data.billing_status,
        notes: data.notes?.trim() || null,
      })
      .eq("id", advertiserId);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el anunciante: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: `Cambios guardados en "${data.business_name}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el anunciante. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function changeAdvertiserBillingStatusAction(input: {
  id: string;
  billing_status: AdvertiserBillingStatus;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = changeAdvertiserBillingSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Estado de cobro inválido.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("advertisers")
      .update({ billing_status: parsed.data.billing_status })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el estado de cobro: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: "Estado de cobro actualizado.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el estado de cobro. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

// ============================================================================
// PAQUETES (core.ad_packages) — sin borrado físico
// ============================================================================

export async function createAdPackageAction(
  values: AdPackageFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = adPackageFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Revisá los campos del paquete.",
      };
    }

    const data = parsed.data;
    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin.from("ad_packages").insert({
      id: data.id,
      name: data.name,
      description: data.description?.trim() || null,
      max_apps: data.max_apps,
      suggested_price_usd: data.suggested_price_usd,
      priority_weight: data.priority_weight,
      is_active: data.is_active,
    });

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: `Ya existe un paquete con el slug "${data.id}". Elegí otro identificador.`,
        };
      }
      return {
        ok: false,
        error: `No se pudo crear el paquete: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: `Paquete "${data.name}" creado.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo crear el paquete. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function updateAdPackageAction(
  values: AdPackageFormValues
): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = adPackageFormSchema.safeParse(values);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Revisá los campos del paquete.",
      };
    }

    const data = parsed.data;
    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("ad_packages")
      .update({
        name: data.name,
        description: data.description?.trim() || null,
        max_apps: data.max_apps,
        suggested_price_usd: data.suggested_price_usd,
        priority_weight: data.priority_weight,
        is_active: data.is_active,
      })
      .eq("id", data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo actualizar el paquete: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: `Cambios guardados en "${data.name}".`,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo actualizar el paquete. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

export async function toggleAdPackageActiveAction(input: {
  id: string;
  is_active: boolean;
}): Promise<ActionResult> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = toggleAdPackageSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Parámetros inválidos.",
      };
    }

    const admin = createSupabaseAdminClient(session, "core");
    const { error } = await admin
      .from("ad_packages")
      .update({ is_active: parsed.data.is_active })
      .eq("id", parsed.data.id);

    if (error) {
      return {
        ok: false,
        error: `No se pudo cambiar el estado del paquete: ${error.message}`,
      };
    }

    revalidateAdsRoutes();

    return {
      ok: true,
      message: parsed.data.is_active
        ? "Paquete activado."
        : "Paquete desactivado.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo cambiar el estado del paquete. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}
