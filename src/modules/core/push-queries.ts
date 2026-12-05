import "server-only";
import type { SuperadminSession } from "@/lib/auth/require-superadmin";
import {
  getFirebaseConfigStatus,
  type FirebaseAppConfigStatus,
} from "@/lib/firebase/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import { formatCompactDateTimeAR } from "@/modules/core/formatters";
import type {
  PushAppOption,
  PushAudienceAppBreakdown,
  PushAudienceFilter,
  PushAudiencePreview,
  PushDeliveryChartPoint,
  PushLocalityOption,
  PushLogItem,
  PushLogStatus,
  PushPageData,
  PushUnconfiguredAppNotice,
} from "@/modules/core/push-types";
import type { AppStatus, QueryResult } from "@/modules/core/types";

const MISSING_ADMIN_ENV_ERROR =
  "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local. Completá las variables del entorno y reiniciá el servidor.";

const TAXIYA_APP_IDS = new Set(["taxiya_pasajeros", "taxiya_conductores"]);
const PAGE_CHUNK_SIZE = 1000;
const IN_FILTER_CHUNK_SIZE = 400;

interface CoreAppRow {
  id: string;
  name: string;
  status: AppStatus;
  config: Record<string, unknown>;
}

interface DeviceTokenRow {
  id: string;
  user_id: string;
  app_id: string;
  fcm_token: string;
}

interface ProfileAudienceRow {
  id: string;
  global_status: string;
  default_locality_id: string | null;
}

interface MembershipAudienceRow {
  user_id: string;
  app_id: string;
  status: string;
  subscription_tier: string;
}

export interface ResolvedPushTarget {
  appId: string;
  appName: string;
  firebaseKey: string;
  firebaseConfigured: boolean;
  missingEnvVars: string[];
  userId: string;
  fcmToken: string;
  rowIds: string[];
}

export interface ResolvedPushAudienceInternal {
  preview: PushAudiencePreview;
  targets: ResolvedPushTarget[];
  appsById: Map<string, CoreAppRow>;
  firebaseStatusByAppId: Map<string, FirebaseAppConfigStatus>;
}

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toAppStatus(value: unknown): AppStatus {
  if (value === "maintenance" || value === "disabled") {
    return value;
  }
  return "active";
}

function toPushLogStatus(value: unknown): PushLogStatus {
  if (
    value === "completed" ||
    value === "partial" ||
    value === "failed" ||
    value === "dry_run"
  ) {
    return value;
  }
  return "completed";
}

