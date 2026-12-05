"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PLAN_TIER_SHORT_LABELS } from "@/modules/core/constants";
import { formatIntegerAR, formatPercentAR } from "@/modules/core/formatters";
import type { BreakdownTierItem } from "@/modules/core/types";

const emptySubscribe = () => () => {};

const TIER_COLORS: Record<string, string> = {
  premium: "var(--chart-1)",
  no_ads: "var(--chart-2)",
  free: "var(--chart-5)",
};

function DonutTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; payload?: { pct: number } }[];
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const item = payload[0];
  return (
    <div className="rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
      <p className="font-medium text-foreground">{item.name}</p>
      <p className="font-mono tabular-nums text-muted-foreground">
        {formatIntegerAR(Number(item.value ?? 0))} usuarios (
        {formatPercentAR(item.payload?.pct ?? 0)})
      </p>
    </div>
  );
}

interface PlansDonutCardProps {
  items: BreakdownTierItem[];
  days: number;
}

export function PlansDonutCard({ items, days }: PlansDonutCardProps) {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const { chartItems, total } = React.useMemo(() => {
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
        color: TIER_COLORS[row.subscription_tier] ?? "var(--chart-3)",
      })),
    };
  }, [items]);

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-baseline justify-between gap-2">
          <CardTitle className="text-base font-semibold">
            Distribución de planes
          </CardTitle>
          {total > 0 ? (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatIntegerAR(total)} total
            </span>
          ) : null}
        </div>
        <CardDescription>
          Usuarios por plan en los últimos {days} días.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        {chartItems.length === 0 || total === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
            Todavía no hay usuarios con plan registrado en este período.
          </p>
        ) : (
          <>
            <div className="relative mx-auto h-40 w-40">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartItems}
                      dataKey="users"
                      nameKey="label"
                      innerRadius={48}
                      outerRadius={70}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {chartItems.map((entry) => (
                        <Cell key={entry.tier} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<DonutTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full animate-pulse rounded-full bg-muted/60" />
              )}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-lg font-semibold tabular-nums text-foreground">
                  {formatIntegerAR(total)}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  usuarios
                </span>
              </div>
            </div>

            <ul className="space-y-2 text-xs">
              {chartItems.map((entry) => (
                <li
                  key={entry.tier}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="truncate font-medium text-foreground">
                      {entry.label}
                    </span>
                    <code className="font-mono text-[11px] text-muted-foreground">
                      {entry.tier}
                    </code>
                  </span>
                  <span className="shrink-0 font-mono tabular-nums">
                    <span className="font-semibold text-foreground">
                      {formatIntegerAR(entry.users)}
                    </span>
                    <span className="ml-1.5 text-muted-foreground">
                      {formatPercentAR(entry.pct)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
