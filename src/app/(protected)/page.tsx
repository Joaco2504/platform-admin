import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  Clock,
  Layers,
  Megaphone,
  Percent,
  Repeat,
  Users,
} from "lucide-react";
import { RefreshButton } from "@/components/core/refresh-button";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import {
  BreakdownCard,
  type BreakdownRow,
} from "@/components/dashboard/breakdown-card";
import { DaysRangeSelector } from "@/components/dashboard/days-range-selector";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  PLAN_TIER_LABELS,
  parseAppFilter,
  parseDashboardDays,
} from "@/modules/core/constants";
import {
  formatFullDateAR,
  formatIntegerAR,
  formatPercentAR,
  formatUsdAR,
} from "@/modules/core/formatters";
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

interface MetricTileProps {
  label: string;
  value: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
}

function MetricTile({ label, value, detail, icon: Icon }: MetricTileProps) {
  return (
    <Card className="gap-2 py-4">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground">
          {label}
        </CardTitle>
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent className="px-4">
        <p className="text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Resumen</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Métricas operativas de {scopeName.toLowerCase()}
            {bundleRes.ok && bundleRes.data.metrics.date_ar
              ? ` al ${formatFullDateAR(bundleRes.data.metrics.date_ar)}.`
              : "."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DaysRangeSelector currentDays={days} />
          <RefreshButton label="Actualizar" />
        </div>
      </div>

      {!bundleRes.ok ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudieron cargar las métricas</AlertTitle>
          <AlertDescription className="space-y-1">
            <p>{bundleRes.error}</p>
            <p>
              Revisá las variables de{" "}
              <code className="font-mono">.env.local</code> y la disponibilidad
              de los RPC en el esquema <code className="font-mono">core</code>.
            </p>
          </AlertDescription>
        </Alert>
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
  const versionRows: BreakdownRow[] = breakdown.by_version.map((item) => ({
    key: item.app_version,
    label:
      item.app_version === "sin_version"
        ? "Sin versión reportada"
        : `v${item.app_version}`,
    value: item.users,
  }));

  const localityRows: BreakdownRow[] = breakdown.by_locality.map((item) => ({
    key: item.locality_id,
    label: item.locality_name,
    sublabel:
      item.locality_id !== "sin_localidad" ? item.locality_id : undefined,
    value: item.users,
  }));

  const tierRows: BreakdownRow[] = breakdown.by_tier.map((item) => ({
    key: item.subscription_tier,
    label: PLAN_TIER_LABELS[item.subscription_tier] ?? item.subscription_tier,
    value: item.users,
  }));

  const ads = metrics.ads_30d;
  const expiringCount = ads.expiring_in_5_days;

  return (
    <>
      {/* Métricas de uso */}
      <section aria-label="Métricas de uso" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="Activos última hora"
          value={formatIntegerAR(metrics.active_last_1h)}
          detail="Usuarios con actividad reciente"
          icon={Clock}
        />
        <MetricTile
          label="Activos hoy (DAU)"
          value={formatIntegerAR(metrics.dau)}
          detail="Usuarios únicos en el día"
          icon={Activity}
        />
        <MetricTile
          label="Activos 7 días (WAU)"
          value={formatIntegerAR(metrics.wau)}
          detail="Usuarios únicos en la última semana"
          icon={CalendarDays}
        />
        <MetricTile
          label="Activos 30 días (MAU)"
          value={formatIntegerAR(metrics.mau)}
          detail="Usuarios únicos en el último mes"
          icon={Users}
        />
        <MetricTile
          label="Adherencia (DAU/MAU)"
          value={formatPercentAR(metrics.stickiness_pct)}
          detail="Relación entre uso diario y mensual"
          icon={Percent}
        />
        <MetricTile
          label="Retención a 7 días"
          value={formatPercentAR(metrics.retention_7d_pct)}
          detail="Usuarios que regresaron tras 7 días"
          icon={Repeat}
        />
        <MetricTile
          label="Usuarios en más de una aplicación"
          value={formatIntegerAR(metrics.cross_app_users)}
          detail="Cuentas activas en dos o más plataformas"
          icon={Layers}
        />
      </section>

      {/* Bloque resumido de publicidad (30 días) */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Megaphone className="size-4 text-primary" aria-hidden="true" />
              <span>Publicidad en los últimos 30 días</span>
            </CardTitle>
            <CardDescription>
              Rendimiento acumulado e ingresos vigentes de campañas activas.
            </CardDescription>
          </div>

          <Badge variant="outline">
            {expiringCount > 0
              ? `${formatIntegerAR(expiringCount)} por vencer`
              : "Sin vencimientos próximos"}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4">
          {expiringCount > 0 ? (
            <Alert variant="destructive">
              <AlertTriangle className="size-4" />
              <AlertTitle>Campañas próximas a vencer</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {expiringCount === 1
                    ? "Hay 1 campaña que vence en los próximos 5 días."
                    : `Hay ${formatIntegerAR(expiringCount)} campañas que vencen en los próximos 5 días.`}
                </span>
                <Link
                  href={appId ? `/publicidad?app=${encodeURIComponent(appId)}` : "/publicidad"}
                >
                  <Button type="button" variant="outline" size="xs">
                    Ver campañas
                  </Button>
                </Link>
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">Impresiones</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatIntegerAR(ads.impressions)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">Clics</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatIntegerAR(ads.clicks)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">CTR</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatPercentAR(ads.ctr_pct)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs text-muted-foreground">Ingresos activos</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">
                {formatUsdAR(ads.active_revenue_usd)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Gráfico principal de actividad */}
      <ActivityChart series={series} days={days} scopeName={scopeName} />

      {/* Tres bloques de desglose */}
      <section
        aria-label="Desglose de uso"
        className="grid gap-4 lg:grid-cols-3"
      >
        <BreakdownCard
          title="Versiones activas"
          description={`Usuarios por versión en los últimos ${days} días para evaluar cambios en min_version.`}
          rows={versionRows}
          emptyMessage="Todavía no hay registros de versión para este filtro."
          barColorClass="bg-primary"
        />
        <BreakdownCard
          title="Actividad por localidad"
          description={`Distribución territorial en los últimos ${days} días.`}
          rows={localityRows}
          emptyMessage="Todavía no hay actividad asociada a localidades en este período."
          barColorClass="bg-secondary"
        />
        <BreakdownCard
          title="Distribución de planes"
          description={`Usuarios por plan en los últimos ${days} días.`}
          rows={tierRows}
          emptyMessage="Todavía no hay usuarios con plan registrado en este período."
          barColorClass="bg-primary"
        />
      </section>
    </>
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <div className="h-9 w-64 animate-pulse rounded-md bg-muted" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-border bg-card"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