function normalizeJsonObject(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function chunkArray<T>(items: T[], chunkSize: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

async function fetchAllDeviceTokens(
  adminCore: ReturnType<typeof createSupabaseAdminClient>,
  appIdFilter: string
): Promise<{ data: DeviceTokenRow[]; error: string | null }> {
  const rows: DeviceTokenRow[] = [];
  let from = 0;

  while (true) {
    let query = adminCore
      .from("device_tokens")
      .select("id, user_id, app_id, fcm_token")
      .order("updated_at", { ascending: false })
      .range(from, from + PAGE_CHUNK_SIZE - 1);

    if (appIdFilter !== "all") {
      query = query.eq("app_id", appIdFilter);
    }

    const { data, error } = await query;
    if (error) {
      return { data: [], error: error.message };
    }

    const batch = (data ?? []) as Array<Record<string, unknown>>;
    for (const row of batch) {
      const fcmToken =
        typeof row.fcm_token === "string" ? row.fcm_token.trim() : "";
      if (!fcmToken) continue;
      rows.push({
        id: String(row.id ?? ""),
        user_id: String(row.user_id ?? ""),
        app_id: String(row.app_id ?? ""),
        fcm_token: fcmToken,
      });
    }

    if (batch.length < PAGE_CHUNK_SIZE) {
      break;
    }
    from += PAGE_CHUNK_SIZE;
  }

  return { data: rows, error: null };
}

/**
 * Resuelve la audiencia completa de una notificación push únicamente en servidor.
 * Aplica exclusiones por baneo global, suspensión en la app, localidad, plan y
 * preferencia promocional de TaxiYa, y deduplica por `(app_id, fcm_token)`.
 *
 * IMPORTANTE: `targets` contiene `fcmToken` solo para el motor FCM del servidor.
 * Nunca devolver `targets` al cliente.
 */
export async function resolvePushAudienceInternal(
  session: SuperadminSession,
  filter: PushAudienceFilter,
  options: { includeTokens: boolean }
): Promise<QueryResult<ResolvedPushAudienceInternal>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR };
  }

  try {
    const adminCore = createSupabaseAdminClient(session, "core");

    const { data: appsRaw, error: appsError } = await adminCore
      .from("apps")
      .select("id, name, status, config")
      .order("name", { ascending: true });

    if (appsError) {
      return {
        ok: false,
        error: `No se pudieron leer las aplicaciones: ${appsError.message}`,
      };
    }

    const apps: CoreAppRow[] = (appsRaw ?? []).map((row) => ({
      id: String(row.id ?? ""),
      name: String(row.name ?? ""),
      status: toAppStatus(row.status),
      config: normalizeJsonObject(row.config),
    }));

    const appsById = new Map<string, CoreAppRow>(
      apps.map((app) => [app.id, app])
    );

    const effectiveAppId =
      filter.appId !== "all" && appsById.has(filter.appId)
        ? filter.appId
        : "all";

    const firebaseStatuses = getFirebaseConfigStatus(apps);
    const firebaseStatusByAppId = new Map<string, FirebaseAppConfigStatus>(
      firebaseStatuses.map((status) => [status.appId, status])
    );

    const selectedApps =
      effectiveAppId === "all"
        ? apps
        : apps.filter((app) => app.id === effectiveAppId);

    const tokensRes = await fetchAllDeviceTokens(adminCore, effectiveAppId);
    if (tokensRes.error) {
      return {
        ok: false,
        error: `No se pudieron leer los tokens de dispositivos: ${tokensRes.error}`,
      };
    }

    const rawTokens = tokensRes.data.filter((token) =>
      appsById.has(token.app_id)
    );

    const distinctUserIds = Array.from(
      new Set(rawTokens.map((token) => token.user_id).filter(Boolean))
    );

    const profilesById = new Map<string, ProfileAudienceRow>();
    const membershipsByUserApp = new Map<string, MembershipAudienceRow>();
    const taxiyaPromoOptOutUserIds = new Set<string>();

    if (distinctUserIds.length > 0) {
      for (const userChunk of chunkArray(
        distinctUserIds,
        IN_FILTER_CHUNK_SIZE
      )) {
        const { data: profilesChunk, error: profilesErr } = await adminCore
          .from("profiles")
          .select("id, global_status, default_locality_id")
          .in("id", userChunk);

        if (profilesErr) {
          return {
            ok: false,
            error: `No se pudieron consultar los perfiles de audiencia: ${profilesErr.message}`,
          };
        }

        for (const row of profilesChunk ?? []) {
          profilesById.set(String(row.id), {
            id: String(row.id),
            global_status: String(row.global_status ?? "active"),
            default_locality_id:
              typeof row.default_locality_id === "string"
                ? row.default_locality_id
                : null,
          });
        }

        let membershipQuery = adminCore
          .from("app_memberships")
          .select("user_id, app_id, status, subscription_tier")
          .in("user_id", userChunk);

        if (effectiveAppId !== "all") {
          membershipQuery = membershipQuery.eq("app_id", effectiveAppId);
        }

        const { data: membershipsChunk, error: membershipsErr } =
          await membershipQuery;

        if (membershipsErr) {
          return {
            ok: false,
            error: `No se pudieron consultar las membresías de audiencia: ${membershipsErr.message}`,
          };
        }

        for (const row of membershipsChunk ?? []) {
          const userId = String(row.user_id);
          const appId = String(row.app_id);
          membershipsByUserApp.set(`${userId}::${appId}`, {
            user_id: userId,
            app_id: appId,
            status: String(row.status ?? "active"),
            subscription_tier: String(row.subscription_tier ?? "free"),
          });
        }
      }

      if (filter.respectTaxiyaPromoPreference) {
        const taxiyaUserIds = Array.from(
          new Set(
            rawTokens
              .filter((token) => TAXIYA_APP_IDS.has(token.app_id))
              .map((token) => token.user_id)
          )
        );

        if (taxiyaUserIds.length > 0) {
          const adminTaxiya = createSupabaseAdminClient(session, "taxiya");
          for (const userChunk of chunkArray(
            taxiyaUserIds,
            IN_FILTER_CHUNK_SIZE
          )) {
            const { data: taxiyaProfiles, error: taxiyaErr } = await adminTaxiya
              .from("profiles")
              .select("id, notify_promos")
              .in("id", userChunk)
              .eq("notify_promos", false);

            if (taxiyaErr) {
              return {
                ok: false,
                error: `No se pudieron consultar las preferencias promocionales de TaxiYa: ${taxiyaErr.message}`,
              };
            }

            for (const row of taxiyaProfiles ?? []) {
              taxiyaPromoOptOutUserIds.add(String(row.id));
            }
          }
        }
      }
    }

    let excludedByTaxiyaPromoCount = 0;
    const deduplicatedMap = new Map<
      string,
      {
        appId: string;
        userId: string;
        fcmToken: string;
        rowIds: string[];
      }
    >();

    for (const token of rawTokens) {
      const profile = profilesById.get(token.user_id);
      if (!profile || profile.global_status === "banned") {
        continue;
      }

      if (
        filter.localityId !== "all" &&
        profile.default_locality_id !== filter.localityId
      ) {
        continue;
      }

      const membership = membershipsByUserApp.get(
        `${token.user_id}::${token.app_id}`
      );
      if (membership && membership.status === "suspended") {
        continue;
      }

      if (filter.tier !== "all") {
        if (!membership || membership.subscription_tier !== filter.tier) {
          continue;
        }
      }

      if (
        filter.respectTaxiyaPromoPreference &&
        TAXIYA_APP_IDS.has(token.app_id) &&
        taxiyaPromoOptOutUserIds.has(token.user_id)
      ) {
        excludedByTaxiyaPromoCount += 1;
        continue;
      }

      const dedupeKey = `${token.app_id}::${token.fcm_token}`;
      const existing = deduplicatedMap.get(dedupeKey);
      if (existing) {
        existing.rowIds.push(token.id);
      } else {
        deduplicatedMap.set(dedupeKey, {
          appId: token.app_id,
          userId: token.user_id,
          fcmToken: token.fcm_token,
          rowIds: [token.id],
        });
      }
    }

    const targets: ResolvedPushTarget[] = [];
    const tokensCountByApp = new Map<string, number>();
    const usersSetByApp = new Map<string, Set<string>>();
    const allUniqueUsers = new Set<string>();

    for (const item of deduplicatedMap.values()) {
      const app = appsById.get(item.appId);
      const fbStatus = firebaseStatusByAppId.get(item.appId);
      if (!app || !fbStatus) continue;

      tokensCountByApp.set(
        item.appId,
        (tokensCountByApp.get(item.appId) ?? 0) + 1
      );
      const appUsers = usersSetByApp.get(item.appId) ?? new Set<string>();
      appUsers.add(item.userId);
      usersSetByApp.set(item.appId, appUsers);
      allUniqueUsers.add(item.userId);

      if (options.includeTokens) {
        targets.push({
          appId: item.appId,
          appName: app.name,
          firebaseKey: fbStatus.firebaseKey,
          firebaseConfigured: fbStatus.configured,
          missingEnvVars: fbStatus.missingVars,
          userId: item.userId,
          fcmToken: item.fcmToken,
          rowIds: item.rowIds,
        });
      }
    }

    const breakdown: PushAudienceAppBreakdown[] = selectedApps.map((app) => {
      const fbStatus = firebaseStatusByAppId.get(app.id);
      return {
        appId: app.id,
        appName: app.name,
        appStatus: app.status,
        firebaseKey: fbStatus?.firebaseKey ?? app.id.toUpperCase(),
        firebaseConfigured: fbStatus?.configured ?? false,
        missingEnvVars: fbStatus?.missingVars ?? [],
        tokensCount: tokensCountByApp.get(app.id) ?? 0,
        uniqueUsersCount: usersSetByApp.get(app.id)?.size ?? 0,
      };
    });

    const unconfiguredSelectedApps: PushUnconfiguredAppNotice[] = breakdown
      .filter((entry) => !entry.firebaseConfigured)
      .map((entry) => ({
        appId: entry.appId,
        appName: entry.appName,
        firebaseKey: entry.firebaseKey,
        missingEnvVars: entry.missingEnvVars,
        tokensCount: entry.tokensCount,
      }));

    return {
      ok: true,
      data: {
        preview: {
          totalDevices: deduplicatedMap.size,
          uniqueUsers: allUniqueUsers.size,
          excludedByTaxiyaPromoCount,
          breakdown,
          unconfiguredSelectedApps,
        },
        targets,
        appsById,
        firebaseStatusByAppId,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Error inesperado al calcular la audiencia.",
    };
  }
}

