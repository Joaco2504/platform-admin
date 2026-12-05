import "server-only";
import type { SuperadminSession } from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import { toDateInputValueAR } from "@/modules/core/formatters";
import type {
  ActivitySeriesPoint,
  AppBreakdown,
  AppMembershipBreakdown,
  AppSelectorOption,
  AppStatus,
  CoreApp,
  CoreAppDetailData,
  CoreAppWithStats,
  CoreLocality,
  CoreLocalityWithStats,
  CoreSyncError,
  DashboardDaysRange,
  DashboardMetrics,
  LocalitiesAnalyticsData,
  QueryResult,
  SyncErrorsBundle,
  SyncErrorSchemaFilter,
  SyncErrorStateFilter,
} from "@/modules/core/types";

const MISSING_ADMIN_ENV_ERROR =
  "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local. Completá las variables del entorno y reiniciá el servidor.";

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

function normalizeConfig(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function normalizeApp(row: Record<string, unknown>): CoreApp {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    package_name:
      typeof row.package_name === "string" ? row.package_name : null,
    schema_name: typeof row.schema_name === "string" ? row.schema_name : null,
    status: toAppStatus(row.status),
    min_version:
      typeof row.min_version === "string" && row.min_version.trim()
        ? row.min_version
        : "1.0.0",
    maintenance_message:
      typeof row.maintenance_message === "string"
        ? row.maintenance_message
        : null,
    config: normalizeConfig(row.config),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

function normalizeLocality(row: Record<string, unknown>): CoreLocality {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    province: String(row.province ?? ""),
    country: String(row.country ?? "AR"),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at ?? ""),
  };
}

function normalizeSyncError(row: Record<string, unknown>): CoreSyncError {
  return {
    id: String(row.id ?? ""),
    created_at: String(row.created_at ?? ""),
    source_schema: String(row.source_schema ?? ""),
    source_table: String(row.source_table ?? ""),
    record_id:
      row.record_id !== null && row.record_id !== undefined
        ? String(row.record_id)
        : null,
    error_message: String(row.error_message ?? ""),
    payload: row.payload ?? null,
    resolved_at:
      typeof row.resolved_at === "string" && row.resolved_at.trim()
        ? row.resolved_at
        : null,
  };
}

export async function getAppSelectorOptions(
  session: SuperadminSession
): Promise<QueryResult<AppSelectorOption[]>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");
    const { data, error } = await admin
      .from("apps")
      .select("id, name, status")
      .order("name", { ascending: true });

    if (error) {
      return { ok: false, error: error.message, code: error.code };
    }

    const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
    return {
      ok: true,
      data: rows.map((row) => ({
        id: String(row.id ?? ""),
        name: String(row.name ?? ""),
        status: toAppStatus(row.status),
      })),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo cargar la lista de aplicaciones.",
    };
  }
}

export interface ShellLayoutData {
  apps: AppSelectorOption[];
  appsLoadError: string | null;
  recentSyncErrorsCount: number | null;
}

export async function getShellLayoutData(
  session: SuperadminSession
): Promise<ShellLayoutData> {
  if (!hasSupabaseAdminEnv()) {
    return {
      apps: [],
      appsLoadError: MISSING_ADMIN_ENV_ERROR,
      recentSyncErrorsCount: null,
    };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");
    const since24hIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [appsRes, syncErrorsRes] = await Promise.all([
      admin
        .from("apps")
        .select("id, name, status")
        .order("name", { ascending: true }),
      admin
        .from("sync_errors")
        .select("id", { count: "exact", head: true })
        .is("resolved_at", null)
        .gte("created_at", since24hIso),
    ]);

    const apps: AppSelectorOption[] =
      !appsRes.error && Array.isArray(appsRes.data)
        ? (appsRes.data as Record<string, unknown>[]).map((row) => ({
            id: String(row.id ?? ""),
            name: String(row.name ?? ""),
            status: toAppStatus(row.status),
          }))
        : [];

    return {
      apps,
      appsLoadError: appsRes.error ? appsRes.error.message : null,
      recentSyncErrorsCount:
        !syncErrorsRes.error && typeof syncErrorsRes.count === "number"
          ? syncErrorsRes.count
          : null,
    };
  } catch (err) {
    return {
      apps: [],
      appsLoadError:
        err instanceof Error
          ? err.message
          : "No se pudo cargar la lista de aplicaciones.",
      recentSyncErrorsCount: null,
    };
  }
}

