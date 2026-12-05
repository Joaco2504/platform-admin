"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { cn } from "cn";
import { ChartCard } from "@/components/aurora/chart-card";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import { echarts, type AuroraChartOption } from "@/lib/charts/echarts-setup";
import {
  formatDayMonthShortAR,
  formatDayMonthYearShortAR,
  formatDecimalAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import type {
  ActivitySeriesPoint,
  DashboardDaysRange,
} from "@/modules/core/types";

type ChartMode = "both" | "users" | "sessions";

const MODE_OPTIONS: { value: ChartMode; label: string }[] = [
  { value: "both", label: "Comparativa" },
  { value: "users", label: "Usuarios activos" },
  { value: "sessions", label: "Sesiones" },
];

interface TooltipParamItem {
  dataIndex?: number;
  seriesName?: string;
  value?: number;
  color?: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export interface ActivityChartProps {
  series: ActivitySeriesPoint[];
  days: DashboardDaysRange;
  scopeName: string;
}

export function ActivityChart({ series, days, scopeName }: ActivityChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [mode, setMode] = React.useState<ChartMode>("both");

  const orderedSeries = React.useMemo(
    () =>
      [...series].sort((a, b) =>
        a.activity_date.localeCompare(b.activity_date)
      ),
    [series]
  );

  const hasActivity = orderedSeries.some(
    (point) => point.active_users > 0 || point.total_sessions > 0
  );

  const { avgUsers, avgSessions } = React.useMemo(() => {
    const count = Math.max(orderedSeries.length, 1);
    const usersSum = orderedSeries.reduce(
      (acc, point) => acc + point.active_users,
      0
    );
    const sessionsSum = orderedSeries.reduce(
      (acc, point) => acc + point.total_sessions,
      0
    );
    return {
      avgUsers: usersSum / count,
      avgSessions: sessionsSum / count,
    };
  }, [orderedSeries]);

  const option = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const showUsers = mode === "both" || mode === "users";
    const showSessions = mode === "both" || mode === "sessions";
    const dates = orderedSeries.map((point) => point.activity_date);
    const shortLabels = dates.map((date) => formatDayMonthShortAR(date));
    const usersData = orderedSeries.map((point) => point.active_users);
    const sessionsData = orderedSeries.map((point) => point.total_sessions);

    const avgValue = mode === "sessions" ? avgSessions : avgUsers;
    const avgColor = mode === "sessions" ? tokens.turquoise : tokens.primary;

    const markLineConfig =
      avgValue > 0
        ? {
            silent: true,
            symbol: ["none", "none"] as [string, string],
            lineStyle: {
              type: "dashed" as const,
              width: 1.25,
              color: avgColor,
              opacity: 0.6,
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
              fontFamily:
                '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace',
              fontSize: 11,
            },
            data: [{ yAxis: avgValue }],
          }
        : undefined;

    const usersAreaGradient = new echarts.graphic.LinearGradient(0, 0, 0, 1, [
      {
        offset: 0,
        color: isDark
          ? "rgba(139, 124, 255, 0.30)"
          : "rgba(102, 87, 245, 0.24)",
      },
      {
        offset: 1,
        color: isDark
          ? "rgba(139, 124, 255, 0.01)"
          : "rgba(102, 87, 245, 0.01)",
      },
    ]);

    const sessionsAreaGradient = new echarts.graphic.LinearGradient(
      0,
      0,
      0,
      1,
      [
        {
          offset: 0,
          color: isDark
            ? "rgba(32, 217, 194, 0.25)"
            : "rgba(32, 201, 167, 0.20)",
        },
        {
          offset: 1,
          color: isDark
            ? "rgba(32, 217, 194, 0.01)"
            : "rgba(32, 201, 167, 0.01)",
        },
      ]
    );

    const chartSeries: AuroraChartOption["series"] = [];

    if (showSessions) {
      chartSeries.push({
        name: "Sesiones",
        type: "line",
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
          width: 2.25,
          color: tokens.turquoise,
        },
        areaStyle: {
          color: sessionsAreaGradient,
        },
        emphasis: {
          focus: "series",
        },
        markLine: mode === "sessions" ? markLineConfig : undefined,
        data: sessionsData,
      });
    }

    if (showUsers) {
      chartSeries.push({
        name: "Usuarios activos",
        type: "line",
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
          color: usersAreaGradient,
        },
        emphasis: {
          focus: "series",
        },
        markLine:
          mode === "users" || mode === "both" ? markLineConfig : undefined,
        data: usersData,
      });
    }

    return {
      grid: {
        top: mode === "both" ? 44 : 26,
        right: 16,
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
        axisPointer: {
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
          const isoDate = dates[dataIndex] ?? "";
          const formattedDate = escapeHtml(formatDayMonthYearShortAR(isoDate));

          const rowsHtml = items
            .map((item) => {
              const name = escapeHtml(String(item.seriesName ?? ""));
              const dotColor = escapeHtml(
                typeof item.color === "string" ? item.color : tokens.primary
              );
              const val = escapeHtml(formatIntegerAR(Number(item.value ?? 0)));
              return `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
                <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                  <span style="width:8px;height:8px;border-radius:9999px;background:${dotColor};display:inline-block;"></span>
                  ${name}
                </span>
                <span style="font-family:'JetBrains Mono Variable','JetBrains Mono',ui-monospace,monospace;font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                  ${val}
                </span>
              </div>`;
            })
            .join("");

          return `<div style="min-width:176px;">
            <div style="font-weight:600;color:${tokens.text};font-size:12px;margin-bottom:4px;">${formattedDate}</div>
            ${rowsHtml}
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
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
      yAxis: {
        type: "value",
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.textSecondary,
          fontSize: 11,
          fontFamily:
            '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace',
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: tokens.splitLine,
            type: "dashed",
          },
        },
      },
      series: chartSeries,
    };
  }, [avgSessions, avgUsers, isDark, mode, orderedSeries]);

  const subtitle = hasActivity
    ? `Últimos ${days} días en ${scopeName}. Promedio: ${formatDecimalAR(avgUsers)} usuarios/día y ${formatDecimalAR(avgSessions)} sesiones/día.`
    : `Últimos ${days} días en ${scopeName}.`;

  return (
    <ChartCard
      title="Evolución diaria de actividad"
      subtitle={subtitle}
      icon="activity"
      iconAccent="primary"
      empty={!hasActivity}
      emptyIcon="activity"
      emptyTitle={`Sin actividad registrada en los últimos ${days} días`}
      emptyDescription="Cambiá el rango de días o verificá el envío de eventos mediante core.record_activity."
      headerAction={
        <div
          role="radiogroup"
          aria-label="Serie del gráfico de actividad"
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
        ariaLabel={`Evolución diaria de actividad en los últimos ${days} días para ${scopeName}`}
      />
    </ChartCard>
  );
}
