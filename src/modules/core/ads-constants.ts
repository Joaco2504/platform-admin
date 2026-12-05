import {
  formatDateAR,
  formatIntegerAR,
  formatPercentAR,
} from "@/modules/core/formatters";
import type {
  AdActionType,
  AdPlacement,
  AdsTab,
  AdvertiserBillingStatus,
  CampaignComputedStatus,
  CoreAdCampaign,
} from "@/modules/core/ads-types";
import type { DashboardDaysRange } from "@/modules/core/types";

export const ADS_TAB_OPTIONS: { value: AdsTab; label: string }[] = [
  { value: "campanas", label: "Campañas" },
  { value: "anunciantes", label: "Anunciantes" },
  { value: "paquetes", label: "Paquetes" },
];

export const AD_PLACEMENT_LABELS: Record<AdPlacement, string> = {
  home_banner: "Banner principal",
  interstitial: "Intersticial",
};

export const AD_ACTION_TYPE_LABELS: Record<AdActionType, string> = {
  whatsapp: "WhatsApp",
  url: "Enlace web",
  deep_link: "Deep link",
  none: "Sin acción",
};

export const ADVERTISER_BILLING_LABELS: Record<AdvertiserBillingStatus, string> =
  {
    active: "Al día",
    pending: "Pendiente",
    paused: "Pausado",
  };

export const CAMPAIGN_STATUS_LABELS: Record<CampaignComputedStatus, string> = {
  active: "Activa",
  paused: "Pausada",
  scheduled: "Pendiente",
  expired: "Finalizada",
};

export function parseAdsTab(value: string | null | undefined): AdsTab {
  if (value === "anunciantes" || value === "paquetes") {
    return value;
  }
  return "campanas";
}

export function buildWhatsAppUrl(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return null;
  }
  return `https://wa.me/${digits}`;
}

export function isRenderableImageUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/")
  );
}

export function buildCampaignWhatsAppReport(
  campaign: CoreAdCampaign,
  days: DashboardDaysRange
): string {
  const commerce = campaign.is_house_ad
    ? "Promoción cruzada interna"
    : (campaign.advertiser_name ?? "Anunciante sin nombre");
  const appsList =
    campaign.target_app_names.length > 0
      ? campaign.target_app_names.join(", ")
      : "Sin aplicaciones asignadas";
  const expiresText = formatDateAR(campaign.expires_at);

  return [
    `Reporte de publicidad: ${commerce}`,
    `Campaña: ${campaign.title}`,
    `Período medido: últimos ${days} días`,
    `Aplicaciones: ${appsList}`,
    `Impresiones: ${formatIntegerAR(campaign.impressions)}`,
    `Clics: ${formatIntegerAR(campaign.clicks)}`,
    `CTR: ${formatPercentAR(campaign.ctr_pct)}`,
    `Vencimiento: ${expiresText}`,
  ].join("\n");
}