export interface DashboardBundle {
  metrics: DashboardMetrics;
  series: ActivitySeriesPoint[];
  breakdown: AppBreakdown;
}

export async function getDashboardBundle(
  session: SuperadminSession,
  params: { appId: string | null; days: DashboardDaysRange }
): Promise<QueryResult<DashboardBundle>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");

    const requestedDays = Math.max(7, params.days);

    const [metricsRes, seriesRes, breakdownRes, localitiesRes] =
      await Promise.all([
        admin.rpc("get_dashboard_metrics", { p_app_id: params.appId }),
        admin.rpc("get_activity_series", {
          p_days: requestedDays,
          p_app_id: params.appId,
        }),
        admin.rpc("get_app_breakdown", {
          p_days: requestedDays,
          p_app_id: params.appId,
        }),
        admin.from("localities").select("id, name"),
      ]);

    if (metricsRes.error) {
      return {
        ok: false,
        error: `Error en get_dashboard_metrics: ${metricsRes.error.message}`,
        code: metricsRes.error.code,
      };
    }

    if (seriesRes.error) {
      return {
        ok: false,
        error: `Error en get_activity_series: ${seriesRes.error.message}`,
        code: seriesRes.error.code,
      };
    }

    if (breakdownRes.error) {
      return {
        ok: false,
        error: `Error en get_app_breakdown: ${breakdownRes.error.message}`,
        code: breakdownRes.error.code,
      };
    }

    const rawMetrics = (metricsRes.data ?? {}) as Record<string, unknown>;
    const rawAds = (rawMetrics.ads_30d ?? {}) as Record<string, unknown>;

    const metrics: DashboardMetrics = {
      date_ar: String(rawMetrics.date_ar ?? ""),
      app_filter: String(rawMetrics.app_filter ?? "all"),
      active_last_1h: toNumber(rawMetrics.active_last_1h),
      dau: toNumber(rawMetrics.dau),
      wau: toNumber(rawMetrics.wau),
      mau: toNumber(rawMetrics.mau),
      stickiness_pct: toNumber(rawMetrics.stickiness_pct),
      retention_7d_pct: toNumber(rawMetrics.retention_7d_pct),
      cross_app_users: toNumber(rawMetrics.cross_app_users),
      ads_30d: {
        impressions: toNumber(rawAds.impressions),
        clicks: toNumber(rawAds.clicks),
        ctr_pct: toNumber(rawAds.ctr_pct),
        active_revenue_usd: toNumber(rawAds.active_revenue_usd),
        expiring_in_5_days: toNumber(rawAds.expiring_in_5_days),
      },
    };

    const rawSeries = Array.isArray(seriesRes.data)
      ? (seriesRes.data as Record<string, unknown>[])
      : [];
    const series: ActivitySeriesPoint[] = rawSeries
      .map((point) => ({
        activity_date: String(point.activity_date ?? ""),
        active_users: toNumber(point.active_users),
        total_sessions: toNumber(point.total_sessions),
      }))
      .sort((a, b) => a.activity_date.localeCompare(b.activity_date));

    const localityNameMap = new Map<string, string>();
    if (!localitiesRes.error && Array.isArray(localitiesRes.data)) {
      for (const row of localitiesRes.data as Record<string, unknown>[]) {
        const id = String(row.id ?? "");
        const name = String(row.name ?? "");
        if (id && name) {
          localityNameMap.set(id, name);
        }
      }
    }

    const rawBreakdown = (breakdownRes.data ?? {}) as Record<string, unknown>;
    const rawByVersion = Array.isArray(rawBreakdown.by_version)
      ? (rawBreakdown.by_version as Record<string, unknown>[])
      : [];
    const rawByLocality = Array.isArray(rawBreakdown.by_locality)
      ? (rawBreakdown.by_locality as Record<string, unknown>[])
      : [];
    const rawByTier = Array.isArray(rawBreakdown.by_tier)
      ? (rawBreakdown.by_tier as Record<string, unknown>[])
      : [];

    const breakdown: AppBreakdown = {
      by_version: rawByVersion.map((item) => ({
        app_version: String(item.app_version ?? "sin_version"),
        users: toNumber(item.users),
      })),
      by_locality: rawByLocality.map((item) => {
        const localityId = String(item.locality_id ?? "sin_localidad");
        const localityName =
          localityId === "sin_localidad"
            ? "Sin localidad"
            : (localityNameMap.get(localityId) ?? localityId);
        return {
          locality_id: localityId,
          locality_name: localityName,
          users: toNumber(item.users),
        };
      }),
      by_tier: rawByTier.map((item) => ({
        subscription_tier: String(item.subscription_tier ?? "free"),
        users: toNumber(item.users),
      })),
    };

    return { ok: true, data: { metrics, series, breakdown } };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las métricas del tablero.",
    };
  }
}

