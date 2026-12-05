"use server";

import { revalidatePath } from "next/cache";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { getFirebaseMessagingForKey } from "@/lib/firebase/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  resolvePushAudienceInternal,
  type ResolvedPushTarget,
} from "@/modules/core/push-queries";
import {
  parsePushDataJson,
  pushAudienceFilterSchema,
  sendPushCampaignSchema,
  type PushAudienceFilterValues,
  type SendPushCampaignValues,
} from "@/modules/core/push-schemas";
import type {
  PushAudiencePreview,
  PushLogStatus,
  SendPushCampaignResult,
} from "@/modules/core/push-types";
import type { ActionResult } from "@/modules/core/types";

const FCM_MULTICAST_BATCH_SIZE = 500;
const PRUNE_DELETE_BATCH_SIZE = 200;

const PERMANENT_INVALID_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

function formatActionError(err: unknown, fallback: string): string {
  if (err instanceof SuperadminAuthError) {
    return err.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/**
 * Calcula en servidor la audiencia de una notificación push.
 * Devuelve únicamente conteos agregados y estado de credenciales Firebase.
 * Nunca devuelve tokens FCM.
 */
export async function previewPushAudienceAction(
  input: PushAudienceFilterValues
): Promise<ActionResult<PushAudiencePreview>> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = pushAudienceFilterSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los filtros de segmentación.",
      };
    }

    const audienceRes = await resolvePushAudienceInternal(
      session,
      parsed.data,
      { includeTokens: false }
    );

    if (!audienceRes.ok) {
      return { ok: false, error: audienceRes.error };
    }

    return {
      ok: true,
      message: "Audiencia calculada.",
      data: audienceRes.data.preview,
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo calcular la audiencia. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}

/**
 * Ejecuta un envío push multi-proyecto vía Firebase Cloud Messaging (o registra una
 * simulación cuando `dryRun` es `true`), limpia tokens permanentemente inválidos
 * de `core.device_tokens` y guarda la auditoría completa en `core.push_logs`.
 */
