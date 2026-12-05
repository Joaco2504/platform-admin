import { Suspense } from "react";
import { AppIcon } from "@/components/aurora/app-icon";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import { AdsSummarySection } from "@/components/dashboard/ads-summary-section";
import {
  BreakdownCard,
  type BreakdownRow,
} from "@/components/dashboard/breakdown-card";
import { DaysRangeSelector } from "@/components/dashboard/days-range-selector";
import { PlansDonutCard } from "@/components/dashboard/plans-donut-card";
import { SummaryMetricsGrid } from "@/components/dashboard/summary-metrics-grid";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { parseAppFilter, parseDashboardDays } from "@/modules/core/constants";
import { formatDayMonthYearShortAR } from "@/modules/core/formatters";
import {
  getAppSelectorOptions,
  getDashboardBundle,
} from "@/modules/core/queries";
import type {
  ActivitySeriesPoint,
  AppBreakdown,
  DashboardDaysRange,
  DashboardMetrics,
} from "@/modules/core/types";

interface HomePageProps {
  searchParams: Promise<{ app?: string; days?: string }>;
}

function DashboardFallback() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-36 rounded-lg bg-secondary motion-safe:animate-pulse" />
          <div className="h-4 w-72 max-w-full rounded-md bg-secondary/80 motion-safe:animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-52 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
          <div className="h-9 w-28 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
        </div>
      </div>

      <LoadingState variant="cards" rows={4} label="Cargando métricas de uso" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-32 rounded-xl border border-border bg-card motion-safe:animate-pulse"
          />
        ))}
      </div>

      <div className="h-44 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="h-96 rounded-xl border border-border bg-card motion-safe:animate-pulse" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-72 rounded-xl border border-border bg-card motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ app?: string; days?: string }>;
}) {
  const session = await requireSuperadmin();
  const [params, appsRes] = await Promise.all([
    searchParams,
    getAppSelectorOptions(session),
  ]);

  const apps = appsRes.ok ? appsRes.data : [];
  const validAppIds = apps.map((item) => item.id);
  const appId = parseAppFilter(params.app, validAppIds);
  const days = parseDashboardDays(params.days);

  const selectedApp = appId ? apps.find((item) => item.id === appId) : null;
  const scopeName = selectedApp ? selectedApp.name : "Todas las aplicaciones";

  const bundleRes = await getDashboardBundle(session, { appId, days });
  const dateLabel =
    bundleRes.ok && bundleRes.data.metrics.date_ar
      ? formatDayMonthYearShortAR(bundleRes.data.metrics.date_ar)
      : null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Encabezado analítico */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Resumen
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <AppIcon
                name={selectedApp ? "app" : "layers"}
                size="xs"
                className="text-primary"
              />
              <span className="font-medium text-foreground">{scopeName}</span>
            </span>
            {dateLabel ? (
              <>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span>Fecha operativa (AR):</span>
                  <time
                    dateTime={bundleRes.ok ? bundleRes.data.metrics.date_ar : undefined}
                    className="font-mono text-xs font-semibold text-foreground tabular-nums"
                  >
                    {dateLabel}
                  </time>
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DaysRangeSelector currentDays={days} />
          <RefreshButton label="Actualizar" />
        </div>
      </header>

      {!bundleRes.ok ? (
        <ErrorState
          title="No se pudieron cargar las métricas"
          description={`${bundleRes.error} Revisá .env.local y la disponibilidad de los RPC del esquema core.`}
          action={<RefreshButton label="Reintentar" />}
        />
      ) : (
        <DashboardBody
          metrics={bundleRes.data.metrics}
          series={bundleRes.data.series}
          breakdown={bundleRes.data.breakdown}
          days={days}
          scopeName={scopeName}
          appId={appId}
        />
      )}
    </div>
  );
}

function DashboardBody({
  metrics,
  series,
  breakdown,
  days,
  scopeName,
  appId,
}: {
  metrics: DashboardMetrics;
  series: ActivitySeriesPoint[];
  breakdown: AppBreakdown;
  days: DashboardDaysRange;
  scopeName: string;
  appId: string | null;
}) {
  const versionRows: BreakdownRow[] = breakdown.by_version.map((item) => {
    const isUnknown = item.app_version === "sin_version";
    return {
      key: item.app_version,
      label: isUnknown ? "Sin versión" : item.app_version,
      monoLabel: !isUnknown,
      value: item.users,
    };
  });

  const localityRows: BreakdownRow[] = breakdown.by_locality.map((item) => ({
    key: item.locality_id,
    label: item.locality_name,
    value: item.users,
  }));

  return (
    <>
      {/* Siete métricas superiores con MetricCard, React Bits y sparkline DAU */}
      <SummaryMetricsGrid metrics={metrics} series={series} />

      {/* Bloque destacado de publicidad 30 días */}
      <AdsSummarySection ads={metrics.ads_30d} appId={appId} />

      {/* Gráfico principal de actividad en Apache ECharts */}
      <ActivityChart series={series} days={days} scopeName={scopeName} />

      {/* Tres tarjetas inferiores de desglose */}
      <section
        aria-label="Desglose por versión, localidad y plan"
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <BreakdownCard
          title="Versiones activas"
          description={`Usuarios por versión en los últimos ${days} días.`}
          icon="version"
          iconAccent="primary"
          rows={versionRows}
          emptyTitle="Sin versiones registradas"
          emptyDescription="Todavía no hay registros de versión para este rango y aplicación."
          barAccent="primary"
        />

        <BreakdownCard
          title="Localidades"
          description={`Distribución territorial en los últimos ${days} días.`}
          icon="mapPin"
          iconAccent="turquoise"
          rows={localityRows}
          emptyTitle="Sin actividad por localidad"
          emptyDescription="Todavía no hay actividad asociada a localidades en este período."
          barAccent="turquoise"
        />

        <PlansDonutCard items={breakdown.by_tier} days={days} />
      </section>
    </>
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
