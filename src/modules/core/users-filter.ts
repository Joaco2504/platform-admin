import { USERS_PAGE_SIZE } from "@/modules/core/constants";
import type {
  CoreUserListItem,
  UserMembershipSummary,
  UsersListFilters,
} from "@/modules/core/types";

export const CLIENT_FILTER_THRESHOLD = 1000;

export function matchesSearchQuery(
  user: CoreUserListItem,
  qLower: string
): boolean {
  if (!qLower) {
    return true;
  }
  return (
    (user.full_name ?? "").toLowerCase().includes(qLower) ||
    (user.email ?? "").toLowerCase().includes(qLower) ||
    (user.phone ?? "").toLowerCase().includes(qLower)
  );
}

export function matchesMembershipFilters(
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

export function compareUsersByActivity(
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

export interface FilteredUsersPage {
  items: CoreUserListItem[];
  totalCount: number;
  bannedCount: number;
  crossAppCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Filtra, calcula métricas resumen y pagina en bloques de `USERS_PAGE_SIZE` (25)
 * una colección de usuarios previamente ordenada por actividad reciente.
 */
export function filterAndPaginateUsers(
  sortedUsers: CoreUserListItem[],
  filters: UsersListFilters
): FilteredUsersPage {
  const qLower = filters.q.trim().toLowerCase();
  const matchedUsers: CoreUserListItem[] = [];
  let bannedCount = 0;
  let crossAppCount = 0;

  for (const user of sortedUsers) {
    if (filters.global !== "all" && user.global_status !== filters.global) {
      continue;
    }
    if (!matchesSearchQuery(user, qLower)) {
      continue;
    }
    if (!matchesMembershipFilters(user.memberships, filters)) {
      continue;
    }

    matchedUsers.push(user);
    if (user.global_status === "banned") {
      bannedCount += 1;
    }
    if (new Set(user.memberships.map((m) => m.app_id)).size >= 2) {
      crossAppCount += 1;
    }
  }

  const totalCount = matchedUsers.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / USERS_PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, filters.page), totalPages);
  const startIndex = (currentPage - 1) * USERS_PAGE_SIZE;
  const items = matchedUsers.slice(startIndex, startIndex + USERS_PAGE_SIZE);

  return {
    items,
    totalCount,
    bannedCount,
    crossAppCount,
    page: currentPage,
    pageSize: USERS_PAGE_SIZE,
    totalPages,
  };
}
