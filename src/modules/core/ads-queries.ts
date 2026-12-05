import "server-only";
import type { SuperadminSession } from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import type {
  AdActionType,
  AdCampaignTarget,
  AdMetricsDailyPoint,
  AdPlacement,
  AdsPageData,
  AdsSummaryMetrics,
  AdvertiserBillingStatus,
  CampaignComputedStatus,
  CoreAdCampaign,
  CoreAdPackage,
  CoreAdvertiser,
} from "@/modules/core/ads-types";
import { toDateInputValueAR } from "@/modules/core/formatters";
import type {
  AppSelectorOption,
  AppStatus,
  CoreLocality,
  DashboardDaysRange,
  QueryResult,
} from "@/modules/core/types";

const MISSING_ADMIN_ENV_ERROR =
  "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local. Completá las variables del entorno y reiniciá el servidor.";

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toPlacement(value: unknown): AdPlacement {
  return value === "interstitial" ? "interstitial" : "home_banner";
}

function toActionType(value: unknown): AdActionType {
  if (value === "whatsapp" || value === "url" || value === "deep_link") {
    return value;
  }
  return "none";
}

function toBillingStatus(value: unknown): AdvertiserBillingStatus {
  if (value === "pending" || value === "paused") {
    return value;
  }
  return "active";
}

function toAppStatus(value: unknown): AppStatus {
  if (value === "maintenance" || value === "disabled") {
    return value;
  }
  return "active";
}

function computeCampaignStatus(
  isActive: boolean,
  startsAt: string,
  expiresAt: string,
  nowMs: number
): CampaignComputedStatus {
  const expiresMs = Date.parse(expiresAt);
  if (!Number.isNaN(expiresMs) && expiresMs <= nowMs) {
    return "expired";
  }
  if (!isActive) {
    return "paused";
  }
  const startsMs = Date.parse(startsAt);
  if (!Number.isNaN(startsMs) && startsMs > nowMs) {
    return "scheduled";
  }
  return "active";
}

function computeDaysLeft(expiresAt: string, nowMs: number): number {
  const expiresMs = Date.parse(expiresAt);
  if (Number.isNaN(expiresMs)) {
    return 0;
  }
  return Math.ceil((expiresMs - nowMs) / (24 * 60 * 60 * 1000));
}