export async function sendPushCampaignAction(
  input: SendPushCampaignValues
): Promise<ActionResult<SendPushCampaignResult>> {
  try {
    const session = await requireSuperadminOrThrow();
    const parsed = sendPushCampaignSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Revisá los datos de la notificación.",
      };
    }

    const dataRes = parsePushDataJson(parsed.data.dataJson);
    if (!dataRes.ok) {
      return { ok: false, error: dataRes.error };
    }

    const {
      appId,
      localityId,
      tier,
      respectTaxiyaPromoPreference,
      title,
      body,
      dryRun,
    } = parsed.data;
    const payloadData = dataRes.data;

    const adminCore = createSupabaseAdminClient(session, "core");

    if (localityId !== "all") {
      const { data: locRow, error: locErr } = await adminCore
        .from("localities")
        .select("id")
        .eq("id", localityId)
        .maybeSingle();

      if (locErr || !locRow) {
        return {
          ok: false,
          error: "La localidad seleccionada ya no existe.",
        };
      }
    }

    const audienceRes = await resolvePushAudienceInternal(
      session,
      { appId, localityId, tier, respectTaxiyaPromoPreference },
      { includeTokens: !dryRun }
    );

    if (!audienceRes.ok) {
      return { ok: false, error: audienceRes.error };
    }

    const { preview, targets, appsById } = audienceRes.data;

    if (appId !== "all" && !appsById.has(appId)) {
      return {
        ok: false,
        error: "La aplicación seleccionada no existe en core.apps.",
      };
    }

    const logAppId = appId === "all" ? null : appId;
    const logLocalityId = localityId === "all" ? null : localityId;
    const targetedTokens = preview.totalDevices;

    // 1. Modo simulación: registra en core.push_logs sin llamar a FCM.
    if (dryRun) {
      const omittedApps = preview.unconfiguredSelectedApps.map(
        (entry) => `${entry.appName} (${entry.firebaseKey})`
      );
      const dryRunSummary =
        omittedApps.length > 0
          ? `Simulación sin envío real. Aplicaciones sin credenciales Firebase cargadas: ${omittedApps.join(", ")}.`
          : null;

      const { data: insertedLog, error: logError } = await adminCore
        .from("push_logs")
        .insert({
          sent_by: session.userId,
          app_id: logAppId,
          locality_id: logLocalityId,
          title,
          body,
          data: payloadData,
          targeted_tokens: targetedTokens,
          sent_count: 0,
          failed_count: 0,
          pruned_tokens: 0,
          status: "dry_run",
          error_summary: dryRunSummary,
        })
        .select("id")
        .single();

      if (logError) {
        return {
          ok: false,
          error: `No se pudo registrar la simulación en el historial: ${logError.message}`,
        };
      }

      revalidatePath("/notificaciones");

      return {
        ok: true,
        message: `Simulación registrada para ${targetedTokens} ${targetedTokens === 1 ? "dispositivo" : "dispositivos"}.`,
        data: {
          logId: insertedLog?.id ? String(insertedLog.id) : null,
          status: "dry_run",
          dryRun: true,
          targetedTokens,
          sentCount: 0,
          failedCount: 0,
          prunedTokens: 0,
          errorSummary: dryRunSummary,
          warning: omittedApps.length > 0,
        },
      };
    }

    // 2. Envío real vía Firebase Cloud Messaging.
    if (targetedTokens === 0) {
      return {
        ok: false,
        error:
          "No hay dispositivos registrados para la segmentación elegida. Ajustá los filtros o ejecutá una simulación.",
      };
    }

    const configuredTargets: ResolvedPushTarget[] = [];
    const omittedCountByApp = new Map<
      string,
      { appName: string; firebaseKey: string; count: number }
    >();

    for (const target of targets) {
      if (target.firebaseConfigured) {
        configuredTargets.push(target);
      } else {
        const existing = omittedCountByApp.get(target.appId);
        if (existing) {
          existing.count += 1;
        } else {
          omittedCountByApp.set(target.appId, {
            appName: target.appName,
            firebaseKey: target.firebaseKey,
            count: 1,
          });
        }
      }
    }

    if (configuredTargets.length === 0) {
      const missingAppsLabel = Array.from(omittedCountByApp.values())
        .map((item) => `${item.appName} (FIREBASE_${item.firebaseKey}_*)`)
        .join(", ");

      return {
        ok: false,
        error: `Ninguna aplicación con dispositivos en esta audiencia tiene credenciales de Firebase configuradas: ${missingAppsLabel}.`,
      };
    }

    const targetsByFirebaseKey = new Map<string, ResolvedPushTarget[]>();
    for (const target of configuredTargets) {
      const list = targetsByFirebaseKey.get(target.firebaseKey) ?? [];
      list.push(target);
      targetsByFirebaseKey.set(target.firebaseKey, list);
    }

    let sentCount = 0;
    let failedCount = 0;
    const rowIdsToPrune = new Set<string>();
    const errorCodeCounts = new Map<string, number>();
    const errorNotes: string[] = [];

    if (omittedCountByApp.size > 0) {
      const omittedParts: string[] = [];
      for (const omitted of omittedCountByApp.values()) {
        failedCount += omitted.count;
        omittedParts.push(
          `${omitted.appName} (${omitted.count} ${omitted.count === 1 ? "dispositivo" : "dispositivos"}, falta FIREBASE_${omitted.firebaseKey}_*)`
        );
      }
      errorNotes.push(
        `Aplicaciones omitidas por credenciales faltantes: ${omittedParts.join("; ")}.`
      );
    }

    const hasDataPayload = Object.keys(payloadData).length > 0;

    for (const [firebaseKey, projectTargets] of targetsByFirebaseKey) {
      let messaging: ReturnType<typeof getFirebaseMessagingForKey>;
      try {
        messaging = getFirebaseMessagingForKey(firebaseKey);
      } catch (err) {
        failedCount += projectTargets.length;
        errorNotes.push(
          `Proyecto ${firebaseKey}: ${
            err instanceof Error
              ? err.message
              : "No se pudo inicializar Firebase."
          }`
        );
        continue;
      }

      const batches = chunkArray(projectTargets, FCM_MULTICAST_BATCH_SIZE);
      for (const batch of batches) {
        try {
          const response = await messaging.sendEachForMulticast({
            tokens: batch.map((item) => item.fcmToken),
            notification: {
              title,
              body,
            },
            data: hasDataPayload ? payloadData : undefined,
          });

          sentCount += response.successCount;
          failedCount += response.failureCount;

          response.responses.forEach((itemRes, index) => {
            if (itemRes.success) return;
            const code = itemRes.error?.code ?? "messaging/unknown-error";
            errorCodeCounts.set(code, (errorCodeCounts.get(code) ?? 0) + 1);

            if (PERMANENT_INVALID_TOKEN_CODES.has(code)) {
              const target = batch[index];
              if (target) {
                for (const rowId of target.rowIds) {
                  rowIdsToPrune.add(rowId);
                }
              }
            }
          });
        } catch (batchErr) {
          failedCount += batch.length;
          errorNotes.push(
            `Error al enviar lote en ${firebaseKey}: ${
              batchErr instanceof Error ? batchErr.message : "Error de red FCM."
            }`
          );
        }
      }
    }

    // Limpieza automática de tokens permanentemente inválidos en core.device_tokens
    let prunedTokens = 0;
    const pruneIdsList = Array.from(rowIdsToPrune);
    if (pruneIdsList.length > 0) {
      for (const idChunk of chunkArray(pruneIdsList, PRUNE_DELETE_BATCH_SIZE)) {
        const { data: deletedRows, error: pruneErr } = await adminCore
          .from("device_tokens")
          .delete()
          .in("id", idChunk)
          .select("id");

        if (pruneErr) {
          errorNotes.push(
            `No se pudieron depurar algunos tokens inválidos: ${pruneErr.message}`
          );
        } else {
          prunedTokens += deletedRows?.length ?? 0;
        }
      }
    }

    if (errorCodeCounts.size > 0) {
      const codeSummary = Array.from(errorCodeCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([code, count]) => `${code}: ${count}`)
        .join(", ");
      errorNotes.push(`Códigos FCM: ${codeSummary}.`);
    }

    const errorSummary = errorNotes.length > 0 ? errorNotes.join(" ") : null;

    let status: PushLogStatus;
    if (sentCount > 0 && failedCount === 0) {
      status = "completed";
    } else if (sentCount > 0 && failedCount > 0) {
      status = "partial";
    } else {
      status = "failed";
    }

    const { data: insertedLog, error: logError } = await adminCore
      .from("push_logs")
      .insert({
        sent_by: session.userId,
        app_id: logAppId,
        locality_id: logLocalityId,
        title,
        body,
        data: payloadData,
        targeted_tokens: targetedTokens,
        sent_count: sentCount,
        failed_count: failedCount,
        pruned_tokens: prunedTokens,
        status,
        error_summary: errorSummary,
      })
      .select("id")
      .single();

    if (logError) {
      return {
        ok: false,
        error: `El envío se procesó (${sentCount}/${targetedTokens}), pero falló el registro en core.push_logs: ${logError.message}`,
      };
    }

    revalidatePath("/notificaciones");

    const pruneSuffix =
      prunedTokens > 0
        ? ` Se depuraron ${prunedTokens} ${prunedTokens === 1 ? "token inválido" : "tokens inválidos"}.`
        : "";

    const message =
      status === "completed"
        ? `Notificación enviada a ${sentCount} de ${targetedTokens} dispositivos.${pruneSuffix}`
        : status === "partial"
          ? `Envío parcial: ${sentCount} entregados y ${failedCount} fallidos.${pruneSuffix}`
          : `El envío falló en ${failedCount} de ${targetedTokens} dispositivos.${pruneSuffix}`;

    return {
      ok: true,
      message,
      data: {
        logId: insertedLog?.id ? String(insertedLog.id) : null,
        status,
        dryRun: false,
        targetedTokens,
        sentCount,
        failedCount,
        prunedTokens,
        errorSummary,
        warning: status !== "completed",
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(
        err,
        "No se pudo enviar la notificación. Revisá la conexión y probá de nuevo."
      ),
    };
  }
}