export async function getCoreApps(
  session: SuperadminSession
): Promise<QueryResult<CoreApp[]>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");
    const { data, error } = await admin
      .from("apps")
      .select(
        "id, name, package_name, schema_name, status, min_version, maintenance_message, config, created_at, updated_at"
      )
      .order("name", { ascending: true });

    if (error) {
      return { ok: false, error: error.message, code: error.code };
    }

    const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
    return { ok: true, data: rows.map(normalizeApp) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo consultar core.apps.",
    };
  }
}

function createEmptyMembershipBreakdown(): AppMembershipBreakdown {
  return {
    total: 0,
    byPlan: { free: 0, no_ads: 0, premium: 0 },
    byStatus: { active: 0, suspended: 0, pending_verification: 0 },
  };
}

function accumulateMembership(
  bucket: AppMembershipBreakdown,
  tier: unknown,
  status: unknown
): void {
  bucket.total += 1;
  if (tier === "premium") {
    bucket.byPlan.premium += 1;
  } else if (tier === "no_ads") {
    bucket.byPlan.no_ads += 1;
  } else {
    bucket.byPlan.free += 1;
  }

  if (status === "suspended") {
    bucket.byStatus.suspended += 1;
  } else if (status === "pending_verification") {
    bucket.byStatus.pending_verification += 1;
  } else {
    bucket.byStatus.active += 1;
  }
}

export async function getCoreAppsWithStats(
  session: SuperadminSession
): Promise<QueryResult<CoreAppWithStats[]>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");
    const minDate30d = toDateInputValueAR(
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    );

    const [appsRes, membershipsRes, activityRes] = await Promise.all([
      admin
        .from("apps")
        .select(
          "id, name, package_name, schema_name, status, min_version, maintenance_message, config, created_at, updated_at"
        )
        .order("name", { ascending: true }),
      admin
        .from("app_memberships")
        .select("app_id, subscription_tier, status"),
      admin
        .from("user_activity_daily")
        .select("app_id, user_id")
        .gte("activity_date", minDate30d),
    ]);

    if (appsRes.error) {
      return {
        ok: false,
        error: appsRes.error.message,
        code: appsRes.error.code,
      };
    }

    const membershipMap = new Map<string, AppMembershipBreakdown>();
    if (!membershipsRes.error && Array.isArray(membershipsRes.data)) {
      for (const row of membershipsRes.data as Record<string, unknown>[]) {
        const appId = String(row.app_id ?? "");
        if (!appId) continue;
        let bucket = membershipMap.get(appId);
        if (!bucket) {
          bucket = createEmptyMembershipBreakdown();
          membershipMap.set(appId, bucket);
        }
        accumulateMembership(bucket, row.subscription_tier, row.status);
      }
    }

    const activeUsersMap = new Map<string, Set<string>>();
    if (!activityRes.error && Array.isArray(activityRes.data)) {
      for (const row of activityRes.data as Record<string, unknown>[]) {
        const appId = String(row.app_id ?? "");
        const userId = String(row.user_id ?? "");
        if (!appId || !userId) continue;
        let set = activeUsersMap.get(appId);
        if (!set) {
          set = new Set<string>();
          activeUsersMap.set(appId, set);
        }
        set.add(userId);
      }
    }

    const rows = Array.isArray(appsRes.data)
      ? (appsRes.data as Record<string, unknown>[])
      : [];

    const enriched: CoreAppWithStats[] = rows.map((row) => {
      const base = normalizeApp(row);
      const breakdown =
        membershipMap.get(base.id) ?? createEmptyMembershipBreakdown();
      const active30d = activeUsersMap.get(base.id)?.size ?? 0;

      return {
        ...base,
        registered_users: breakdown.total,
        active_users_30d: active30d,
        memberships: breakdown,
      };
    });

    return { ok: true, data: enriched };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo consultar core.apps.",
    };
  }
}