function truncateChartLabel(title: string, createdAt: string): string {
  const shortDate = formatCompactDateTimeAR(createdAt);
  const cleanTitle = title.trim();
  if (cleanTitle.length <= 18) {
    return `${shortDate}\n${cleanTitle}`;
  }
  return `${shortDate}\n${cleanTitle.slice(0, 17)}…`;
}

async function fetchAllDeviceTokenAppCounts(
  adminCore: ReturnType<typeof createSupabaseAdminClient>
): Promise<{ counts: Map<string, number>; error: string | null }> {
  const counts = new Map<string, number>();
  let from = 0;

  while (true) {
    const { data, error } = await adminCore
      .from("device_tokens")
      .select("id, app_id")
      .range(from, from + PAGE_CHUNK_SIZE - 1);

    if (error) {
      return { counts: new Map(), error: error.message };
    }

    const batch = (data ?? []) as Array<Record<string, unknown>>;
    for (const row of batch) {
      const appId = String(row.app_id ?? "");
      if (!appId) continue;
      counts.set(appId, (counts.get(appId) ?? 0) + 1);
    }

    if (batch.length < PAGE_CHUNK_SIZE) {
      break;
    }
    from += PAGE_CHUNK_SIZE;
  }

  return { counts, error: null };
}

/**
 * Obtiene todos los datos iniciales de `/notificaciones` respetando el filtro
 * global `?app=` cuando está activo. Nunca selecciona ni devuelve `fcm_token`.
 */
