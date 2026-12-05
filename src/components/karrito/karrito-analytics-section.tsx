"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { ChartCard } from "@/components/aurora/chart-card";
import { DateRangeSelector } from "@/components/aurora/date-range-selector";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import { echarts, type AuroraChartOption } from "@/lib/charts/echarts-setup";
import {
  formatDayMonthShortAR,
  formatDayMonthYearShortAR,
  formatIntegerAR,
  formatPercentAR,
} from "@/modules/core/formatters";
import { KARRITO_DAYS_OPTIONS } from "@/modules/karrito/constants";
import type {
  KarritoCategoryStat,
  KarritoDaysRange,
  KarritoListsDailyPoint,
} from "@/modules/karrito/types";

interface TooltipParamItem {
  dataIndex?: number;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export interface KarritoAnalyticsSectionProps {
  topCategories: KarritoCategoryStat[];
  categoriesSource: "list_items" | "learned_items" | "none";
  listsDailySeries: KarritoListsDailyPoint[];
  days: KarritoDaysRange;
}

export function KarritoAnalyticsSection({
  topCategories,
  categoriesSource,
  listsDailySeries,
  days,
}: KarritoAnalyticsSectionProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  function handleDaysChange(nextDays: KarritoDaysRange) {
    if (nextDays === days) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("days", String(nextDays));
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  const hasCategories = topCategories.length > 0;
  const hasListsActivity = listsDailySeries.some(
    (point) => point.created_count > 0 || point.updated_count > 0
  );

  const categoriesHeight = Math.max(
    240,
    Math.min(380, topCategories.length * 40 + 48)
  );

  const categoriesOption = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const monoFont =
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

    const labels = topCategories.map((item) => item.category);
    const maxCount = Math.max(...topCategories.map((item) => item.count), 1);
    const leaderCategory = topCategories[0]?.category ?? null;

    const barData = topCategories.map((item) => ({
      value: item.count,
      itemStyle: {
        color:
          item.category === leaderCategory ? tokens.primary : tokens.turquoise,
        borderRadius: [0, 8, 8, 0],
      },
    }));

    return {
      grid: {
        top: 12,
        right: 104,
        bottom: 22,
        left: 12,
        containLabel: true,
      },
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "shadow",
          shadowStyle: {
            color: isDark
              ? "rgba(139, 124, 255, 0.08)"
              : "rgba(102, 87, 245, 0.06)",
          },
        },
        backgroundColor: tokens.surface,
        borderColor: tokens.border,
        borderWidth: 1,
        padding: [10, 12],
        formatter: (rawParams: unknown) => {
          const items = (
            Array.isArray(rawParams) ? rawParams : [rawParams]
          ) as TooltipParamItem[];
          const idx = items[0]?.dataIndex ?? 0;
          const entry = topCategories[idx];
          if (!entry) return "";

          const dotColor =
            entry.category === leaderCategory
              ? tokens.primary
              : tokens.turquoise;

          return `<div style="min-width:176px;">
            <div style="display:flex;align-items:center;gap:6px;font-weight:600;color:${tokens.text};font-size:12px;margin-bottom:6px;">
              <span style="width:8px;height:8px;border-radius:9999px;background:${dotColor};display:inline-block;"></span>
              ${escapeHtml(entry.category)}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
              <span style="color:${tokens.textSecondary};font-size:12px;">Ítems</span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(entry.count))} (${escapeHtml(formatPercentAR(entry.pct))})
              </span>
            </div>
          </div>`;
        },
      },
      xAxis: {
        type: "value",
        minInterval: 1,
        max: Math.ceil(maxCount * 1.15),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.textSecondary,
          fontSize: 11,
          fontFamily: monoFont,
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: tokens.splitLine,
            type: "dashed",
          },
        },
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: labels,
        axisLine: {
          show: true,
          lineStyle: { color: tokens.border },
        },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.text,
          fontSize: 12,
          fontWeight: 600,
          margin: 10,
          width: 145,
          overflow: "truncate",
        },
      },
      series: [
        {
          name: "Ítems",
          type: "bar",
          barMaxWidth: 24,
          data: barData,
          label: {
            show: true,
            position: "right",
            distance: 8,
            color: tokens.textSecondary,
            fontFamily: monoFont,
            fontSize: 11,
            fontWeight: 600,
            formatter: (params: { dataIndex?: number }) => {
              const entry = topCategories[params.dataIndex ?? 0];
              if (!entry) return "";
              return `${formatIntegerAR(entry.count)} (${formatPercentAR(entry.pct)})`;
            },
          },
        },
      ],
    };
  }, [isDark, topCategories]);

  const listsOption = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const monoFont =
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

    const shortLabels = listsDailySeries.map((point) =>
      formatDayMonthShortAR(point.activity_date)
    );
    const createdData = listsDailySeries.map((point) => point.created_count);
    const updatedData = listsDailySeries.map((point) => point.updated_count);

    const updatedAreaGradient = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      {
        offset: 0,
        color: isDark
          ? "rgba(32, 217, 194, 0.26)"
          : "rgba(32, 201, 167, 0.20)",
      },
      {
        offset: 1,
        color: isDark
          ? "rgba(32, 217, 194, 0.01)"
          : "rgba(32, 201, 167, 0.01)",
      },
    ]);

    return {
      grid: {
        top: 42,
        right: 16,
        bottom: 24,
        left: 12,
        containLabel: true,
      },
      legend: {
        show: true,
        top: 0,
        left: 0,
        icon: "circle",
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 16,
        textStyle: {
          color: tokens.textSecondary,
          fontSize: 12,
        },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: {
          type: "shadow",
          shadowStyle: {
            color: isDark
              ? "rgba(139, 124, 255, 0.08)"
              : "rgba(102, 87, 245, 0.06)",
          },
        },
        backgroundColor: tokens.surface,
        borderColor: tokens.border,
        borderWidth: 1,
        padding: [10, 12],
        formatter: (rawParams: unknown) => {
          const items = (
            Array.isArray(rawParams) ? rawParams : [rawParams]
          ) as TooltipParamItem[];
          const idx = items[0]?.dataIndex ?? 0;
          const point = listsDailySeries[idx];
          if (!point) return "";

          return `<div style="min-width:180px;">
            <div style="font-weight:600;color:${tokens.text};font-size:12px;margin-bottom:6px;">
              ${escapeHtml(formatDayMonthYearShortAR(point.activity_date))}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.primary};display:inline-block;"></span>
                Creadas
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.created_count))}
              </span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.turquoise};display:inline-block;"></span>
                Actualizadas
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.updated_count))}
              </span>
            </div>
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        data: shortLabels,
        axisLine: {
          show: true,
          lineStyle: { color: tokens.border },
        },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.textSecondary,
          fontSize: 11,
          margin: 10,
        },
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.textSecondary,
          fontSize: 11,
          fontFamily: monoFont,
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: tokens.splitLine,
            type: "dashed",
          },
        },
      },
      series: [
        {
          name: "Listas creadas",
          type: "bar",
          barMaxWidth: 20,
          itemStyle: {
            color: tokens.primary,
            borderRadius: [5, 5, 0, 0],
          },
          emphasis: { focus: "series" },
          data: createdData,
        },
        {
          name: "Listas actualizadas",
          type: "line",
          smooth: 0.35,
          showSymbol: listsDailySeries.length <= 14,
          symbol: "circle",
          symbolSize: 6,
          itemStyle: {
            color: tokens.turquoise,
            borderColor: tokens.surface,
            borderWidth: 2,
          },
          lineStyle: {
            width: 2.25,
            color: tokens.turquoise,
          },
          areaStyle: {
            color: updatedAreaGradient,
          },
          emphasis: { focus: "series" },
          data: updatedData,
        },
      ],
    };
  }, [isDark, listsDailySeries]);

  const categoriesSubtitle =
    categoriesSource === "learned_items"
      ? "Respaldo desde karrito.learned_items por rubro preferido."
      : "Rubros con mayor cantidad de ítems en karrito.list_items.";

  return (
    <section
      aria-label="Analítica de Karrito"
      className="grid gap-6 xl:grid-cols-2"
    >
      <ChartCard
        title="Categorías de comercio con más ítems"
        subtitle={categoriesSubtitle}
        icon="tag"
        iconAccent="primary"
        empty={!hasCategories}
        emptyIcon="tag"
        emptyTitle="Todavía no hay ítems categorizados"
        emptyDescription="Cuando los usuarios agreguen productos con rubro en sus listas, el ranking aparecerá acá."
      >
        <EChart
          option={categoriesOption}
          height={categoriesHeight}
          ariaLabel="Categorías de comercio con más ítems en Karrito"
        />
      </ChartCard>

      <ChartCard
        title="Actividad diaria de listas"
        subtitle={`Listas creadas y actualizadas en los últimos ${days} días en karrito.shopping_lists.`}
        icon="activity"
        iconAccent="turquoise"
        empty={!hasListsActivity}
        emptyIcon="listCheck"
        emptyTitle={`Sin movimientos de listas en los últimos ${days} días`}
        emptyDescription="Cambiá el rango a 30 días o verificá nuevas listas cargadas en Karrito."
        headerAction={
          <DateRangeSelector
            value={days}
            options={KARRITO_DAYS_OPTIONS}
            disabled={isPending}
            ariaLabel="Rango de días para actividad de listas"
            onChange={handleDaysChange}
          />
        }
      >
        <EChart
          option={listsOption}
          height={Math.max(260, categoriesHeight)}
          ariaLabel={`Actividad diaria de listas de compras en los últimos ${days} días`}
        />
      </ChartCard>
    </section>
  );
}