export async function getCoreAppDetail(
  session: SuperadminSession,
  appId: string
): Promise<QueryResult<CoreAppDetailData | null>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  const trimmedId = appId.trim();
  if (!trimmedId) {
    return { ok: true, data: null };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");

    const { data: appRow, error: appError } = await admin
      .from("apps")
      .select(
        "id, name, package_name, schema_name, status, min_version, maintenance_message, config, created_at, updated_at"
      )
      .eq("id", trimmedId)
      .maybeSingle();

    if (appError) {
      return { ok: false, error: appError.message, code: appError.code };
    }

    if (!appRow) {
      return { ok: true, data: null };
    }

    const [metricsRes, seriesRes, membershipsRes] = await Promise.all([
      admin.rpc("get_dashboard_metrics", { p_app_id: trimmedId }),
      admin.rpc("get_activity_series", { p_days: 30, p_app_id: trimmedId }),
      admin
        .from("app_memberships")
        .select("subscription_tier, status")
        .eq("app_id", trimmedId),
    ]);

    if (metricsRes.error) {
      return {
        ok: false,
        error: `Error en get_dashboard_metrics: ${metricsRes.error.message}`,
        code: metricsRes.error.code,
      };
    }

    if (seriesRes.error) {
      return {
        ok: false,
        error: `Error en get_activity_series: ${seriesRes.error.message}`,
        code: seriesRes.error.code,
      };
    }

    const breakdown = createEmptyMembershipBreakdown();
    if (!membershipsRes.error && Array.isArray(membershipsRes.data)) {
      for (const row of membershipsRes.data as Record<string, unknown>[]) {
        accumulateMembership(breakdown, row.subscription_tier, row.status);
      }
    }

    const rawMetrics = (metricsRes.data ?? {}) as Record<string, unknown>;
    const rawAds = (rawMetrics.ads_30d ?? {}) as Record<string, unknown>;

    const metrics: DashboardMetrics = {
      date_ar: String(rawMetrics.date_ar ?? ""),
      app_filter: String(rawMetrics.app_filter ?? trimmedId),
      active_last_1h: toNumber(rawMetrics.active_last_1h),
      dau: toNumber(rawMetrics.dau),
      wau: toNumber(rawMetrics.wau),
      mau: toNumber(rawMetrics.mau),
      stickiness_pct: toNumber(rawMetrics.stickiness_pct),
      retention_7d_pct: toNumber(rawMetrics.retention_7d_pct),
      cross_app_users: toNumber(rawMetrics.cross_app_users),
      ads_30d: {
        impressions: toNumber(rawAds.impressions),
        clicks: toNumber(rawAds.clicks),
        ctr_pct: toNumber(rawAds.ctr_pct),
        active_revenue_usd: toNumber(rawAds.active_revenue_usd),
        expiring_in_5_days: toNumber(rawAds.expiring_in_5_days),
      },
    };

    const rawSeries = Array.isArray(seriesRes.data)
      ? (seriesRes.data as Record<string, unknown>[])
      : [];
    const activitySeries30d: ActivitySeriesPoint[] = rawSeries
      .map((point) => ({
        activity_date: String(point.activity_date ?? ""),
        active_users: toNumber(point.active_users),
        total_sessions: toNumber(point.total_sessions),
      }))
      .sort((a, b) => a.activity_date.localeCompare(b.activity_date));

    const baseApp = normalizeApp(appRow as Record<string, unknown>);
    const enrichedApp: CoreAppWithStats = {
      ...baseApp,
      registered_users: breakdown.total,
      active_users_30d: metrics.mau,
      memberships: breakdown,
    };

    return {
      ok: true,
      data: {
        app: enrichedApp,
        metrics,
        activitySeries30d,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo cargar el detalle de la aplicación.",
    };
  }
}

export async function getCoreLocalities(
  session: SuperadminSession
): Promise<QueryResult<CoreLocality[]>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");
    const { data, error } = await admin
      .from("localities")
      .select("id, name, province, country, is_active, created_at")
      .order("name", { ascending: true });

    if (error) {
      return { ok: false, error: error.message, code: error.code };
    }

    const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
    return { ok: true, data: rows.map(normalizeLocality) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo consultar core.localities.",
    };
  }
}

