"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { ChartCard } from "@/components/aurora/chart-card";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import type { AuroraChartOption } from "@/lib/charts/echarts-setup";
import { PLAN_TIER_SHORT_LABELS } from "@/modules/core/constants";
import { formatIntegerAR } from "@/modules/core/formatters";
import type { BreakdownTierItem } from "@/modules/core/types";

function formatSharePct(value: number): string {
  return `${new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

interface PlansDonutCardProps {
  items: BreakdownTierItem[];
  days: number;
}

export function PlansDonutCard({ items, days }: PlansDonutCardProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const { chartItems, total } = React.useMemo(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    const colorMap: Record<string, string> = {
      free: tokens.info,
      no_ads: tokens.turquoise,
      premium: tokens.amber,
    };

    const sorted = [...items].sort((a, b) => b.users - a.users);
    const sum = sorted.reduce((acc, row) => acc + row.users, 0);

    return {
      total: sum,
      chartItems: sorted.map((row) => ({
        tier: row.subscription_tier,
        label:
          PLAN_TIER_SHORT_LABELS[
            row.subscription_tier as keyof typeof PLAN_TIER_SHORT_LABELS
          ] ?? row.subscription_tier,
        users: row.users,
        pct: sum > 0 ? (row.users / sum) * 100 : 0,
        color: colorMap[row.subscription_tier] ?? tokens.primary,
      })),
    };
  }, [isDark, items]);

  const option = React.useMemo<AuroraChartOption>(() => {
    const tokens = isDark
      ? AURORA_CHART_PALETTE.dark
      : AURORA_CHART_PALETTE.light;

    return {
      tooltip: {
        trigger: "item",
        backgroundColor: tokens.surface,
        borderColor: tokens.border,
        borderWidth: 1,
        padding: [8, 12],
        formatter: (rawParam: unknown) => {
          const param = rawParam as {
            name?: string;
            value?: number;
            percent?: number;
            color?: string;
          };
          const name = escapeHtml(String(param.name ?? ""));
          const color = escapeHtml(String(param.color ?? tokens.primary));
          const count = escapeHtml(formatIntegerAR(Number(param.value ?? 0)));
          const pct = escapeHtml(formatSharePct(Number(param.percent ?? 0)));

          return `<div style="min-width:150px;">
            <div style="display:flex;align-items:center;gap:6px;font-weight:600;color:${tokens.text};font-size:12px;">
              <span style="width:8px;height:8px;border-radius:9999px;background:${color};display:inline-block;"></span>
              ${name}
            </div>
            <div style="margin-top:4px;font-family:'JetBrains Mono Variable','JetBrains Mono',ui-monospace,monospace;font-size:12px;font-variant-numeric:tabular-nums;color:${tokens.textSecondary};">
              <strong style="color:${tokens.text};">${count}</strong> usuarios (${pct})
            </div>
          </div>`;
        },
      },
      series: [
        {
          name: "Planes",
          type: "pie",
          radius: ["62%", "82%"],
          center: ["50%", "50%"],
          padAngle: 3,
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: tokens.surface,
            borderWidth: 2,
          },
          label: { show: false },
          labelLine: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 4,
          },
          data: chartItems.map((entry) => ({
            value: entry.users,
            name: entry.label,
            itemStyle: {
              color: entry.color,
            },
          })),
        },
      ],
    };
  }, [chartItems, isDark]);

  const isEmpty = chartItems.length === 0 || total === 0;

  return (
    <ChartCard
      title="Distribución de planes"
      subtitle={`Usuarios por plan en los últimos ${days} días.`}
      icon="crown"
      iconAccent="amber"
      empty={isEmpty}
      emptyIcon="crown"
      emptyTitle="Sin usuarios con plan en este período"
      emptyDescription="Ampliá el rango de días o revisá el filtro de aplicación para consultar la distribución."
      headerAction={
        !isEmpty ? (
          <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
            {formatIntegerAR(total)}
          </span>
        ) : undefined
      }
      className="h-full"
    >
      <div className="flex h-full flex-col justify-between gap-4">
        <div className="relative mx-auto w-full max-w-[216px]">
          <EChart
            option={option}
            height={196}
            ariaLabel={`Distribución de planes en los últimos ${days} días`}
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatIntegerAR(total)}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              Usuarios
            </span>
          </div>
        </div>

        <ul className="space-y-2.5 border-t border-border/75 pt-3.5 text-xs">
          {chartItems.map((entry) => (
            <li
              key={entry.tier}
              className="flex items-center justify-between gap-3"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="truncate font-medium text-foreground">
                  {entry.label}
                </span>
              </span>

              <span className="flex shrink-0 items-baseline gap-2 font-mono tabular-nums">
                <span className="font-semibold text-foreground">
                  {formatIntegerAR(entry.users)}
                </span>
                <span className="w-12 text-right text-muted-foreground">
                  {formatSharePct(entry.pct)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </ChartCard>
  );
}