export async function getPushPageData(
  session: SuperadminSession,
  params: { appId?: string }
): Promise<QueryResult<PushPageData>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR };
  }

  try {
    const adminCore = createSupabaseAdminClient(session, "core");

    const [appsRes, localitiesRes, tokenCountsRes, logsRes] = await Promise.all([
      adminCore
        .from("apps")
        .select("id, name, status, config")
        .order("name", { ascending: true }),
      adminCore
        .from("localities")
        .select("id, name, province, is_active")
        .order("name", { ascending: true }),
      fetchAllDeviceTokenAppCounts(adminCore),
      adminCore
        .from("push_logs")
        .select(
          "id, sent_by, app_id, locality_id, title, body, data, targeted_tokens, sent_count, failed_count, pruned_tokens, status, error_summary, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(300),
    ]);

    if (appsRes.error) {
      return {
        ok: false,
        error: `No se pudieron cargar las aplicaciones: ${appsRes.error.message}`,
      };
    }
    if (localitiesRes.error) {
      return {
        ok: false,
        error: `No se pudieron cargar las localidades: ${localitiesRes.error.message}`,
      };
    }
    if (tokenCountsRes.error) {
      return {
        ok: false,
        error: `No se pudieron contabilizar los dispositivos registrados: ${tokenCountsRes.error}`,
      };
    }
    if (logsRes.error) {
      return {
        ok: false,
        error: `No se pudo leer el historial de notificaciones: ${logsRes.error.message}`,
      };
    }

    const rawApps: CoreAppRow[] = (appsRes.data ?? []).map((row) => ({
      id: String(row.id ?? ""),
      name: String(row.name ?? ""),
      status: toAppStatus(row.status),
      config: normalizeJsonObject(row.config),
    }));

    const appsById = new Map<string, CoreAppRow>(
      rawApps.map((app) => [app.id, app])
    );

    const requestedAppId = params.appId?.trim();
    const selectedAppId =
      requestedAppId && requestedAppId !== "all" && appsById.has(requestedAppId)
        ? requestedAppId
        : "all";

    const firebaseStatuses = getFirebaseConfigStatus(rawApps);
    const firebaseStatusByAppId = new Map<string, FirebaseAppConfigStatus>(
      firebaseStatuses.map((status) => [status.appId, status])
    );

    const tokenCountByApp = tokenCountsRes.counts;

    const apps: PushAppOption[] = rawApps.map((app) => {
      const fb = firebaseStatusByAppId.get(app.id);
      return {
        id: app.id,
        name: app.name,
        status: app.status,
        firebaseKey: fb?.firebaseKey ?? app.id.toUpperCase(),
        firebaseConfigured: fb?.configured ?? false,
        missingEnvVars: fb?.missingVars ?? [],
        registeredTokensCount: tokenCountByApp.get(app.id) ?? 0,
      };
    });

    const localities: PushLocalityOption[] = (localitiesRes.data ?? []).map(
      (row) => ({
        id: String(row.id ?? ""),
        name: String(row.name ?? ""),
        province: String(row.province ?? ""),
        is_active: Boolean(row.is_active),
      })
    );
    const localitiesById = new Map<string, PushLocalityOption>(
      localities.map((loc) => [loc.id, loc])
    );

    const rawLogs = (logsRes.data ?? []) as Array<Record<string, unknown>>;
    const senderIds = Array.from(
      new Set(
        rawLogs
          .map((row) =>
            typeof row.sent_by === "string" ? row.sent_by.trim() : ""
          )
          .filter(Boolean)
      )
    );

    const senderNamesById = new Map<string, string>();
    if (senderIds.length > 0) {
      const { data: senderProfiles } = await adminCore
        .from("profiles")
        .select("id, full_name, email")
        .in("id", senderIds);

      for (const profile of senderProfiles ?? []) {
        const displayName =
          (typeof profile.full_name === "string" && profile.full_name.trim()) ||
          (typeof profile.email === "string" && profile.email.trim()) ||
          null;
        if (displayName) {
          senderNamesById.set(String(profile.id), displayName);
        }
      }
    }

    const allLogs: PushLogItem[] = rawLogs.map((row) => {
      const appId =
        typeof row.app_id === "string" && row.app_id.trim()
          ? row.app_id.trim()
          : null;
      const localityId =
        typeof row.locality_id === "string" && row.locality_id.trim()
          ? row.locality_id.trim()
          : null;
      const sentBy =
        typeof row.sent_by === "string" && row.sent_by.trim()
          ? row.sent_by.trim()
          : null;

      const appMeta = appId ? appsById.get(appId) : null;
      const localityMeta = localityId ? localitiesById.get(localityId) : null;

      return {
        id: String(row.id ?? ""),
        sent_by: sentBy,
        sent_by_name: sentBy ? (senderNamesById.get(sentBy) ?? null) : null,
        app_id: appId,
        app_name: appMeta?.name ?? appId,
        app_status: appMeta?.status ?? null,
        locality_id: localityId,
        locality_name: localityMeta?.name ?? localityId,
        title: String(row.title ?? ""),
        body: String(row.body ?? ""),
        data: normalizeJsonObject(row.data),
        targeted_tokens: toNumber(row.targeted_tokens),
        sent_count: toNumber(row.sent_count),
        failed_count: toNumber(row.failed_count),
        pruned_tokens: toNumber(row.pruned_tokens),
        status: toPushLogStatus(row.status),
        error_summary:
          typeof row.error_summary === "string" && row.error_summary.trim()
            ? row.error_summary.trim()
            : null,
        created_at: String(row.created_at ?? ""),
      };
    });

    const scopedLogs =
      selectedAppId === "all"
        ? allLogs
        : allLogs.filter(
            (log) => log.app_id === selectedAppId || log.app_id === null
          );

    const registeredDevices =
      selectedAppId === "all"
        ? Array.from(tokenCountByApp.values()).reduce((sum, n) => sum + n, 0)
        : (tokenCountByApp.get(selectedAppId) ?? 0);

    const uniqueFirebaseProjects = new Map<string, boolean>();
    const appsForProjectCount =
      selectedAppId === "all"
        ? apps
        : apps.filter((app) => app.id === selectedAppId);

    for (const app of appsForProjectCount) {
      const prev = uniqueFirebaseProjects.get(app.firebaseKey) ?? false;
      uniqueFirebaseProjects.set(
        app.firebaseKey,
        prev || app.firebaseConfigured
      );
    }

    const totalFirebaseProjects = uniqueFirebaseProjects.size;
    const connectedFirebaseProjects = Array.from(
      uniqueFirebaseProjects.values()
    ).filter(Boolean).length;

    const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const realLogs = scopedLogs.filter((log) => log.status !== "dry_run");
    const sentCampaignsCount = realLogs.length;

    let delivered30d = 0;
    let targeted30d = 0;
    let prunedTokens30d = 0;

    for (const log of realLogs) {
      const createdMs = new Date(log.created_at).getTime();
      if (!Number.isNaN(createdMs) && createdMs >= thirtyDaysAgoMs) {
        delivered30d += log.sent_count;
        targeted30d += log.targeted_tokens;
        prunedTokens30d += log.pruned_tokens;
      }
    }

    const deliveryRate30dPct =
      targeted30d > 0 ? (delivered30d / targeted30d) * 100 : null;

    const chartPoints: PushDeliveryChartPoint[] = realLogs
      .slice(0, 12)
      .reverse()
      .map((log) => ({
        id: log.id,
        label: truncateChartLabel(log.title, log.created_at),
        title: log.title,
        app_label: log.app_name ?? "Todas las aplicaciones",
        created_at: log.created_at,
        sent_count: log.sent_count,
        failed_count: log.failed_count,
        targeted_tokens: log.targeted_tokens,
        pruned_tokens: log.pruned_tokens,
        status: log.status,
      }));

    const initialAudienceRes = await resolvePushAudienceInternal(
      session,
      {
        appId: selectedAppId,
        localityId: "all",
        tier: "all",
        respectTaxiyaPromoPreference: true,
      },
      { includeTokens: false }
    );

    if (!initialAudienceRes.ok) {
      return { ok: false, error: initialAudienceRes.error };
    }

    return {
      ok: true,
      data: {
        selectedAppId,
        apps,
        localities,
        metrics: {
          registeredDevices,
          connectedFirebaseProjects,
          totalFirebaseProjects,
          sentCampaignsCount,
          delivered30d,
          targeted30d,
          deliveryRate30dPct,
          prunedTokens30d,
        },
        initialAudience: initialAudienceRes.data.preview,
        logs: scopedLogs,
        chartPoints,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Error inesperado al cargar el módulo de notificaciones.",
    };
  }
}
