"use client";

import * as React from "react";
import Link from "next/link";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { RefreshButton } from "@/components/core/refresh-button";
import { AiUsageTab } from "@/components/karrito/ai-usage-tab";
import { ConfigTab } from "@/components/karrito/config-tab";
import { KarritoAnalyticsSection } from "@/components/karrito/karrito-analytics-section";
import { KarritoTabsNav } from "@/components/karrito/karrito-tabs-nav";
import { ShoppingListsTab } from "@/components/karrito/shopping-lists-tab";
import {
  formatDayMonthYearShortAR,
  formatIntegerAR,
  formatPercentAR,
} from "@/modules/core/formatters";
import type {
  KarritoDaysRange,
  KarritoPageData,
  KarritoTab,
} from "@/modules/karrito/types";

export interface KarritoWorkspaceProps {
  data: KarritoPageData;
  currentTab: KarritoTab;
  days: KarritoDaysRange;
}

export function KarritoWorkspace({
  data,
  currentTab,
  days,
}: KarritoWorkspaceProps) {
  const [createConfigOpen, setCreateConfigOpen] = React.useState(false);
  const { summary } = data;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Encabezado */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-turquoise)_16%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]">
              <AppIcon name="shoppingCart" size="md" />
            </span>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              Karrito
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Parámetros de configuración, consumo de IA y actividad de listas en
            el esquema <code className="font-mono text-xs">karrito</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/publicidad?app=karrito">
            <AuroraButton
              type="button"
              variant="tertiary"
              size="md"
              leftIcon="ads"
              rightIcon="externalLink"
            >
              Ver publicidad de Karrito
            </AuroraButton>
          </Link>
          <RefreshButton label="Actualizar" />
          {currentTab === "configuracion" ? (
            <AuroraButton
              type="button"
              variant="primary"
              size="md"
              leftIcon="plus"
              onClick={() => setCreateConfigOpen(true)}
            >
              Nueva clave
            </AuroraButton>
          ) : null}
        </div>
      </header>

      {/* Cuatro tarjetas superiores */}
      <section
        aria-label="Indicadores operativos de Karrito"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AnimatedContent delay={0}>
          <MetricCard
            title="Consultas IA hoy"
            value={summary.aiQueriesToday}
            icon="brain"
            accent="primary"
            description={`${formatIntegerAR(summary.aiActiveUsersToday)} ${summary.aiActiveUsersToday === 1 ? "usuario usó" : "usuarios usaron"} IA el ${formatDayMonthYearShortAR(summary.todayDateAR)}`}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={45}>
          <MetricCard
            title="Listas de compras"
            value={summary.totalLists}
            icon="listCheck"
            accent="turquoise"
            description={`${formatIntegerAR(summary.sharedListsCount)} ${summary.sharedListsCount === 1 ? "compartida" : "compartidas"}`}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={90}>
          <MetricCard
            title="Ítems cargados"
            value={summary.totalItems}
            icon="tag"
            accent="info"
            description={`${formatPercentAR(summary.checkedItemsPct)} marcados (${formatIntegerAR(summary.checkedItems)})`}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={135}>
          <MetricCard
            title="Claves de configuración"
            value={summary.configKeysCount}
            icon="sliders"
            accent="amber"
            description="Parámetros en karrito.app_config"
            className="h-full"
          />
        </AnimatedContent>
      </section>

      {/* Pestañas operativas arriba de los gráficos */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <KarritoTabsNav
          currentTab={currentTab}
          counts={{
            configuracion: data.configs.length,
            "consumo-ia": data.aiProfiles.length,
            listas: data.shoppingLists.length,
          }}
        />
      </div>

      {/* Contenido operativo activo */}
      {currentTab === "configuracion" ? (
        <ConfigTab
          configs={data.configs}
          externalCreateOpen={createConfigOpen}
          onExternalCreateOpenChange={setCreateConfigOpen}
        />
      ) : null}

      {currentTab === "consumo-ia" ? (
        <AiUsageTab
          profiles={data.aiProfiles}
          todayDateAR={summary.todayDateAR}
        />
      ) : null}

      {currentTab === "listas" ? (
        <ShoppingListsTab lists={data.shoppingLists} />
      ) : null}

      {/* Bloque analítico al final, debajo de los listados operativos */}
      <KarritoAnalyticsSection
        topCategories={data.topCategories}
        categoriesSource={data.categoriesSource}
        listsDailySeries={data.listsDailySeries}
        days={days}
      />
    </div>
  );
}
