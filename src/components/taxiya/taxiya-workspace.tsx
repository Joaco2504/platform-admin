"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import {
  FilterSelect,
  type FilterSelectOption,
} from "@/components/aurora/filter-select";
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { RefreshButton } from "@/components/core/refresh-button";
import { CompaniesTab } from "@/components/taxiya/companies-tab";
import { DriversTab } from "@/components/taxiya/drivers-tab";
import { LandmarksTab } from "@/components/taxiya/landmarks-tab";
import { SupportTicketsTab } from "@/components/taxiya/support-tickets-tab";
import { TaxiyaTabsNav } from "@/components/taxiya/taxiya-tabs-nav";
import { TaxiyaTripsChart } from "@/components/taxiya/taxiya-trips-chart";
import { formatIntegerAR } from "@/modules/core/formatters";
import type {
  TaxiyaPageData,
  TaxiyaTab,
  TaxiyaTripsDaysRange,
} from "@/modules/taxiya/types";

export interface TaxiyaWorkspaceProps {
  data: TaxiyaPageData;
  currentTab: TaxiyaTab;
  currentLocalityId: string | null;
  tripsDays: TaxiyaTripsDaysRange;
  currentUserId: string;
}

export function TaxiyaWorkspace({
  data,
  currentTab,
  currentLocalityId,
  tripsDays,
  currentUserId,
}: TaxiyaWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, startNavTransition] = React.useTransition();
  const [createCompanyOpen, setCreateCompanyOpen] = React.useState(false);

  const selectedLocality = currentLocalityId
    ? data.localities.find((loc) => loc.id === currentLocalityId)
    : null;
  const localityLabel = selectedLocality
    ? selectedLocality.name
    : "todas las localidades";

  const localityOptions: FilterSelectOption[] = React.useMemo(
    () => [
      { value: "all", label: "Todas las localidades" },
      ...data.localities.map((loc) => ({
        value: loc.id,
        label: loc.is_active ? loc.name : `${loc.name} (inactiva)`,
      })),
    ],
    [data.localities]
  );

  function handleLocalityChange(nextValue: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextValue === "all") {
      params.delete("locality");
    } else {
      params.set("locality", nextValue);
    }
    const query = params.toString();
    startNavTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  const { summary } = data;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Encabezado */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary">
              <AppIcon name="taxi" size="md" />
            </span>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              TaxiYa
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Legajos de conductores, empresas, puntos de referencia y soporte
            para <span className="font-medium text-foreground">{localityLabel}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-56">
            <FilterSelect
              value={currentLocalityId ?? "all"}
              onValueChange={handleLocalityChange}
              options={localityOptions}
              icon="mapPin"
              disabled={isNavigating}
              ariaLabel="Filtrar TaxiYa por localidad operativa"
            />
          </div>
          <RefreshButton label="Actualizar" />
          {currentTab === "empresas" ? (
            <AuroraButton
              type="button"
              variant="primary"
              size="md"
              leftIcon="plus"
              onClick={() => setCreateCompanyOpen(true)}
            >
              Nueva empresa
            </AuroraButton>
          ) : null}
        </div>
      </header>

      {/* Cinco indicadores operativos */}
      <section
        aria-label="Indicadores operativos de TaxiYa"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <AnimatedContent delay={0}>
          <MetricCard
            title="Conductores en línea"
            value={summary.onlineDriversCount}
            icon="car"
            accent="turquoise"
            description={`De ${formatIntegerAR(summary.totalDriversCount)} registrados`}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={40}>
          <MetricCard
            title="Legajos pendientes"
            value={summary.pendingDriversCount}
            icon="idBadge"
            accent={summary.pendingDriversCount > 0 ? "amber" : "success"}
            description={
              summary.pendingDriversCount > 0
                ? "Esperando verificación"
                : "Sin legajos por aprobar"
            }
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={80}>
          <MetricCard
            title="Habilitaciones por vencer"
            value={summary.expiringPermitsCount}
            icon="document"
            accent={summary.expiringPermitsCount > 0 ? "error" : "success"}
            description="Vencidas o en 30 días o menos"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={120}>
          <MetricCard
            title="Puntos por aprobar"
            value={summary.pendingPublicLandmarksCount}
            icon="mapPin"
            accent={
              summary.pendingPublicLandmarksCount > 0 ? "amber" : "info"
            }
            description="Puntos públicos pendientes"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={160} className="sm:col-span-2 lg:col-span-1">
          <MetricCard
            title="Tickets abiertos"
            value={summary.openTicketsCount}
            icon={summary.openEmergencyTicketsCount > 0 ? "siren" : "headset"}
            accent={
              summary.openEmergencyTicketsCount > 0
                ? "error"
                : summary.openTicketsCount > 0
                  ? "amber"
                  : "success"
            }
            description={
              summary.openEmergencyTicketsCount > 0
                ? "Atención prioritaria requerida"
                : summary.openTicketsCount > 0
                  ? "Casos en seguimiento"
                  : "Sin tickets pendientes"
            }
            className={cn(
              "h-full",
              summary.openEmergencyTicketsCount > 0 &&
                "border-[color-mix(in_srgb,var(--aurora-error)_55%,transparent)]"
            )}
            footer={
              summary.openEmergencyTicketsCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--aurora-error)_15%,transparent)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#B83248] dark:text-[#FF8A9B]">
                  <AppIcon name="siren" size="xs" />
                  <span>
                    {formatIntegerAR(summary.openEmergencyTicketsCount)}{" "}
                    {summary.openEmergencyTicketsCount === 1
                      ? "emergencia abierta"
                      : "emergencias abiertas"}
                  </span>
                </span>
              ) : undefined
            }
          />
        </AnimatedContent>
      </section>

      {/* Pestañas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TaxiyaTabsNav
          currentTab={currentTab}
          badges={{
            conductoresPending: summary.pendingDriversCount,
            conductoresTotal: summary.totalDriversCount,
            empresasTotal: data.companies.length,
            puntosPending: summary.pendingPublicLandmarksCount,
            puntosTotal: data.landmarks.length,
            soporteOpen: summary.openTicketsCount,
            soporteEmergency: summary.openEmergencyTicketsCount,
          }}
        />
      </div>

      {/* Contenido operativo de pestaña */}
      {currentTab === "conductores" ? (
        <DriversTab
          drivers={data.drivers}
          companies={data.companies}
          localities={data.localities}
          currentUserId={currentUserId}
        />
      ) : null}

      {currentTab === "empresas" ? (
        <CompaniesTab
          companies={data.companies}
          localities={data.localities}
          defaultLocalityId={currentLocalityId}
          externalCreateOpen={createCompanyOpen}
          onExternalCreateOpenChange={setCreateCompanyOpen}
        />
      ) : null}

      {currentTab === "puntos" ? (
        <LandmarksTab landmarks={data.landmarks} />
      ) : null}

      {currentTab === "soporte" ? (
        <SupportTicketsTab
          tickets={data.tickets}
          localities={data.localities}
        />
      ) : null}

      {/* Gráfico operativo al final, debajo del listado */}
      <TaxiyaTripsChart
        series={data.tripsSeries}
        tripsDays={tripsDays}
        localityLabel={localityLabel}
        totals={{
          total: summary.tripsInRangeTotal,
          completed: summary.tripsInRangeCompleted,
          cancelled: summary.tripsInRangeCancelled,
        }}
      />
    </div>
  );
}
