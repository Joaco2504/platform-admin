import type { AppStatus } from "@/modules/core/types";

export type PushLogStatus = "completed" | "partial" | "failed" | "dry_run";

export type PushTierFilter = "all" | "free" | "no_ads" | "premium";

export interface PushAudienceFilter {
  appId: string;
  localityId: string;
  tier: PushTierFilter;
  respectTaxiyaPromoPreference: boolean;
}

export interface PushAppOption {
  id: string;
  name: string;
  status: AppStatus;
  firebaseKey: string;
  firebaseConfigured: boolean;
  missingEnvVars: string[];
  registeredTokensCount: number;
}

export interface PushLocalityOption {
  id: string;
  name: string;
  province: string;
  is_active: boolean;
}

export interface PushAudienceAppBreakdown {
  appId: string;
  appName: string;
  appStatus: AppStatus;
  firebaseKey: string;
  firebaseConfigured: boolean;
  missingEnvVars: string[];
  tokensCount: number;
  uniqueUsersCount: number;
}

export interface PushUnconfiguredAppNotice {
  appId: string;
  appName: string;
  firebaseKey: string;
  missingEnvVars: string[];
  tokensCount: number;
}

/**
 * Resultado seguro para el cliente: solo contiene conteos agregados y estado de
 * credenciales por aplicación. Nunca incluye `fcm_token`.
 */
export interface PushAudiencePreview {
  totalDevices: number;
  uniqueUsers: number;
  excludedByTaxiyaPromoCount: number;
  breakdown: PushAudienceAppBreakdown[];
  unconfiguredSelectedApps: PushUnconfiguredAppNotice[];
}

export interface PushLogItem {
  id: string;
  sent_by: string | null;
  sent_by_name: string | null;
  app_id: string | null;
  app_name: string | null;
  app_status: AppStatus | null;
  locality_id: string | null;
  locality_name: string | null;
  title: string;
  body: string;
  data: Record<string, unknown>;
  targeted_tokens: number;
  sent_count: number;
  failed_count: number;
  pruned_tokens: number;
  status: PushLogStatus;
  error_summary: string | null;
  created_at: string;
}

export interface PushSummaryMetrics {
  registeredDevices: number;
  connectedFirebaseProjects: number;
  totalFirebaseProjects: number;
  sentCampaignsCount: number;
  delivered30d: number;
  targeted30d: number;
  deliveryRate30dPct: number | null;
  prunedTokens30d: number;
}

export interface PushDeliveryChartPoint {
  id: string;
  label: string;
  title: string;
  app_label: string;
  created_at: string;
  sent_count: number;
  failed_count: number;
  targeted_tokens: number;
  pruned_tokens: number;
  status: PushLogStatus;
}

export interface PushPageData {
  selectedAppId: string;
  apps: PushAppOption[];
  localities: PushLocalityOption[];
  metrics: PushSummaryMetrics;
  initialAudience: PushAudiencePreview;
  logs: PushLogItem[];
  chartPoints: PushDeliveryChartPoint[];
}

export interface SendPushCampaignResult {
  logId: string | null;
  status: PushLogStatus;
  dryRun: boolean;
  targetedTokens: number;
  sentCount: number;
  failedCount: number;
  prunedTokens: number;
  errorSummary: string | null;
  warning: boolean;
}
