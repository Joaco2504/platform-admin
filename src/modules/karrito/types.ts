import type { KarritoPlanTier } from "@/modules/karrito/constants";

export type KarritoTab = "configuracion" | "consumo-ia" | "listas";

export type KarritoDaysRange = 14 | 30;

export interface KarritoConfigItem {
  key: string;
  value: string;
  description: string | null;
  updated_at: string;
}

export interface KarritoAiProfileRecord {
  id: string;
  display_name: string | null;
  email: string | null;
  plan_tier: KarritoPlanTier;
  city: string;
  daily_ai_count: number;
  last_ai_date: string | null;
  used_ai_today: boolean;
  is_banned: boolean;
  created_at: string;
  updated_at: string;
}

export interface KarritoShoppingListRecord {
  id: string;
  owner_id: string;
  owner_name: string | null;
  owner_email: string | null;
  title: string;
  is_shared: boolean;
  share_code: string | null;
  members_count: number;
  total_items: number;
  checked_items: number;
  created_at: string;
  updated_at: string;
}

export interface KarritoCategoryStat {
  category: string;
  count: number;
  pct: number;
}

export interface KarritoListsDailyPoint {
  activity_date: string;
  created_count: number;
  updated_count: number;
}

export interface KarritoSummaryMetrics {
  aiQueriesToday: number;
  aiActiveUsersToday: number;
  totalProfiles: number;
  totalLists: number;
  sharedListsCount: number;
  totalItems: number;
  checkedItems: number;
  checkedItemsPct: number;
  configKeysCount: number;
  todayDateAR: string;
}

export interface KarritoPageData {
  summary: KarritoSummaryMetrics;
  configs: KarritoConfigItem[];
  aiProfiles: KarritoAiProfileRecord[];
  shoppingLists: KarritoShoppingListRecord[];
  topCategories: KarritoCategoryStat[];
  categoriesSource: "list_items" | "learned_items" | "none";
  listsDailySeries: KarritoListsDailyPoint[];
}
