export type AppStatus = "active" | "maintenance" | "disabled";

export type CorePlanTier = "free" | "no_ads" | "premium";

export type DashboardDaysRange = 7 | 14 | 30;

export type SyncErrorSchemaFilter =
  | "all"
  | "auth"
  | "karrito"
  | "taxiya"
  | "core";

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

export interface CoreLocality {
  id: string;
  name: string;
  province: string;
  country: string;
  is_active: boolean;
  created_at: string;
}

export interface CoreSyncError {
  id: string;
  created_at: string;
  source_schema: string;
  source_table: string;
  record_id: string | null;
  error_message: string;
  payload: unknown;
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

export type QueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code?: string | null };

export type ActionResult<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; error: string };
