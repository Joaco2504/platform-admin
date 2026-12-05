import "server-only";
import type { SuperadminSession } from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import { USERS_PAGE_SIZE } from "@/modules/core/constants";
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

const MISSING_ADMIN_ENV_ERROR =
  "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local. Completá las variables del entorno y reiniciá el servidor.";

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

function matchesSearchQuery(user: CoreUserListItem, qLower: string): boolean {
  if (!qLower) {
    return true;
  }
  return (
    (user.full_name ?? "").toLowerCase().includes(qLower) ||
    (user.email ?? "").toLowerCase().includes(qLower) ||
    (user.phone ?? "").toLowerCase().includes(qLower)
  );
}

function matchesMembershipFilters(
  memberships: UserMembershipSummary[],
  filters: UsersListFilters
): boolean {
  if (filters.cross) {
    const distinctApps = new Set(memberships.map((m) => m.app_id));
    if (distinctApps.size < 2) {
      return false;
    }
  }

  const hasScopedCriteria =
    Boolean(filters.appId) ||
    filters.status !== "all" ||
    filters.tier !== "all";

  if (!hasScopedCriteria) {
    return true;
  }

  return memberships.some((membership) => {
    if (filters.appId && membership.app_id !== filters.appId) {
      return false;
    }
    if (filters.status !== "all" && membership.status !== filters.status) {
      return false;
    }
    if (
      filters.tier !== "all" &&
      membership.subscription_tier !== filters.tier
    ) {
      return false;
    }
    return true;
  });
}

function compareUsersByActivity(
  a: CoreUserListItem,
  b: CoreUserListItem
): number {
  const aSeen = a.latest_last_seen_at ? Date.parse(a.latest_last_seen_at) : 0;
  const bSeen = b.latest_last_seen_at ? Date.parse(b.latest_last_seen_at) : 0;
  if (aSeen !== bSeen) {
    return bSeen - aSeen;
  }
  const aCreated = a.created_at ? Date.parse(a.created_at) : 0;
  const bCreated = b.created_at ? Date.parse(b.created_at) : 0;
  return bCreated - aCreated;
}

export async function getUsersList(
  session: SuperadminSession,
  filters: UsersListFilters
): Promise<QueryResult<UsersListResult>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");

    let profilesQuery = admin
      .from("profiles")
      .select(
        "id, full_name, email, phone, default_locality_id, is_superadmin, global_status, created_at, updated_at"
      )
      .order("created_at", { ascending: false });

    if (filters.global !== "all") {
      profilesQuery = profilesQuery.eq("global_status", filters.global);
    }

    const [profilesRes, membershipsRes, localitiesRes, appsRes] =
      await Promise.all([
        profilesQuery,
        admin
          .from("app_memberships")
          .select(
            "id, user_id, app_id, role, status, subscription_tier, subscription_expires_at, last_seen_at, last_app_version, created_at, updated_at"
          )
          .order("app_id", { ascending: true }),
        admin.from("localities").select("id, name"),
        admin.from("apps").select("id, name"),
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
    const rawMemberships = Array.isArray(membershipsRes.data)
      ? (membershipsRes.data as Record<string, unknown>[])
      : [];

    for (const row of rawMemberships) {
      const normalized = normalizeMembership(row, appNameMap);
      const list = membershipsByUser.get(normalized.user_id) ?? [];
      list.push(normalized);
      membershipsByUser.set(normalized.user_id, list);
    }

    const qLower = filters.q.trim().toLowerCase();
    const rawProfiles = Array.isArray(profilesRes.data)
      ? (profilesRes.data as Record<string, unknown>[])
      : [];

    const matchedUsers: CoreUserListItem[] = [];
    for (const row of rawProfiles) {
      const userId = String(row.id ?? "");
      const userMemberships = membershipsByUser.get(userId) ?? [];
      const user = normalizeProfile(row, userMemberships, localityNameMap);

      if (!matchesSearchQuery(user, qLower)) {
        continue;
      }
      if (!matchesMembershipFilters(userMemberships, filters)) {
        continue;
      }

      matchedUsers.push(user);
    }

    matchedUsers.sort(compareUsersByActivity);

    const totalCount = matchedUsers.length;
    const bannedCount = matchedUsers.filter(
      (u) => u.global_status === "banned"
    ).length;
    const crossAppCount = matchedUsers.filter(
      (u) => new Set(u.memberships.map((m) => m.app_id)).size >= 2
    ).length;

    const totalPages = Math.max(1, Math.ceil(totalCount / USERS_PAGE_SIZE));
    const currentPage = Math.min(Math.max(1, filters.page), totalPages);
    const startIndex = (currentPage - 1) * USERS_PAGE_SIZE;
    const items = matchedUsers.slice(startIndex, startIndex + USERS_PAGE_SIZE);

    return {
      ok: true,
      data: {
        items,
        totalCount,
        bannedCount,
        crossAppCount,
        page: currentPage,
        pageSize: USERS_PAGE_SIZE,
        totalPages,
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