export async function getLocalitiesAnalytics(
  session: SuperadminSession,
  appId: string | null = null
): Promise<QueryResult<LocalitiesAnalyticsData>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");
    const minDate30d = toDateInputValueAR(
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    );

    const activityQuery = admin
      .from("user_activity_daily")
      .select("user_id, locality_id")
      .gte("activity_date", minDate30d);

    const [localitiesRes, profilesRes, membershipsRes, activityRes] =
      await Promise.all([
        admin
          .from("localities")
          .select("id, name, province, country, is_active, created_at")
          .order("name", { ascending: true }),
        admin.from("profiles").select("id, default_locality_id"),
        appId
          ? admin
              .from("app_memberships")
              .select("user_id")
              .eq("app_id", appId)
          : Promise.resolve({ data: null, error: null }),
        appId ? activityQuery.eq("app_id", appId) : activityQuery,
      ]);

    if (localitiesRes.error) {
      return {
        ok: false,
        error: localitiesRes.error.message,
        code: localitiesRes.error.code,
      };
    }

    if (profilesRes.error) {
      return {
        ok: false,
        error: profilesRes.error.message,
        code: profilesRes.error.code,
      };
    }

    if (membershipsRes.error) {
      return {
        ok: false,
        error: membershipsRes.error.message,
        code: membershipsRes.error.code,
      };
    }

    const scopedUserIds = appId
      ? new Set(
          (Array.isArray(membershipsRes.data)
            ? (membershipsRes.data as Record<string, unknown>[])
            : []
          )
            .map((row) => String(row.user_id ?? ""))
            .filter(Boolean)
        )
      : null;

    const rawProfiles = Array.isArray(profilesRes.data)
      ? (profilesRes.data as Record<string, unknown>[])
      : [];

    const scopedProfiles = scopedUserIds
      ? rawProfiles.filter((row) => scopedUserIds.has(String(row.id ?? "")))
      : rawProfiles;

    const profileLocalityMap = new Map<string, string | null>();
    const usersByLocality = new Map<string, number>();
    let unidentifiedUsers = 0;

    for (const row of scopedProfiles) {
      const userId = String(row.id ?? "");
      const locId =
        typeof row.default_locality_id === "string" &&
        row.default_locality_id.trim()
          ? row.default_locality_id.trim()
          : null;

      if (userId) {
        profileLocalityMap.set(userId, locId);
      }

      if (!locId) {
        unidentifiedUsers += 1;
      } else {
        usersByLocality.set(locId, (usersByLocality.get(locId) ?? 0) + 1);
      }
    }

    const activeUsersByLocality = new Map<string, Set<string>>();
    if (!activityRes.error && Array.isArray(activityRes.data)) {
      for (const row of activityRes.data as Record<string, unknown>[]) {
        const userId = String(row.user_id ?? "");
        if (!userId) continue;
        if (scopedUserIds && !scopedUserIds.has(userId)) continue;

        const rawLoc =
          typeof row.locality_id === "string" && row.locality_id.trim()
            ? row.locality_id.trim()
            : (profileLocalityMap.get(userId) ?? null);

        if (!rawLoc) continue;

        let set = activeUsersByLocality.get(rawLoc);
        if (!set) {
          set = new Set<string>();
          activeUsersByLocality.set(rawLoc, set);
        }
        set.add(userId);
      }
    }

    const totalProfiles = scopedProfiles.length;
    const identifiedUsers = Math.max(0, totalProfiles - unidentifiedUsers);
    const identifiedPct =
      totalProfiles > 0 ? (identifiedUsers / totalProfiles) * 100 : 0;
    const unidentifiedPct =
      totalProfiles > 0 ? (unidentifiedUsers / totalProfiles) * 100 : 0;

    const rawLocalities = Array.isArray(localitiesRes.data)
      ? (localitiesRes.data as Record<string, unknown>[])
      : [];

    const localities: CoreLocalityWithStats[] = rawLocalities.map((row) => {
      const base = normalizeLocality(row);
      const registeredUsers = usersByLocality.get(base.id) ?? 0;
      const registeredPct =
        totalProfiles > 0 ? (registeredUsers / totalProfiles) * 100 : 0;
      const activeUsers30d = activeUsersByLocality.get(base.id)?.size ?? 0;

      return {
        ...base,
        registered_users: registeredUsers,
        registered_pct: registeredPct,
        active_users_30d: activeUsers30d,
      };
    });

    const activeLocalities = localities.filter((loc) => loc.is_active).length;
    const inactiveLocalities = localities.length - activeLocalities;

    const rankedWithUsers = [...localities]
      .filter((loc) => loc.registered_users > 0)
      .sort((a, b) => {
        if (b.registered_users !== a.registered_users) {
          return b.registered_users - a.registered_users;
        }
        return a.name.localeCompare(b.name, "es-AR");
      });

    const top = rankedWithUsers[0] ?? null;
    const leaderLocality = top
      ? {
          id: top.id,
          name: top.name,
          users: top.registered_users,
          pct: top.registered_pct,
        }
      : null;

    return {
      ok: true,
      data: {
        localities,
        totalLocalities: localities.length,
        activeLocalities,
        inactiveLocalities,
        totalProfiles,
        identifiedUsers,
        identifiedPct,
        unidentifiedUsers,
        unidentifiedPct,
        leaderLocality,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo consultar la analítica de core.localities.",
    };
  }
}

