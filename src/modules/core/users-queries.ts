import "server-only";
import type { SuperadminSession } from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import { isValidUuid } from "@/modules/core/schemas";
import type {
  AppSelectorOption,
  AppStatus,
  CorePlanTier,
  CoreUserDetail,
  CoreUserListItem,
  GlobalUserStatus,
  MembershipStatus,
  QueryResult,
  UserActivityRecord,
  UserDeviceSummary,
  UserMembershipSummary,
  UsersListFilters,
  UsersListResult,
} from "@/modules/core/types";
import {
  CLIENT_FILTER_THRESHOLD,
  compareUsersByActivity,
  filterAndPaginateUsers,
} from "@/modules/core/users-filter";

export { CLIENT_FILTER_THRESHOLD };

const MISSING_ADMIN_ENV_ERROR =
  "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local. Completá las variables del entorno y reiniciá el servidor.";

const SUPABASE_PAGE_CHUNK_SIZE = 1000;

function toGlobalStatus(value: unknown): GlobalUserStatus {
  return value === "banned" ? "banned" : "active";
}

function toMembershipStatus(value: unknown): MembershipStatus {
  if (value === "suspended" || value === "pending_verification") {
    return value;
  }
  return "active";
}

function toPlanTier(value: unknown): CorePlanTier {
  if (value === "no_ads" || value === "premium") {
    return value;
  }
  return "free";
}

