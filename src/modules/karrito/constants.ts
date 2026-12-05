import type { CorePlanTier } from "@/modules/core/types";

export const KARRITO_APP_ID = "karrito" as const;

export type KarritoPlanTier = "free" | "basic_2usd" | "pro_3usd";

export const CORE_TO_KARRITO_PLAN_MAP: Record<CorePlanTier, KarritoPlanTier> = {
  free: "free",
  no_ads: "basic_2usd",
  premium: "pro_3usd",
};