export async function getSyncErrorsBundle(
  session: SuperadminSession,
  filters: {
    schemaFilter: SyncErrorSchemaFilter;
    stateFilter: SyncErrorStateFilter;
  }
): Promise<QueryResult<SyncErrorsBundle>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");

    let filteredQuery = admin
      .from("sync_errors")
      .select(
        "id, created_at, source_schema, source_table, record_id, error_message, payload, resolved_at"
      )
      .order("created_at", { ascending: false })
      .limit(100);

    if (filters.schemaFilter !== "all") {
      filteredQuery = filteredQuery.eq("source_schema", filters.schemaFilter);
    }
    if (filters.stateFilter === "pending") {
      filteredQuery = filteredQuery.is("resolved_at", null);
    } else if (filters.stateFilter === "resolved") {
      filteredQuery = filteredQuery.not("resolved_at", "is", null);
    }

    const [statsRes, rowsRes] = await Promise.all([
      admin
        .from("sync_errors")
        .select("created_at, source_schema, resolved_at")
        .order("created_at", { ascending: false }),
      filteredQuery,
    ]);

    if (statsRes.error) {
      return {
        ok: false,
        error: statsRes.error.message,
        code: statsRes.error.code,
      };
    }

    if (rowsRes.error) {
      return {
        ok: false,
        error: rowsRes.error.message,
        code: rowsRes.error.code,
      };
    }

    const allRows = Array.isArray(statsRes.data)
      ? (statsRes.data as Record<string, unknown>[])
      : [];

    let pendingCount = 0;
    let resolvedCount = 0;
    const schemasSet = new Set<string>();

    for (const row of allRows) {
      const schema = String(row.source_schema ?? "").trim();
      if (schema) {
        schemasSet.add(schema);
      }
      if (typeof row.resolved_at === "string" && row.resolved_at.trim()) {
        resolvedCount += 1;
      } else {
        pendingCount += 1;
      }
    }

    const lastCreatedAt =
      allRows.length > 0 && typeof allRows[0].created_at === "string"
        ? allRows[0].created_at
        : null;

    const affectedSchemas = Array.from(schemasSet).sort();

    const filteredRows = Array.isArray(rowsRes.data)
      ? (rowsRes.data as Record<string, unknown>[])
      : [];

    return {
      ok: true,
      data: {
        errors: filteredRows.map(normalizeSyncError),
        stats: {
          totalCount: allRows.length,
          pendingCount,
          resolvedCount,
          lastCreatedAt,
          affectedSchemasCount: affectedSchemas.length,
          affectedSchemas,
        },
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo consultar core.sync_errors.",
    };
  }
}

export async function getSyncErrors(
  session: SuperadminSession,
  schemaFilter: SyncErrorSchemaFilter
): Promise<QueryResult<CoreSyncError[]>> {
  const result = await getSyncErrorsBundle(session, {
    schemaFilter,
    stateFilter: "all",
  });
  if (!result.ok) {
    return result;
  }
  return { ok: true, data: result.data.errors };
}
