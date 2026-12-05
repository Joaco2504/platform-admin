"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { ChartCard } from "@/components/aurora/chart-card";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import type { AuroraChartOption } from "@/lib/charts/echarts-setup";
import { formatDateTimeAR, formatIntegerAR } from "@/modules/core/formatters";
import type { PushDeliveryChartPoint } from "@/modules/core/push-types";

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

export interface PushDeliveryChartProps {
  points: PushDeliveryChartPoint[];
}

export function PushDeliveryChart({ points }: PushDeliveryChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const chartOption = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const monoFont =
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

    const categories = points.map((point) => point.label);
    const deliveredData = points.map((point) => point.sent_count);
    const failedData = points.map((point) => point.failed_count);

    return {
      grid: {
        top: 42,
        right: 16,
        bottom: 44,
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
          const point = points[idx];
          if (!point) return "";

          const prunedRow =
            point.pruned_tokens > 0
              ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
                  <span style="color:${tokens.textSecondary};font-size:12px;">Depurados</span>
                  <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.amber};font-size:12px;">
                    ${escapeHtml(formatIntegerAR(point.pruned_tokens))}
                  </span>
                </div>`
              : "";

          return `<div style="min-width:210px;max-width:280px;">
            <div style="font-weight:600;color:${tokens.text};font-size:12px;margin-bottom:2px;white-space:normal;">
              ${escapeHtml(point.title)}
            </div>
            <div style="color:${tokens.textSecondary};font-size:11px;margin-bottom:8px;">
              ${escapeHtml(point.app_label)} · ${escapeHtml(formatDateTimeAR(point.created_at))}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.turquoise};display:inline-block;"></span>
                Entregados
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.sent_count))}
              </span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
              <span style="display:inline-flex;align-items:center;gap:6px;color:${tokens.textSecondary};font-size:12px;">
                <span style="width:8px;height:8px;border-radius:9999px;background:${tokens.error};display:inline-block;"></span>
                Fallidos
              </span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.failed_count))}
              </span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;padding-top:4px;border-top:1px solid ${tokens.border};">
              <span style="color:${tokens.textSecondary};font-size:12px;">Objetivo</span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${escapeHtml(formatIntegerAR(point.targeted_tokens))}
              </span>
            </div>
            ${prunedRow}
          </div>`;
        },
      },
      xAxis: {
        type: "category",
        data: categories,
        axisLine: {
          show: true,
          lineStyle: { color: tokens.border },
        },
        axisTick: { show: false },
        axisLabel: {
          color: tokens.textSecondary,
          fontSize: 11,
          lineHeight: 14,
          margin: 10,
          interval: 0,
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
          name: "Entregados",
          type: "bar",
          stack: "deliveries",
          barMaxWidth: 28,
          itemStyle: {
            color: tokens.turquoise,
            borderRadius: [4, 4, 0, 0],
          },
          emphasis: { focus: "series" },
          data: deliveredData,
        },
        {
          name: "Fallidos",
          type: "bar",
          stack: "deliveries",
          barMaxWidth: 28,
          itemStyle: {
            color: tokens.error,
            borderRadius: [4, 4, 0, 0],
          },
          emphasis: { focus: "series" },
          data: failedData,
        },
      ],
    };
  }, [isDark, points]);

  return (
    <section aria-label="Rendimiento de entregas push">
      <ChartCard
        title="Entregas en los últimos envíos"
        subtitle="Comparativa de notificaciones entregadas y fallidas en los últimos envíos reales registrados en core.push_logs."
        icon="activity"
        iconAccent="turquoise"
        empty={points.length === 0}
        emptyIcon="send"
        emptyTitle="Todavía no hay envíos reales"
        emptyDescription="Cuando ejecutes el primer envío real por Firebase Cloud Messaging, la comparativa de entregas y fallos aparecerá acá."
      >
        <EChart
          option={chartOption}
          height={280}
          ariaLabel="Comparativa de entregas exitosas y fallidas por envío push reciente"
        />
      </ChartCard>
    </section>
  );
}
