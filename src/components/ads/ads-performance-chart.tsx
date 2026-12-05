"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { cn } from "cn";
import { ChartCard } from "@/components/aurora/chart-card";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import { echarts, type AuroraChartOption } from "@/lib/charts/echarts-setup";
import type { AdMetricsDailyPoint } from "@/modules/core/ads-types";
import {
  formatDayMonthShortAR,
  formatDayMonthYearShortAR,
  formatDecimalAR,
  formatIntegerAR,
  formatPercentAR,
} from "@/modules/core/formatters";
import type { DashboardDaysRange } from "@/modules/core/types";

type AdsChartMode = "both" | "impressions" | "clicks";

const MODE_OPTIONS: { value: AdsChartMode; label: string }[] = [
  { value: "both", label: "Comparativa" },
  { value: "impressions", label: "Impresiones" },
  { value: "clicks", label: "Clics" },
];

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

export interface AdsPerformanceChartProps {
  series: AdMetricsDailyPoint[];
  days: DashboardDaysRange;
  scopeLabel: string;
}

export function AdsPerformanceChart({
  series,
  days,
  scopeLabel,
}: AdsPerformanceChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [mode, setMode] = React.useState<AdsChartMode>("both");

  const orderedSeries = React.useMemo(
    () =>
      [...series].sort((a, b) => a.metric_date.localeCompare(b.metric_date)),
    [series]
  );

  const hasData = orderedSeries.some(
    (point) => point.impressions > 0 || point.clicks > 0
  );

  const { avgImpressions, avgClicks } = React.useMemo(() => {
    const count = Math.max(orderedSeries.length, 1);
    const impressionsSum = orderedSeries.reduce(
      (acc, point) => acc + point.impressions,
      0
    );
    const clicksSum = orderedSeries.reduce(
      (acc, point) => acc + point.clicks,
      0
    );
    return {
      avgImpressions: impressionsSum / count,
      avgClicks: clicksSum / count,
    };
  }, [orderedSeries]);

  const option = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const dates = orderedSeries.map((point) => point.metric_date);
    const shortLabels = dates.map((date) => formatDayMonthShortAR(date));
    const impressionsData = orderedSeries.map((point) => point.impressions);
    const clicksData = orderedSeries.map((point) => point.clicks);

    const monoFont =
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

    const buildMarkLine = (avgValue: number, lineColor: string) =>
      avgValue > 0
        ? {
            silent: true,
            symbol: ["none", "none"] as [string, string],
            lineStyle: {
              type: "dashed" as const,
              width: 1.25,
              color: lineColor,
              opacity: 0.65,
            },
            label: {
              show: true,
              position: "insideEndTop" as const,
              distance: 6,
              formatter: `Prom. ${formatDecimalAR(avgValue)}`,
              color: tokens.textSecondary,
              backgroundColor: tokens.surface,
              borderColor: tokens.border,
              borderWidth: 1,
              borderRadius: 6,
              padding: [2, 6],
              fontFamily: monoFont,
              fontSize: 11,
            },
            data: [{ yAxis: avgValue }],
          }
        : undefined;

    const impressionsBarGradient = new echarts.graphic.LinearGradient(
      0,
      0,
      0,
      1,
      [
        {
          offset: 0,
          color: isDark
            ? "rgba(139, 124, 255, 0.88)"
            : "rgba(102, 87, 245, 0.85)",
        },
        {
          offset: 1,
          color: isDark
            ? "rgba(139, 124, 255, 0.28)"
            : "rgba(102, 87, 245, 0.25)",
        },
      ]
    );

    const impressionsAreaGradient = new echarts.graphic.LinearGradient(
      0,
      0,
      0,
      1,
      [
        {
          offset: 0,
          color: isDark
            ? "rgba(139, 124, 255, 0.30)"
            : "rgba(102, 87, 245, 0.24)",
        },
        {
          offset: 1,
          color: isDark
            ? "rgba(139, 124, 255, 0.02)"
            : "rgba(102, 87, 245, 0.02)",
        },
      ]
    );

    const clicksAreaGradient = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      {
        offset: 0,
        color: isDark
          ? "rgba(32, 217, 194, 0.28)"
          : "rgba(32, 201, 167, 0.22)",
      },
      {
        offset: 1,
        color: isDark
          ? "rgba(32, 217, 194, 0.02)"
          : "rgba(32, 201, 167, 0.02)",
      },
    ]);

    const chartSeries: AuroraChartOption["series"] = [];

    if (mode === "both") {
      chartSeries.push(
        {
          name: "Impresiones",
          type: "bar",
          yAxisIndex: 0,
          barMaxWidth: 26,
          itemStyle: {
            color: impressionsBarGradient,
            borderRadius: [6, 6, 0, 0],
          },
          emphasis: {
            focus: "series",
          },
          markLine: buildMarkLine(avgImpressions, tokens.primary),
          data: impressionsData,
        },
        {
          name: "Clics",
          type: "line",
          yAxisIndex: 1,
          smooth: 0.35,
          showSymbol: orderedSeries.length <= 14,
          symbol: "circle",
          symbolSize: 7,
          itemStyle: {
            color: tokens.turquoise,
            borderColor: tokens.surface,
            borderWidth: 2,
          },
          lineStyle: {
            width: 2.5,
            color: tokens.turquoise,
          },
          emphasis: {
            focus: "series",
          },
          data: clicksData,
        }
      );
    } else if (mode === "impressions") {
      chartSeries.push({
        name: "Impresiones",
        type: "line",
        yAxisIndex: 0,
        smooth: 0.35,
        showSymbol: false,
        symbol: "circle",
        symbolSize: 7,
        itemStyle: {
          color: tokens.primary,
          borderColor: tokens.surface,
          borderWidth: 2,
        },
        lineStyle: {
          width: 2.5,
          color: tokens.primary,
        },
        areaStyle: {
          color: impressionsAreaGradient,
        },
        emphasis: {
          focus: "series",
        },
        markLine: buildMarkLine(avgImpressions, tokens.primary),
        data: impressionsData,
      });
    } else {
      chartSeries.push({
        name: "Clics",
        type: "line",
        yAxisIndex: 0,
        smooth: 0.35,
        showSymbol: false,
        symbol: "circle",
        symbolSize: 7,
        itemStyle: {
          color: tokens.turquoise,
          borderColor: tokens.surface,
          borderWidth: 2,
        },
        lineStyle: {
          width: 2.5,
          color: tokens.turquoise,
        },
        areaStyle: {
          color: clicksAreaGradient,
        },
        emphasis: {
          focus: "series",
        },
        markLine: buildMarkLine(avgClicks, tokens.turquoise),
        data: clicksData,
      });
    }

    const baseYAxis = {
      type: "value" as const,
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
          type: "dashed" as const,
        },
      },
    };

    const yAxis: AuroraChartOption["yAxis"] =
      mode === "both"
        ? [
            {
              ...baseYAxis,
              name: "Impresiones",
              nameTextStyle: {
                color: tokens.textSecondary,
                fontSize: 11,
                padding: [0, 0, 4, 0],
              },
            },
            {
              ...baseYAxis,
              name: "Clics",
              nameTextStyle: {
                color: tokens.textSecondary,
                fontSize: 11,
                padding: [0, 0, 4, 0],
              },
              splitLine: { show: false },
            },
          ]
        : baseYAxis;

    return {
      grid: {
        top: mode === "both" ? 50 : 28,
        right: mode === "both" ? 18 : 16,
        bottom: 26,
        left: 12,
        containLabel: true,
      },
      legend: {
        show: mode === "both",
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
        backgroundColor: tokens.surface,
        borderColor: tokens.border,
        borderWidth: 1,
        padding: [10, 12],
        axisPointer:
          mode === "both"
            ? {
                type: "shadow",
                shadowStyle: {
                  color: isDark
                    ? "rgba(139, 124, 255, 0.08)"
                    : "rgba(102, 87, 245, 0.06)",
                },
              }
            : {
                type: "line",
                lineStyle: {
                  color: tokens.axisPointer,
                  type: "dashed",
                  width: 1,
                },
              },
        formatter: (rawParams: unknown) => {
          const items = (
            Array.isArray(rawParams) ? rawParams : [rawParams]
          ) as TooltipParamItem[];
          if (items.length === 0) {
            return "";
          }

          const dataIndex = items[0]?.dataIndex ?? 0;
          const point = orderedSeries[dataIndex];
          if (!point) {
            return "";
          }

          const formattedDate = escapeHtml(
            formatDayMonthYearShortAR(point.metric_date)
          );
          const impressionsVal = escapeHtml(formatIntegerAR(point.impressions));
          const clicksVal = escapeHtml(formatIntegerAR(point.clicks));
          const dailyCtr =
            point.impressions > 0 ? (point.clicks / point.impressions) * 100 : 0;
          const ctrVal = escapeHtml(formatPercentAR(dailyCtr));

          return `<div style="min-width:190px;">
            <div style="font-weight:600;color:${tokens.text};font-size:12px;margin-bottom:6px;">${formattedDate}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.primary};display:inline-block;"></span>
                Impresiones
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${impressionsVal}
              </span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.turquoise};display:inline-block;"></span>
                Clics
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${clicksVal}
              </span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:6px;padding-top:6px;border-top:1px solid ${tokens.border};">
              <span style="color:${tokens.textSecondary};font-size:12px;">CTR diario</span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${ctrVal}
              </span>
            </div>
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        boundaryGap: mode === "both",
        data: shortLabels,
        axisLine: {
          show: true,
          lineStyle: { color: tokens.border },
        },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.textSecondary,
          fontSize: 11,
          margin: 12,
        },
        splitLine: { show: false },
      },
      yAxis,
      series: chartSeries,
    };
  }, [avgClicks, avgImpressions, isDark, mode, orderedSeries]);

  const subtitle = hasData
    ? `Últimos ${days} días en ${scopeLabel}. Promedio: ${formatDecimalAR(avgImpressions)} impresiones/día y ${formatDecimalAR(avgClicks)} clics/día.`
    : `Últimos ${days} días en ${scopeLabel}.`;

  return (
    <ChartCard
      title="Rendimiento diario de publicidad"
      subtitle={subtitle}
      icon="activity"
      iconAccent="primary"
      empty={!hasData}
      emptyIcon="megaphone"
      emptyTitle={`Sin impresiones registradas en los últimos ${days} días`}
      emptyDescription="Cuando una campaña activa rote en las aplicaciones, la evolución diaria aparecerá acá."
      headerAction={
        <div
          role="radiogroup"
          aria-label="Serie de rendimiento publicitario"
          className="inline-flex items-center gap-1 rounded-[10px] border border-border bg-secondary/75 p-1"
        >
          {MODE_OPTIONS.map((item) => {
            const isActive = item.value === mode;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => setMode(item.value)}
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-all duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-card text-foreground shadow-[var(--aurora-shadow-xs)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      }
    >
      <EChart
        option={option}
        height={316}
        ariaLabel={`Rendimiento diario de publicidad en los últimos ${days} días para ${scopeLabel}`}
      />
    </ChartCard>
  );
}