function toAppStatus(value: unknown): AppStatus {
  if (value === "maintenance" || value === "disabled") {
    return value;
  }
  return "active";
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function normalizeMembership(
  row: Record<string, unknown>,
  appNameMap: Map<string, string>
): UserMembershipSummary {
  const appId = String(row.app_id ?? "");
  return {
    id: String(row.id ?? ""),
    user_id: String(row.user_id ?? ""),
    app_id: appId,
    app_name: appNameMap.get(appId) ?? appId,
    role: typeof row.role === "string" ? row.role : null,
    status: toMembershipStatus(row.status),
    subscription_tier: toPlanTier(row.subscription_tier),
    subscription_expires_at:
      typeof row.subscription_expires_at === "string"
        ? row.subscription_expires_at
        : null,
    last_seen_at:
      typeof row.last_seen_at === "string" ? row.last_seen_at : null,
    last_app_version:
      typeof row.last_app_version === "string" ? row.last_app_version : null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

function computeLatestLastSeen(
  memberships: UserMembershipSummary[]
): string | null {
  let latestMs = -1;
  let latestIso: string | null = null;

  for (const membership of memberships) {
    if (!membership.last_seen_at) {
      continue;
    }
    const ms = Date.parse(membership.last_seen_at);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      latestIso = membership.last_seen_at;
    }
  }

  return latestIso;
}

function normalizeProfile(
  row: Record<string, unknown>,
  memberships: UserMembershipSummary[],
  localityNameMap: Map<string, string>
): CoreUserListItem {
  const localityId =
    typeof row.default_locality_id === "string"
      ? row.default_locality_id
      : null;

  return {
    id: String(row.id ?? ""),
    full_name: typeof row.full_name === "string" ? row.full_name : null,
    email: typeof row.email === "string" ? row.email : null,
    phone: typeof row.phone === "string" ? row.phone : null,
    default_locality_id: localityId,
    default_locality_name: localityId
      ? (localityNameMap.get(localityId) ?? localityId)
      : null,
    is_superadmin: Boolean(row.is_superadmin),
    global_status: toGlobalStatus(row.global_status),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    memberships,
    latest_last_seen_at: computeLatestLastSeen(memberships),
  };
}

async function fetchAllProfiles(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  globalFilter: UsersListFilters["global"]
): Promise<{
  data: Record<string, unknown>[];
  error: { message: string; code?: string } | null;
}> {
  const rows: Record<string, unknown>[] = [];
  let from = 0;

  while (true) {
    let query = admin
      .from("profiles")
      .select(
        "id, full_name, email, phone, default_locality_id, is_superadmin, global_status, created_at, updated_at"
      )
      .order("created_at", { ascending: false })
      .range(from, from + SUPABASE_PAGE_CHUNK_SIZE - 1);

    if (globalFilter !== "all") {
      query = query.eq("global_status", globalFilter);
    }

    const { data, error } = await query;
    if (error) {
      return { data: [], error };
    }

    const batch = Array.isArray(data)
      ? (data as Record<string, unknown>[])
      : [];
    rows.push(...batch);

    if (batch.length < SUPABASE_PAGE_CHUNK_SIZE) {
      break;
    }
    from += SUPABASE_PAGE_CHUNK_SIZE;
  }

  return { data: rows, error: null };
}

async function fetchAllMemberships(
  admin: ReturnType<typeof createSupabaseAdminClient>
): Promise<{
  data: Record<string, unknown>[];
  error: { message: string; code?: string } | null;
}> {
  const rows: Record<string, unknown>[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await admin
      .from("app_memberships")
      .select(
        "id, user_id, app_id, role, status, subscription_tier, subscription_expires_at, last_seen_at, last_app_version, created_at, updated_at"
      )
      .order("app_id", { ascending: true })
      .range(from, from + SUPABASE_PAGE_CHUNK_SIZE - 1);

    if (error) {
      return { data: [], error };
    }

    const batch = Array.isArray(data)
      ? (data as Record<string, unknown>[])
      : [];
    rows.push(...batch);

    if (batch.length < SUPABASE_PAGE_CHUNK_SIZE) {
      break;
    }
    from += SUPABASE_PAGE_CHUNK_SIZE;
  }

  return { data: rows, error: null };
}

export interface GetUsersListOptions {
  preloadedApps?: AppSelectorOption[];
}

export async function getUsersList(
  session: SuperadminSession,
  filters: UsersListFilters,
  options: GetUsersListOptions = {}
): Promise<QueryResult<UsersListResult>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");

    // 1. Consultar primero el conteo total de core.profiles en paralelo con catálogos livianos.
    const [countRes, localitiesRes, appsRes] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("localities").select("id, name"),
      options.preloadedApps
        ? Promise.resolve({
            data: options.preloadedApps.map((app) => ({
              id: app.id,
              name: app.name,
            })),
            error: null,
          })
        : admin.from("apps").select("id, name"),
    ]);

    if (countRes.error) {
      return {
        ok: false,
        error: `No se pudo consultar el conteo de core.profiles: ${countRes.error.message}`,
        code: countRes.error.code,
      };
    }

    const totalProfilesCount = countRes.count ?? 0;
    const useClientHybridMode = totalProfilesCount <= CLIENT_FILTER_THRESHOLD;

    // 2. Cargar perfiles y membresías en paralelo.
    // En modo híbrido (<= 1000 perfiles) se carga el catálogo liviano completo una sola vez (sin fcm_token).
    const [profilesRes, membershipsRes] = await Promise.all([
      fetchAllProfiles(admin, useClientHybridMode ? "all" : filters.global),
      fetchAllMemberships(admin),
    ]);

    if (profilesRes.error) {
      return {
        ok: false,
        error: `No se pudo consultar core.profiles: ${profilesRes.error.message}`,
        code: profilesRes.error.code,
      };
    }

    if (membershipsRes.error) {
      return {
        ok: false,
        error: `No se pudo consultar core.app_memberships: ${membershipsRes.error.message}`,
        code: membershipsRes.error.code,
      };
    }

    const appNameMap = new Map<string, string>();
    if (!appsRes.error && Array.isArray(appsRes.data)) {
      for (const row of appsRes.data as Record<string, unknown>[]) {
        const id = String(row.id ?? "");
        const name = String(row.name ?? "");
        if (id && name) {
          appNameMap.set(id, name);
        }
      }
    }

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

    const membershipsByUser = new Map<string, UserMembershipSummary[]>();
    for (const row of membershipsRes.data) {
      const normalized = normalizeMembership(row, appNameMap);
      const list = membershipsByUser.get(normalized.user_id) ?? [];
      list.push(normalized);
      membershipsByUser.set(normalized.user_id, list);
    }

    const allUsers: CoreUserListItem[] = profilesRes.data.map((row) => {
      const userId = String(row.id ?? "");
      const userMemberships = membershipsByUser.get(userId) ?? [];
      return normalizeProfile(row, userMemberships, localityNameMap);
    });

    allUsers.sort(compareUsersByActivity);

    const computed = filterAndPaginateUsers(allUsers, filters);

    if (useClientHybridMode) {
      return {
        ok: true,
        data: {
          mode: "client",
          allItems: allUsers,
          ...computed,
        },
      };
    }

    return {
      ok: true,
      data: {
        mode: "server",
        ...computed,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo cargar el listado de usuarios.",
    };
  }
}

