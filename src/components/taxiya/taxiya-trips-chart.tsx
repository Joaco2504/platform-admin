"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { cn } from "cn";
import { ChartCard } from "@/components/aurora/chart-card";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import type { AuroraChartOption } from "@/lib/charts/echarts-setup";
import {
  formatDayMonthShortAR,
  formatDayMonthYearShortAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import { TAXIYA_TRIPS_DAYS_OPTIONS } from "@/modules/taxiya/constants";
import type {
  TaxiyaTripsDailyPoint,
  TaxiyaTripsDaysRange,
} from "@/modules/taxiya/types";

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

export interface TaxiyaTripsChartProps {
  series: TaxiyaTripsDailyPoint[];
  tripsDays: TaxiyaTripsDaysRange;
  localityLabel: string;
  totals: {
    total: number;
    completed: number;
    cancelled: number;
  };
}

export function TaxiyaTripsChart({
  series,
  tripsDays,
  localityLabel,
  totals,
}: TaxiyaTripsChartProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const hasTrips = totals.total > 0;
  const hasOtherStatuses = series.some((point) => point.other > 0);

  function selectDays(nextDays: TaxiyaTripsDaysRange) {
    if (nextDays === tripsDays) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("days", String(nextDays));
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  const option = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const monoFont =
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

    const labels = series.map((point) =>
      formatDayMonthShortAR(point.trip_date)
    );
    const completedData = series.map((point) => point.completed);
    const cancelledData = series.map((point) => point.cancelled);
    const otherData = series.map((point) => point.other);

    const chartSeries: AuroraChartOption["series"] = [
      {
        name: "Completados",
        type: "bar",
        stack: "trips",
        barMaxWidth: 22,
        itemStyle: {
          color: tokens.turquoise,
          borderRadius: [0, 0, 0, 0],
        },
        emphasis: { focus: "series" },
        data: completedData,
      },
      {
        name: "Cancelados",
        type: "bar",
        stack: "trips",
        barMaxWidth: 22,
        itemStyle: {
          color: tokens.error,
          borderRadius: hasOtherStatuses ? [0, 0, 0, 0] : [5, 5, 0, 0],
        },
        emphasis: { focus: "series" },
        data: cancelledData,
      },
    ];

    if (hasOtherStatuses) {
      chartSeries.push({
        name: "En curso / otros",
        type: "bar",
        stack: "trips",
        barMaxWidth: 22,
        itemStyle: {
          color: tokens.primary,
          borderRadius: [5, 5, 0, 0],
        },
        emphasis: { focus: "series" },
        data: otherData,
      });
    }

    return {
      grid: {
        top: 42,
        right: 16,
        bottom: 26,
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
          const point = series[idx];
          if (!point) return "";

          const formattedDate = escapeHtml(
            formatDayMonthYearShortAR(point.trip_date)
          );

          const otherRow =
            point.other > 0
              ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
                  <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                    <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.primary};display:inline-block;"></span>
                    En curso / otros
                  </span>
                  <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                    ${escapeHtml(formatIntegerAR(point.other))}
                  </span>
                </div>`
              : "";

          return `<div style="min-width:186px;">
            <div style="font-weight:600;color:${tokens.text};font-size:12px;margin-bottom:6px;">${formattedDate}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.turquoise};display:inline-block;"></span>
                Completados
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.completed))}
              </span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.error};display:inline-block;"></span>
                Cancelados
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.cancelled))}
              </span>
            </div>
            ${otherRow}
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:6px;padding-top:6px;border-top:1px solid ${tokens.border};">
              <span style="color:${tokens.textSecondary};font-size:12px;">Total diario</span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.total))}
              </span>
            </div>
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        data: labels,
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
      series: chartSeries,
    };
  }, [hasOtherStatuses, isDark, series]);

  const subtitle = hasTrips
    ? `Últimos ${tripsDays} días en ${localityLabel}: ${formatIntegerAR(totals.completed)} completados y ${formatIntegerAR(totals.cancelled)} cancelados (${formatIntegerAR(totals.total)} en total).`
    : `Últimos ${tripsDays} días en ${localityLabel}.`;

  return (
    <ChartCard
      title="Viajes diarios en TaxiYa"
      subtitle={subtitle}
      icon="route"
      iconAccent="primary"
      empty={!hasTrips}
      emptyIcon="taxi"
      emptyTitle={`Sin viajes registrados en los últimos ${tripsDays} días`}
      emptyDescription="Cuando se soliciten recorridos en TaxiYa dentro de este alcance, la evolución diaria aparecerá acá."
      headerAction={
        <div
          role="radiogroup"
          aria-label="Rango de días para viajes"
          className="inline-flex items-center gap-1 rounded-[10px] border border-border bg-secondary/75 p-1"
        >
          {TAXIYA_TRIPS_DAYS_OPTIONS.map((item) => {
            const isActive = item.value === tripsDays;
            return (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={isActive}
                disabled={isPending}
                onClick={() => selectDays(item.value)}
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
        height={240}
        ariaLabel={`Evolución diaria de viajes de TaxiYa en los últimos ${tripsDays} días para ${localityLabel}`}
      />
    </ChartCard>
  );
}
