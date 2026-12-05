import type { AppSelectorOption, CoreLocality } from "@/modules/core/types";

export type AdsTab = "campanas" | "anunciantes" | "paquetes";

export type AdPlacement = "home_banner" | "interstitial";

export type AdActionType = "whatsapp" | "url" | "deep_link" | "none";

export type AdvertiserBillingStatus = "active" | "pending" | "paused";

export type CampaignComputedStatus =
  | "active"
  | "paused"
  | "scheduled"
  | "expired";

export interface CoreAdPackage {
  id: string;
  name: string;
  description: string | null;
  max_apps: number;
  suggested_price_usd: number;
  priority_weight: number;
  is_active: boolean;
  created_at: string;
}

export interface CoreAdvertiser {
  id: string;
  business_name: string;
  contact_name: string | null;
  whatsapp: string | null;
  locality_id: string | null;
  locality_name: string | null;
  billing_status: AdvertiserBillingStatus;
  notes: string | null;
  created_at: string;
  campaigns_count: number;
}

export interface AdCampaignTarget {
  app_id: string;
  app_name: string;
  locality_id: string | null;
  locality_name: string | null;
}

export interface CoreAdCampaign {
  id: string;
  advertiser_id: string | null;
  advertiser_name: string | null;
  package_id: string | null;
  package_name: string | null;
  title: string;
  image_url: string;
  action_type: AdActionType;
  action_value: string | null;
  placement: AdPlacement;
  is_house_ad: boolean;
  priority_weight: number;
  agreed_price: number;
  currency: string;
  starts_at: string;
  expires_at: string;
  is_active: boolean;
  created_at: string;
  legacy_ref: string | null;
  targets: AdCampaignTarget[];
  target_app_ids: string[];
  target_app_names: string[];
  target_locality_ids: string[];
  target_locality_names: string[];
  impressions: number;
  clicks: number;
  ctr_pct: number;
  days_left: number;
  computed_status: CampaignComputedStatus;
}

export interface AdsSummaryMetrics {
  activePaidCount: number;
  activeHouseCount: number;
  scheduledCount: number;
  pausedCount: number;
  pendingCount: number;
  finishedCount: number;
  activeRevenueUsd: number;
  impressions: number;
  clicks: number;
  ctrPct: number;
  expiringSoonCount: number;
}

export interface AdMetricsDailyPoint {
  metric_date: string;
  impressions: number;
  clicks: number;
}

export interface AdsPageData {
  summary: AdsSummaryMetrics;
  dailyMetrics: AdMetricsDailyPoint[];
  campaigns: CoreAdCampaign[];
  advertisers: CoreAdvertiser[];
  packages: CoreAdPackage[];
  apps: AppSelectorOption[];
  localities: CoreLocality[];
}