export async function getUserDetail(
  session: SuperadminSession,
  userId: string
): Promise<QueryResult<CoreUserDetail | null>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  if (!isValidUuid(userId)) {
    return { ok: true, data: null };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");

    const [
      profileRes,
      membershipsRes,
      activityRes,
      tokensRes,
      appsRes,
      localitiesRes,
    ] = await Promise.all([
      admin
        .from("profiles")
        .select(
          "id, full_name, email, phone, default_locality_id, is_superadmin, global_status, created_at, updated_at"
        )
        .eq("id", userId)
        .maybeSingle(),
      admin
        .from("app_memberships")
        .select(
          "id, user_id, app_id, role, status, subscription_tier, subscription_expires_at, last_seen_at, last_app_version, created_at, updated_at"
        )
        .eq("user_id", userId)
        .order("app_id", { ascending: true }),
      admin
        .from("user_activity_daily")
        .select(
          "activity_date, app_id, sessions_count, app_version, locality_id, last_seen_at"
        )
        .eq("user_id", userId)
        .order("activity_date", { ascending: false })
        .order("last_seen_at", { ascending: false })
        .limit(15),
      // Nunca seleccionar `fcm_token` para no exponer tokens completos.
      admin
        .from("device_tokens")
        .select("app_id, platform, updated_at")
        .eq("user_id", userId),
      admin
        .from("apps")
        .select("id, name, status")
        .order("name", { ascending: true }),
      admin.from("localities").select("id, name"),
    ]);

    if (profileRes.error) {
      return {
        ok: false,
        error: `No se pudo consultar el perfil: ${profileRes.error.message}`,
        code: profileRes.error.code,
      };
    }

    if (!profileRes.data) {
      return { ok: true, data: null };
    }

    if (membershipsRes.error) {
      return {
        ok: false,
        error: `No se pudieron cargar las membresías: ${membershipsRes.error.message}`,
        code: membershipsRes.error.code,
      };
    }

    const availableApps: AppSelectorOption[] = [];
    const appNameMap = new Map<string, string>();
    if (!appsRes.error && Array.isArray(appsRes.data)) {
      for (const row of appsRes.data as Record<string, unknown>[]) {
        const id = String(row.id ?? "");
        const name = String(row.name ?? "");
        if (id) {
          appNameMap.set(id, name || id);
          availableApps.push({
            id,
            name: name || id,
            status: toAppStatus(row.status),
          });
        }
      }
    }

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

    const rawMemberships = Array.isArray(membershipsRes.data)
      ? (membershipsRes.data as Record<string, unknown>[])
      : [];
    const memberships = rawMemberships.map((row) =>
      normalizeMembership(row, appNameMap)
    );

    const profile = normalizeProfile(
      profileRes.data as Record<string, unknown>,
      memberships,
      localityNameMap
    );

    const rawActivity =
      !activityRes.error && Array.isArray(activityRes.data)
        ? (activityRes.data as Record<string, unknown>[])
        : [];
    const recentActivity: UserActivityRecord[] = rawActivity.map((row) => {
      const appId = String(row.app_id ?? "");
      const localityId =
        typeof row.locality_id === "string" ? row.locality_id : null;
      return {
        activity_date: String(row.activity_date ?? ""),
        app_id: appId,
        app_name: appNameMap.get(appId) ?? appId,
        sessions_count: toNumber(row.sessions_count),
        app_version:
          typeof row.app_version === "string" ? row.app_version : null,
        locality_id: localityId,
        locality_name: localityId
          ? (localityNameMap.get(localityId) ?? localityId)
          : null,
        last_seen_at:
          typeof row.last_seen_at === "string" ? row.last_seen_at : null,
      };
    });

    const rawTokens =
      !tokensRes.error && Array.isArray(tokensRes.data)
        ? (tokensRes.data as Record<string, unknown>[])
        : [];
    const deviceGroupMap = new Map<string, UserDeviceSummary>();

    for (const row of rawTokens) {
      const appId = String(row.app_id ?? "");
      const platform =
        typeof row.platform === "string" && row.platform.trim()
          ? row.platform.trim()
          : "desconocida";
      const updatedAt =
        typeof row.updated_at === "string" ? row.updated_at : null;
      const key = `${appId}::${platform.toLowerCase()}`;

      const existing = deviceGroupMap.get(key);
      if (!existing) {
        deviceGroupMap.set(key, {
          app_id: appId,
          app_name: appNameMap.get(appId) ?? appId,
          platform,
          tokens_count: 1,
          last_updated_at: updatedAt,
        });
      } else {
        existing.tokens_count += 1;
        if (
          updatedAt &&
          (!existing.last_updated_at ||
            Date.parse(updatedAt) > Date.parse(existing.last_updated_at))
        ) {
          existing.last_updated_at = updatedAt;
        }
      }
    }

    const deviceSummaries = Array.from(deviceGroupMap.values()).sort((a, b) =>
      a.app_name.localeCompare(b.app_name)
    );

    return {
      ok: true,
      data: {
        profile,
        availableApps,
        recentActivity,
        deviceSummaries,
        totalDeviceTokens: rawTokens.length,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo cargar la ficha del usuario.",
    };
  }
}
