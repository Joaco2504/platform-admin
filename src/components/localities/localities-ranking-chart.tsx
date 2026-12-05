"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { ChartCard } from "@/components/aurora/chart-card";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import type { AuroraChartOption } from "@/lib/charts/echarts-setup";
import { formatIntegerAR, formatPercentAR } from "@/modules/core/formatters";
import type { LocalitiesAnalyticsData } from "@/modules/core/types";

interface RankingBarItem {
  id: string;
  label: string;
  users: number;
  pct: number;
  active30d: number | null;
  isUnidentified: boolean;
}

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

export interface LocalitiesRankingChartProps {
  analytics: LocalitiesAnalyticsData;
  scopeLabel: string;
}

export function LocalitiesRankingChart({
  analytics,
  scopeLabel,
}: LocalitiesRankingChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const items = React.useMemo<RankingBarItem[]>(() => {
    const entries: RankingBarItem[] = analytics.localities.map((loc) => ({
      id: loc.id,
      label: loc.name,
      users: loc.registered_users,
      pct: loc.registered_pct,
      active30d: loc.active_users_30d,
      isUnidentified: false,
    }));

    if (analytics.unidentifiedUsers > 0) {
      entries.push({
        id: "__unidentified__",
        label: "Sin identificar",
        users: analytics.unidentifiedUsers,
        pct: analytics.unidentifiedPct,
        active30d: null,
        isUnidentified: true,
      });
    }

    return entries.sort((a, b) => {
      if (b.users !== a.users) return b.users - a.users;
      if (a.isUnidentified !== b.isUnidentified) {
        return a.isUnidentified ? 1 : -1;
      }
      return a.label.localeCompare(b.label, "es-AR");
    });
  }, [analytics]);

  const hasUsers = analytics.totalProfiles > 0;
  const chartHeight = Math.max(220, Math.min(480, items.length * 46 + 48));

  const option = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const monoFont =
      '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace';

    const labels = items.map((item) => item.label);
    const maxUsers = Math.max(...items.map((item) => item.users), 1);
    const topRegisteredId =
      items.find((item) => !item.isUnidentified)?.id ?? null;

    const barData = items.map((item) => {
      const color = item.isUnidentified
        ? tokens.amber
        : item.id === topRegisteredId
          ? tokens.primary
          : tokens.turquoise;

      return {
        value: item.users,
        itemStyle: {
          color,
          borderRadius: [0, 8, 8, 0],
        },
      };
    });

    return {
      grid: {
        top: 12,
        right: 112,
        bottom: 24,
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
          const list = (
            Array.isArray(rawParams) ? rawParams : [rawParams]
          ) as TooltipParamItem[];
          const idx = list[0]?.dataIndex ?? 0;
          const entry = items[idx];
          if (!entry) return "";

          const title = escapeHtml(entry.label);
          const usersFormatted = escapeHtml(formatIntegerAR(entry.users));
          const pctFormatted = escapeHtml(formatPercentAR(entry.pct));
          const dotColor = entry.isUnidentified
            ? tokens.amber
            : entry.id === topRegisteredId
              ? tokens.primary
              : tokens.turquoise;

          const activeRow =
            entry.active30d !== null
              ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px;">
                  <span style="color:${tokens.textSecondary};font-size:12px;">Activos (30d)</span>
                  <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                    ${escapeHtml(formatIntegerAR(entry.active30d))}
                  </span>
                </div>`
              : `<div style="margin-top:6px;padding-top:6px;border-top:1px solid ${tokens.border};color:${tokens.textSecondary};font-size:11px;">
                  Perfiles con default_locality_id vacío
                </div>`;

          return `<div style="min-width:190px;">
            <div style="display:flex;align-items:center;gap:6px;font-weight:600;color:${tokens.text};font-size:12px;margin-bottom:6px;">
              <span style="width:8px;height:8px;border-radius:9999px;background:${dotColor};display:inline-block;"></span>
              ${title}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
              <span style="color:${tokens.textSecondary};font-size:12px;">Usuarios</span>
              <span style="font-family:${monoFont};font-weight:600;font-variant-numeric:tabular-nums;color:${tokens.text};font-size:12px;">
                ${usersFormatted} (${pctFormatted})
              </span>
            </div>
            ${activeRow}
          </div>`;
        },
      },
      xAxis: {
        type: "value",
        minInterval: 1,
        max: Math.ceil(maxUsers * 1.15),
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
          margin: 12,
          width: 140,
          overflow: "truncate",
        },
      },
      series: [
        {
          name: "Usuarios registrados",
          type: "bar",
          barMaxWidth: 26,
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
              const entry = items[params.dataIndex ?? 0];
              if (!entry) return "";
              return `${formatIntegerAR(entry.users)} (${formatPercentAR(entry.pct)})`;
            },
          },
        },
      ],
    };
  }, [isDark, items]);

  return (
    <ChartCard
      title="Ranking territorial de usuarios"
      subtitle={`Distribución de ${formatIntegerAR(analytics.totalProfiles)} ${analytics.totalProfiles === 1 ? "perfil" : "perfiles"} para ${scopeLabel}.`}
      icon="localities"
      iconAccent="primary"
      empty={!hasUsers}
      emptyIcon="mapPin"
      emptyTitle="Todavía no hay usuarios registrados en este alcance"
      emptyDescription="Cuando se registren perfiles en core.profiles con localidad asignada o pendiente, el ranking aparecerá acá."
    >
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-primary"
          />
          <span>Localidad líder</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-[var(--aurora-turquoise)]"
          />
          <span>Otras localidades</span>
        </span>
        {analytics.unidentifiedUsers > 0 ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full bg-[var(--aurora-amber)]"
            />
            <span>Sin identificar</span>
          </span>
        ) : null}
      </div>

      <EChart
        option={option}
        height={chartHeight}
        ariaLabel={`Ranking territorial de usuarios para ${scopeLabel}`}
      />
    </ChartCard>
  );
}