export async function getAdsPageData(
  session: SuperadminSession,
  params: { appId: string | null; days: DashboardDaysRange }
): Promise<QueryResult<AdsPageData>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "core");
    const minMetricDate = toDateInputValueAR(
      new Date(Date.now() - (params.days + 1) * 24 * 60 * 60 * 1000).toISOString()
    );

    let dailyMetricsQuery = admin
      .from("ad_metrics_daily")
      .select("metric_date, impressions, clicks")
      .gte("metric_date", minMetricDate)
      .order("metric_date", { ascending: true });

    if (params.appId) {
      dailyMetricsQuery = dailyMetricsQuery.eq("app_id", params.appId);
    }

    const [
      reportRes,
      campaignsRes,
      targetsRes,
      advertisersRes,
      packagesRes,
      appsRes,
      localitiesRes,
      dailyMetricsRes,
    ] = await Promise.all([
      admin.rpc("get_ads_report", {
        p_days: params.days,
        p_app_id: params.appId,
      }),
      admin
        .from("ad_campaigns")
        .select(
          "id, advertiser_id, package_id, title, image_url, action_type, action_value, placement, is_house_ad, priority_weight, agreed_price, currency, starts_at, expires_at, is_active, created_at, legacy_ref"
        )
        .order("created_at", { ascending: false }),
      admin
        .from("ad_campaign_targets")
        .select("campaign_id, app_id, locality_id"),
      admin
        .from("advertisers")
        .select(
          "id, business_name, contact_name, whatsapp, locality_id, billing_status, notes, created_at"
        )
        .order("business_name", { ascending: true }),
      admin
        .from("ad_packages")
        .select(
          "id, name, description, max_apps, suggested_price_usd, priority_weight, is_active, created_at"
        )
        .order("is_active", { ascending: false })
        .order("suggested_price_usd", { ascending: true }),
      admin
        .from("apps")
        .select("id, name, status")
        .order("name", { ascending: true }),
      admin
        .from("localities")
        .select("id, name, province, country, is_active, created_at")
        .order("name", { ascending: true }),
      dailyMetricsQuery,
    ]);

    const nowMs = Date.now();

    if (reportRes.error) {
      return {
        ok: false,
        error: `Error en get_ads_report: ${reportRes.error.message}`,
        code: reportRes.error.code,
      };
    }

    if (campaignsRes.error) {
      return {
        ok: false,
        error: `No se pudo consultar core.ad_campaigns: ${campaignsRes.error.message}`,
        code: campaignsRes.error.code,
      };
    }

    if (advertisersRes.error) {
      return {
        ok: false,
        error: `No se pudo consultar core.advertisers: ${advertisersRes.error.message}`,
        code: advertisersRes.error.code,
      };
    }

    if (packagesRes.error) {
      return {
        ok: false,
        error: `No se pudo consultar core.ad_packages: ${packagesRes.error.message}`,
        code: packagesRes.error.code,
      };
    }

    const apps: AppSelectorOption[] = [];
    const appNameMap = new Map<string, string>();
    if (!appsRes.error && Array.isArray(appsRes.data)) {
      for (const row of appsRes.data as Record<string, unknown>[]) {
        const id = String(row.id ?? "");
        const name = String(row.name ?? id);
        if (id) {
          appNameMap.set(id, name);
          apps.push({ id, name, status: toAppStatus(row.status) });
        }
      }
    }

    const localities: CoreLocality[] = [];
    const localityNameMap = new Map<string, string>();
    if (!localitiesRes.error && Array.isArray(localitiesRes.data)) {
      for (const row of localitiesRes.data as Record<string, unknown>[]) {
        const id = String(row.id ?? "");
        const name = String(row.name ?? id);
        if (id) {
          localityNameMap.set(id, name);
          localities.push({
            id,
            name,
            province: String(row.province ?? ""),
            country: String(row.country ?? "AR"),
            is_active: Boolean(row.is_active),
            created_at: String(row.created_at ?? ""),
          });
        }
      }
    }

    const packages: CoreAdPackage[] = (
      Array.isArray(packagesRes.data)
        ? (packagesRes.data as Record<string, unknown>[])
        : []
    ).map((row) => ({
      id: String(row.id ?? ""),
      name: String(row.name ?? ""),
      description: typeof row.description === "string" ? row.description : null,
      max_apps: Math.max(1, Math.trunc(toNumber(row.max_apps, 1))),
      suggested_price_usd: toNumber(row.suggested_price_usd, 0),
      priority_weight: Math.max(1, Math.trunc(toNumber(row.priority_weight, 1))),
      is_active: Boolean(row.is_active),
      created_at: String(row.created_at ?? ""),
    }));

    const packageNameMap = new Map<string, string>(
      packages.map((pkg) => [pkg.id, pkg.name])
    );

    const rawCampaigns = Array.isArray(campaignsRes.data)
      ? (campaignsRes.data as Record<string, unknown>[])
      : [];

    const campaignsCountByAdvertiser = new Map<string, number>();
    for (const row of rawCampaigns) {
      if (typeof row.advertiser_id === "string" && row.advertiser_id) {
        campaignsCountByAdvertiser.set(
          row.advertiser_id,
          (campaignsCountByAdvertiser.get(row.advertiser_id) ?? 0) + 1
        );
      }
    }

    const advertisers: CoreAdvertiser[] = (
      Array.isArray(advertisersRes.data)
        ? (advertisersRes.data as Record<string, unknown>[])
        : []
    ).map((row) => {
      const id = String(row.id ?? "");
      const localityId =
        typeof row.locality_id === "string" ? row.locality_id : null;
      return {
        id,
        business_name: String(row.business_name ?? ""),
        contact_name:
          typeof row.contact_name === "string" ? row.contact_name : null,
        whatsapp: typeof row.whatsapp === "string" ? row.whatsapp : null,
        locality_id: localityId,
        locality_name: localityId
          ? (localityNameMap.get(localityId) ?? localityId)
          : null,
        billing_status: toBillingStatus(row.billing_status),
        notes: typeof row.notes === "string" ? row.notes : null,
        created_at: String(row.created_at ?? ""),
        campaigns_count: campaignsCountByAdvertiser.get(id) ?? 0,
      };
    });

    const advertiserNameMap = new Map<string, string>(
      advertisers.map((adv) => [adv.id, adv.business_name])
    );

    const targetsByCampaign = new Map<string, AdCampaignTarget[]>();
    if (!targetsRes.error && Array.isArray(targetsRes.data)) {
      for (const row of targetsRes.data as Record<string, unknown>[]) {
        const campaignId = String(row.campaign_id ?? "");
        const appId = String(row.app_id ?? "");
        const localityId =
          typeof row.locality_id === "string" ? row.locality_id : null;
        if (!campaignId || !appId) {
          continue;
        }
        const list = targetsByCampaign.get(campaignId) ?? [];
        list.push({
          app_id: appId,
          app_name: appNameMap.get(appId) ?? appId,
          locality_id: localityId,
          locality_name: localityId
            ? (localityNameMap.get(localityId) ?? localityId)
            : null,
        });
        targetsByCampaign.set(campaignId, list);
      }
    }

    const reportByCampaignId = new Map<string, Record<string, unknown>>();
    const rawReport = Array.isArray(reportRes.data)
      ? (reportRes.data as Record<string, unknown>[])
      : [];

    for (const row of rawReport) {
      const key = String(row.campaign_id ?? row.id ?? "");
      if (key) {
        reportByCampaignId.set(key, row);
      }
    }

    const allCampaigns: CoreAdCampaign[] = rawCampaigns.map((row) => {
      const id = String(row.id ?? "");
      const reportRow = reportByCampaignId.get(id);
      const targets = targetsByCampaign.get(id) ?? [];

      const uniqueAppIds = Array.from(new Set(targets.map((t) => t.app_id)));
      const reportTargetApps = Array.isArray(reportRow?.target_apps)
        ? (reportRow.target_apps as unknown[]).map((v) => String(v))
        : [];
      const targetAppIds =
        uniqueAppIds.length > 0 ? uniqueAppIds : reportTargetApps;
      const targetAppNames = targetAppIds.map(
        (appId) => appNameMap.get(appId) ?? appId
      );

      const hasGlobalLocality = targets.some((t) => t.locality_id === null);
      const uniqueLocalityIds = hasGlobalLocality
        ? []
        : Array.from(
            new Set(
              targets
                .map((t) => t.locality_id)
                .filter((val): val is string => Boolean(val))
            )
          );
      const targetLocalityNames = uniqueLocalityIds.map(
        (locId) => localityNameMap.get(locId) ?? locId
      );

      const isActive = Boolean(row.is_active);
      const startsAt = String(row.starts_at ?? "");
      const expiresAt = String(row.expires_at ?? "");
      const advertiserId =
        typeof row.advertiser_id === "string" ? row.advertiser_id : null;
      const packageId =
        typeof row.package_id === "string" ? row.package_id : null;

      const impressions = reportRow ? toNumber(reportRow.impressions, 0) : 0;
      const clicks = reportRow ? toNumber(reportRow.clicks, 0) : 0;
      const ctrPct = reportRow
        ? toNumber(
            reportRow.ctr_pct,
            impressions > 0 ? (clicks / impressions) * 100 : 0
          )
        : 0;
      const daysLeft =
        reportRow && reportRow.days_left !== undefined && reportRow.days_left !== null
          ? Math.trunc(toNumber(reportRow.days_left))
          : computeDaysLeft(expiresAt, nowMs);

      return {
        id,
        advertiser_id: advertiserId,
        advertiser_name: advertiserId
          ? (advertiserNameMap.get(advertiserId) ??
            (typeof reportRow?.advertiser_name === "string"
              ? reportRow.advertiser_name
              : null))
          : null,
        package_id: packageId,
        package_name: packageId
          ? (packageNameMap.get(packageId) ?? packageId)
          : null,
        title: String(row.title ?? ""),
        image_url: String(row.image_url ?? ""),
        action_type: toActionType(row.action_type),
        action_value:
          typeof row.action_value === "string" ? row.action_value : null,
        placement: toPlacement(row.placement),
        is_house_ad: Boolean(row.is_house_ad),
        priority_weight: Math.max(1, Math.trunc(toNumber(row.priority_weight, 1))),
        agreed_price: toNumber(row.agreed_price, 0),
        currency:
          typeof row.currency === "string" && row.currency.trim()
            ? row.currency.trim().toUpperCase()
            : "USD",
        starts_at: startsAt,
        expires_at: expiresAt,
        is_active: isActive,
        created_at: String(row.created_at ?? ""),
        legacy_ref: typeof row.legacy_ref === "string" ? row.legacy_ref : null,
        targets,
        target_app_ids: targetAppIds,
        target_app_names: targetAppNames,
        target_locality_ids: uniqueLocalityIds,
        target_locality_names: targetLocalityNames,
        impressions,
        clicks,
        ctr_pct: ctrPct,
        days_left: daysLeft,
        computed_status: computeCampaignStatus(
          isActive,
          startsAt,
          expiresAt,
          nowMs
        ),
      };
    });

    const filteredCampaigns = params.appId
      ? allCampaigns.filter(
          (campaign) =>
            campaign.target_app_ids.includes(params.appId!) ||
            reportByCampaignId.has(campaign.id)
        )
      : allCampaigns;

    let activePaidCount = 0;
    let activeHouseCount = 0;
    let scheduledCount = 0;
    let pausedCount = 0;
    let finishedCount = 0;
    let activeRevenueUsd = 0;
    let totalImpressions = 0;
    let totalClicks = 0;
    let expiringSoonCount = 0;

    for (const campaign of filteredCampaigns) {
      if (campaign.computed_status === "active") {
        if (campaign.is_house_ad) {
          activeHouseCount += 1;
        } else {
          activePaidCount += 1;
          activeRevenueUsd += campaign.agreed_price;
        }
        if (campaign.days_left >= 0 && campaign.days_left <= 5) {
          expiringSoonCount += 1;
        }
      } else if (campaign.computed_status === "scheduled") {
        scheduledCount += 1;
      } else if (campaign.computed_status === "paused") {
        pausedCount += 1;
      } else if (campaign.computed_status === "expired") {
        finishedCount += 1;
      }
      totalImpressions += campaign.impressions;
      totalClicks += campaign.clicks;
    }

    const summary: AdsSummaryMetrics = {
      activePaidCount,
      activeHouseCount,
      scheduledCount,
      pausedCount,
      pendingCount: scheduledCount + pausedCount,
      finishedCount,
      activeRevenueUsd,
      impressions: totalImpressions,
      clicks: totalClicks,
      ctrPct:
        totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
      expiringSoonCount,
    };

    // Serie diaria de core.ad_metrics_daily para los últimos `params.days` días (horario AR).
    const dailyTotals = new Map<string, { impressions: number; clicks: number }>();
    const rawDaily =
      !dailyMetricsRes.error && Array.isArray(dailyMetricsRes.data)
        ? (dailyMetricsRes.data as Record<string, unknown>[])
        : [];

    for (const row of rawDaily) {
      const dateKey = String(row.metric_date ?? "").slice(0, 10);
      if (!dateKey) continue;
      const current = dailyTotals.get(dateKey) ?? { impressions: 0, clicks: 0 };
      current.impressions += toNumber(row.impressions, 0);
      current.clicks += toNumber(row.clicks, 0);
      dailyTotals.set(dateKey, current);
    }

    const dailyMetrics: AdMetricsDailyPoint[] = [];
    for (let offset = params.days - 1; offset >= 0; offset -= 1) {
      const dayIso = toDateInputValueAR(
        new Date(nowMs - offset * 24 * 60 * 60 * 1000).toISOString()
      );
      const totals = dailyTotals.get(dayIso) ?? { impressions: 0, clicks: 0 };
      dailyMetrics.push({
        metric_date: dayIso,
        impressions: totals.impressions,
        clicks: totals.clicks,
      });
    }

    return {
      ok: true,
      data: {
        summary,
        dailyMetrics,
        campaigns: filteredCampaigns,
        advertisers,
        packages,
        apps,
        localities,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los datos de publicidad.",
    };
  }
}
