import { Suspense } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  DollarSign,
  Eye,
  Megaphone,
  MousePointerClick,
} from "lucide-react";
import { AdsPerformanceChart } from "@/components/ads/ads-performance-chart";
import { AdsTabsNav } from "@/components/ads/ads-tabs-nav";
import { AdvertisersTab } from "@/components/ads/advertisers-tab";
import { CampaignsTab } from "@/components/ads/campaigns-tab";
import { PackagesTab } from "@/components/ads/packages-tab";
import { RefreshButton } from "@/components/core/refresh-button";
import { DaysRangeSelector } from "@/components/dashboard/days-range-selector";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { parseAdsTab } from "@/modules/core/ads-constants";
import { getAdsPageData } from "@/modules/core/ads-queries";
import { parseAppFilter, parseDashboardDays } from "@/modules/core/constants";
import {
  formatIntegerAR,
  formatPercentAR,
  formatUsdAR,
} from "@/modules/core/formatters";
import { getAppSelectorOptions } from "@/modules/core/queries";

interface PublicidadPageProps {
  searchParams: Promise<{
    app?: string;
    days?: string;
    tab?: string;
    expiring?: string;
  }>;
}

async function PublicidadContent({ searchParams }: PublicidadPageProps) {
  const session = await requireSuperadmin();
  const [params, appsRes] = await Promise.all([
    searchParams,
    getAppSelectorOptions(session),
  ]);

  const apps = appsRes.ok ? appsRes.data : [];
  const validAppIds = apps.map((app) => app.id);
  const appId = parseAppFilter(params.app, validAppIds);
  const days = parseDashboardDays(params.days);
  const currentTab = parseAdsTab(params.tab);
  const expiringOnly = params.expiring === "1";

  const selectedApp = appId ? apps.find((app) => app.id === appId) : null;
  const scopeLabel = selectedApp
    ? selectedApp.name
    : "todas las aplicaciones";

  const dataRes = await getAdsPageData(session, { appId, days });

  const expiringFilterParams = new URLSearchParams();
  if (appId) expiringFilterParams.set("app", appId);
  expiringFilterParams.set("days", String(days));
  expiringFilterParams.set("tab", "campanas");
  expiringFilterParams.set("expiring", "1");
  const expiringFilterHref = `/publicidad?${expiringFilterParams.toString()}`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Publicidad</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Campañas, anunciantes y paquetes para {scopeLabel.toLowerCase()}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DaysRangeSelector currentDays={days} />
          <RefreshButton label="Actualizar" />
        </div>
      </div>

      {!dataRes.ok ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudo cargar el módulo de publicidad</AlertTitle>
          <AlertDescription>{dataRes.error}</AlertDescription>
        </Alert>
      ) : (
        <>
          {/* Tarjetas de resumen */}
          <section
            aria-label="Resumen de publicidad"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <Card className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Campañas activas vigentes
                </CardTitle>
                <Megaphone
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatIntegerAR(
                    dataRes.data.summary.activePaidCount +
                      dataRes.data.summary.activeHouseCount
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  {formatIntegerAR(dataRes.data.summary.activePaidCount)} pagas,{" "}
                  {formatIntegerAR(dataRes.data.summary.activeHouseCount)}{" "}
                  promoción cruzada
                </p>
              </CardContent>
            </Card>

            <Card className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Ingresos activos mensuales
                </CardTitle>
                <DollarSign
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatUsdAR(dataRes.data.summary.activeRevenueUsd)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Campañas pagas activas y vigentes
                </p>
              </CardContent>
            </Card>

            <Card className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Impresiones ({days} días)
                </CardTitle>
                <Eye
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatIntegerAR(dataRes.data.summary.impressions)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Acumulado en <code className="font-mono">get_ads_report</code>
                </p>
              </CardContent>
            </Card>

            <Card className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Clics y CTR ({days} días)
                </CardTitle>
                <MousePointerClick
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatIntegerAR(dataRes.data.summary.clicks)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                  CTR promedio: {formatPercentAR(dataRes.data.summary.ctrPct)}
                </p>
              </CardContent>
            </Card>
          </section>

          {/* Alerta de vencimientos en <= 5 días */}
          {dataRes.data.summary.expiringSoonCount > 0 ? (
            <Alert variant="destructive">
              <AlertTriangle className="size-4" />
              <AlertTitle>Campañas activas por vencer</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {dataRes.data.summary.expiringSoonCount === 1
                    ? "Hay 1 campaña activa que vence en 5 días o menos."
                    : `Hay ${formatIntegerAR(dataRes.data.summary.expiringSoonCount)} campañas activas que vencen en 5 días o menos.`}
                </span>
                <Link href={expiringFilterHref}>
                  <Button type="button" variant="outline" size="xs">
                    Ver por vencer
                  </Button>
                </Link>
              </AlertDescription>
            </Alert>
          ) : null}

          <AdsTabsNav
            currentTab={currentTab}
            counts={{
              campanas: dataRes.data.campaigns.length,
              anunciantes: dataRes.data.advertisers.length,
              paquetes: dataRes.data.packages.length,
            }}
          />

          {currentTab === "campanas" ? (
            <div className="space-y-6">
              <AdsPerformanceChart
                series={dataRes.data.dailyMetrics}
                days={days}
                scopeLabel={scopeLabel}
              />
              <CampaignsTab
                campaigns={dataRes.data.campaigns}
                advertisers={dataRes.data.advertisers}
                packages={dataRes.data.packages}
                apps={dataRes.data.apps}
                localities={dataRes.data.localities}
                days={days}
                expiringOnly={expiringOnly}
              />
            </div>
          ) : null}

          {currentTab === "anunciantes" ? (
            <AdvertisersTab
              advertisers={dataRes.data.advertisers}
              localities={dataRes.data.localities}
            />
          ) : null}

          {currentTab === "paquetes" ? (
            <PackagesTab packages={dataRes.data.packages} />
          ) : null}
        </>
      )}
    </div>
  );
}

export default function PublicidadPage({ searchParams }: PublicidadPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4">
          <div className="h-8 w-44 animate-pulse rounded-md bg-muted" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-xl border border-border bg-card"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <PublicidadContent searchParams={searchParams} />
    </Suspense>
  );
}
