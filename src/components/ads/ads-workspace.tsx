"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { AdsPerformanceChart } from "@/components/ads/ads-performance-chart";
import { AdsTabsNav } from "@/components/ads/ads-tabs-nav";
import { AdvertisersTab } from "@/components/ads/advertisers-tab";
import { CampaignsTab } from "@/components/ads/campaigns-tab";
import { PackagesTab } from "@/components/ads/packages-tab";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { RefreshButton } from "@/components/core/refresh-button";
import { DaysRangeSelector } from "@/components/dashboard/days-range-selector";
import type { AdsPageData, AdsTab } from "@/modules/core/ads-types";
import { formatIntegerAR } from "@/modules/core/formatters";
import type { DashboardDaysRange } from "@/modules/core/types";

const PRIMARY_CREATE_LABELS: Record<AdsTab, string> = {
  campanas: "Nueva campaña",
  anunciantes: "Nuevo anunciante",
  paquetes: "Nuevo paquete",
};

export interface AdsWorkspaceProps {
  data: AdsPageData;
  currentTab: AdsTab;
  days: DashboardDaysRange;
  scopeLabel: string;
  expiringOnly: boolean;
}

export function AdsWorkspace({
  data,
  currentTab,
  days,
  scopeLabel,
  expiringOnly,
}: AdsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, startNavTransition] = React.useTransition();
  const [createTabOpen, setCreateTabOpen] = React.useState<AdsTab | null>(null);

  const { summary } = data;
  const totalActiveCampaigns =
    summary.activePaidCount + summary.activeHouseCount;
  const isExpiringFilterActive = expiringOnly && currentTab === "campanas";

  function toggleExpiringFilter() {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "campanas");
    if (isExpiringFilterActive) {
      params.delete("expiring");
    } else {
      params.set("expiring", "1");
    }
    startNavTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Encabezado */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
            Publicidad
          </h1>
          <p className="text-sm text-muted-foreground">
            Campañas, anunciantes y paquetes para{" "}
            <span className="font-medium text-foreground">{scopeLabel}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DaysRangeSelector currentDays={days} />
          <RefreshButton label="Actualizar" />
          <AuroraButton
            type="button"
            variant="primary"
            size="md"
            leftIcon="plus"
            onClick={() => setCreateTabOpen(currentTab)}
          >
            {PRIMARY_CREATE_LABELS[currentTab]}
          </AuroraButton>
        </div>
      </header>

      {/* Bloque 1: Estado de campañas */}
      <section aria-label="Estado de campañas publicitarias" className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AnimatedContent delay={0}>
            <MetricCard
              title="Campañas activas"
              value={totalActiveCampaigns}
              icon="megaphone"
              accent="primary"
              description={`${formatIntegerAR(summary.activePaidCount)} pagas · ${formatIntegerAR(summary.activeHouseCount)} promoción cruzada`}
              className="h-full"
            />
          </AnimatedContent>

          <AnimatedContent delay={45}>
            <MetricCard
              title="Pendientes"
              value={summary.pendingCount}
              icon="clock"
              accent="amber"
              description={`${formatIntegerAR(summary.scheduledCount)} programadas · ${formatIntegerAR(summary.pausedCount)} pausadas`}
              className="h-full"
            />
          </AnimatedContent>

          <AnimatedContent delay={90}>
            <MetricCard
              title="Finalizadas"
              value={summary.finishedCount}
              icon="flag"
              accent="info"
              description="Vigencia vencida o cerrada"
              className="h-full"
            />
          </AnimatedContent>

          <AnimatedContent delay={135}>
            <MetricCard
              title="Próximos vencimientos"
              value={summary.expiringSoonCount}
              icon="alertTriangle"
              accent={summary.expiringSoonCount > 0 ? "error" : "success"}
              description="Activas que vencen en 5 días o menos"
              className={cn(
                "h-full",
                summary.expiringSoonCount > 0 &&
                  "border-[color-mix(in_srgb,var(--aurora-warning)_48%,transparent)]"
              )}
              footer={
                summary.expiringSoonCount > 0 || isExpiringFilterActive ? (
                  <button
                    type="button"
                    disabled={isNavigating}
                    onClick={toggleExpiringFilter}
                    className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-primary transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  >
                    <AppIcon
                      name={isExpiringFilterActive ? "close" : "filter"}
                      size="xs"
                    />
                    <span>
                      {isExpiringFilterActive
                        ? "Quitar filtro de vencimientos"
                        : "Ver campañas por vencer"}
                    </span>
                  </button>
                ) : (
                  <span>Sin vencimientos críticos en el período</span>
                )
              }
            />
          </AnimatedContent>
        </div>

        {/* Bloque 2: Rendimiento e ingresos */}
        <div
          aria-label="Rendimiento e ingresos de publicidad"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <AnimatedContent delay={160}>
            <MetricCard
              title={`Impresiones (${days}d)`}
              value={summary.impressions}
              icon="eye"
              accent="primary"
              description="Acumulado en el rango"
              className="h-full"
            />
          </AnimatedContent>

          <AnimatedContent delay={205}>
            <MetricCard
              title={`Clics (${days}d)`}
              value={summary.clicks}
              icon="click"
              accent="turquoise"
              description="Interacciones registradas"
              className="h-full"
            />
          </AnimatedContent>

          <AnimatedContent delay={250}>
            <MetricCard
              title={`CTR (${days}d)`}
              value={summary.ctrPct}
              decimals={2}
              suffix="%"
              icon="trendUp"
              accent="info"
              description="Clics sobre impresiones"
              className="h-full"
            />
          </AnimatedContent>

          <AnimatedContent delay={295}>
            <MetricCard
              title="Ingresos activos"
              value={summary.activeRevenueUsd}
              prefix="US$ "
              decimals={2}
              icon="dollar"
              accent="amber"
              description="Campañas pagas vigentes"
              className="h-full"
            />
          </AnimatedContent>
        </div>
      </section>

      {/* Navegación por pestañas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <AdsTabsNav
          currentTab={currentTab}
          counts={{
            campanas: data.campaigns.length,
            anunciantes: data.advertisers.length,
            paquetes: data.packages.length,
          }}
        />
      </div>

      {/* Contenido de la pestaña activa */}
      {currentTab === "campanas" ? (
        <div className="space-y-6">
          <AdsPerformanceChart
            series={data.dailyMetrics}
            days={days}
            scopeLabel={scopeLabel}
          />
          <CampaignsTab
            campaigns={data.campaigns}
            advertisers={data.advertisers}
            packages={data.packages}
            apps={data.apps}
            localities={data.localities}
            days={days}
            expiringOnly={expiringOnly}
            externalCreateOpen={createTabOpen === "campanas"}
            onExternalCreateOpenChange={(open) => {
              if (!open) setCreateTabOpen(null);
            }}
          />
        </div>
      ) : null}

      {currentTab === "anunciantes" ? (
        <AdvertisersTab
          advertisers={data.advertisers}
          localities={data.localities}
          externalCreateOpen={createTabOpen === "anunciantes"}
          onExternalCreateOpenChange={(open) => {
            if (!open) setCreateTabOpen(null);
          }}
        />
      ) : null}

      {currentTab === "paquetes" ? (
        <PackagesTab
          packages={data.packages}
          externalCreateOpen={createTabOpen === "paquetes"}
          onExternalCreateOpenChange={(open) => {
            if (!open) setCreateTabOpen(null);
          }}
        />
      ) : null}
    </div>
  );
}
