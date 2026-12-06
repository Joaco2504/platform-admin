export type AppStatus = "active" | "maintenance" | "disabled";

export type CorePlanTier = "free" | "no_ads" | "premium";

export type GlobalUserStatus = "active" | "banned";

export type MembershipStatus = "active" | "suspended" | "pending_verification";

export type UserGlobalFilter = "all" | GlobalUserStatus;

export type UserMembershipStatusFilter = "all" | MembershipStatus;

export type UserTierFilter = "all" | CorePlanTier;

export type DashboardDaysRange = 7 | 14 | 30;

export type SyncErrorSchemaFilter =
  | "all"
  | "auth"
  | "karrito"
  | "taxiya"
  | "core";

export type SyncErrorStateFilter = "all" | "pending" | "resolved";

export interface AppSelectorOption {
  id: string;
  name: string;
  status: AppStatus;
}

export interface CoreApp {
  id: string;
  name: string;
  package_name: string | null;
  schema_name: string | null;
  status: AppStatus;
  min_version: string;
  maintenance_message: string | null;
  config: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AppMembershipBreakdown {
  total: number;
  byPlan: {
    free: number;
    no_ads: number;
    premium: number;
  };
  byStatus: {
    active: number;
    suspended: number;
    pending_verification: number;
  };
}

export interface CoreAppWithStats extends CoreApp {
  registered_users: number;
  active_users_30d: number;
  memberships: AppMembershipBreakdown;
}

export interface CoreAppDetailData {
  app: CoreAppWithStats;
  metrics: DashboardMetrics;
  activitySeries30d: ActivitySeriesPoint[];
}

export interface CoreLocality {
  id: string;
  name: string;
  province: string;
  country: string;
  is_active: boolean;
  created_at: string;
}

export interface CoreLocalityWithStats extends CoreLocality {
  registered_users: number;
  registered_pct: number;
  active_users_30d: number;
}

export interface LocalitiesAnalyticsData {
  localities: CoreLocalityWithStats[];
  totalLocalities: number;
  activeLocalities: number;
  inactiveLocalities: number;
  totalProfiles: number;
  identifiedUsers: number;
  identifiedPct: number;
  unidentifiedUsers: number;
  unidentifiedPct: number;
  leaderLocality: {
    id: string;
    name: string;
    users: number;
    pct: number;
  } | null;
}

export interface CoreSyncError {
  id: string;
  created_at: string;
  source_schema: string;
  source_table: string;
  record_id: string | null;
  error_message: string;
  payload: unknown;
  resolved_at: string | null;
}

export interface SyncErrorsStats {
  totalCount: number;
  pendingCount: number;
  resolvedCount: number;
  lastCreatedAt: string | null;
  affectedSchemasCount: number;
  affectedSchemas: string[];
}

export interface SyncErrorsBundle {
  errors: CoreSyncError[];
  stats: SyncErrorsStats;
}

export interface DashboardAds30d {
  impressions: number;
  clicks: number;
  ctr_pct: number;
  active_revenue_usd: number;
  expiring_in_5_days: number;
}

export interface DashboardMetrics {
  date_ar: string;
  app_filter: string;
  active_last_1h: number;
  dau: number;
  wau: number;
  mau: number;
  stickiness_pct: number;
  retention_7d_pct: number;
  cross_app_users: number;
  ads_30d: DashboardAds30d;
}

export interface ActivitySeriesPoint {
  activity_date: string;
  active_users: number;
  total_sessions: number;
}

export interface BreakdownVersionItem {
  app_version: string;
  users: number;
}

export interface BreakdownLocalityItem {
  locality_id: string;
  locality_name: string;
  users: number;
}

export interface BreakdownTierItem {
  subscription_tier: string;
  users: number;
}

export interface AppBreakdown {
  by_version: BreakdownVersionItem[];
  by_locality: BreakdownLocalityItem[];
  by_tier: BreakdownTierItem[];
}

export interface UserMembershipSummary {
  id: string;
  user_id: string;
  app_id: string;
  app_name: string;
  role: string | null;
  status: MembershipStatus;
  subscription_tier: CorePlanTier;
  subscription_expires_at: string | null;
  last_seen_at: string | null;
  last_app_version: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoreUserListItem {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  default_locality_id: string | null;
  default_locality_name: string | null;
  is_superadmin: boolean;
  global_status: GlobalUserStatus;
  created_at: string;
  updated_at: string;
  memberships: UserMembershipSummary[];
  latest_last_seen_at: string | null;
}

export interface UsersListFilters {
  appId: string | null;
  q: string;
  global: UserGlobalFilter;
  status: UserMembershipStatusFilter;
  tier: UserTierFilter;
  cross: boolean;
  page: number;
}

export type UsersListMode = "client" | "server";

export interface UsersListResult {
  mode: UsersListMode;
  allItems?: CoreUserListItem[];
  items: CoreUserListItem[];
  totalCount: number;
  bannedCount: number;
  crossAppCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserActivityRecord {
  activity_date: string;
  app_id: string;
  app_name: string;
  sessions_count: number;
  app_version: string | null;
  locality_id: string | null;
  locality_name: string | null;
  last_seen_at: string | null;
}

export interface UserDeviceSummary {
  app_id: string;
  app_name: string;
  platform: string;
  tokens_count: number;
  last_updated_at: string | null;
}

export interface CoreUserDetail {
  profile: CoreUserListItem;
  availableApps: AppSelectorOption[];
  recentActivity: UserActivityRecord[];
  deviceSummaries: UserDeviceSummary[];
  totalDeviceTokens: number;
}

export type QueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string | null };

export type ActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; error: string };
