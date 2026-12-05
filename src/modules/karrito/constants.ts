import type { CorePlanTier } from "@/modules/core/types";
import type { KarritoDaysRange, KarritoTab } from "@/modules/karrito/types";

export const KARRITO_APP_ID = "karrito" as const;

export type KarritoPlanTier = "free" | "basic_2usd" | "pro_3usd";

export const CORE_TO_KARRITO_PLAN_MAP: Record<CorePlanTier, KarritoPlanTier> = {
  free: "free",
  no_ads: "basic_2usd",
  premium: "pro_3usd",
};

export const KARRITO_TO_CORE_PLAN_MAP: Record<KarritoPlanTier, CorePlanTier> = {
  free: "free",
  basic_2usd: "no_ads",
  pro_3usd: "premium",
};

export const KARRITO_PLAN_LABELS: Record<KarritoPlanTier, string> = {
  free: "Gratuito (free)",
  basic_2usd: "Sin anuncios (basic_2usd)",
  pro_3usd: "Premium (pro_3usd)",
};

export const KARRITO_TAB_OPTIONS: { value: KarritoTab; label: string }[] = [
  { value: "configuracion", label: "Configuración" },
  { value: "consumo-ia", label: "Consumo de IA" },
  { value: "listas", label: "Listas" },
];

export const KARRITO_DAYS_OPTIONS: {
  value: KarritoDaysRange;
  label: string;
}[] = [
  { value: 14, label: "14 días" },
  { value: 30, label: "30 días" },
];

export function normalizeKarritoPlanTier(value: unknown): KarritoPlanTier {
  if (value === "basic_2usd" || value === "pro_3usd") {
    return value;
  }
  return "free";
}

export function parseKarritoTab(value: string | null | undefined): KarritoTab {
  if (value === "consumo-ia" || value === "listas") {
    return value;
  }
  return "configuracion";
}

export function parseKarritoDays(
  value: string | null | undefined
): KarritoDaysRange {
  if (value === "14") return 14;
  return 30;
}
