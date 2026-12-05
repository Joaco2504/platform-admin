"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "cn";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AdMetricsDailyPoint } from "@/modules/core/ads-types";
import {
  formatDayMonthShortAR,
  formatDecimalAR,
  formatFullDateAR,
  formatIntegerAR,
  formatPercentAR,
} from "@/modules/core/formatters";
import type { DashboardDaysRange } from "@/modules/core/types";

const emptySubscribe = () => () => {};

type AdsChartMode = "both" | "impressions" | "clicks";

const MODE_OPTIONS: { value: AdsChartMode; label: string }[] = [
  { value: "both", label: "Comparativa" },
  { value: "impressions", label: "Impresiones" },
  { value: "clicks", label: "Clics" },
];

interface TooltipEntry {
  dataKey?: string;
  value?: number | string;
  payload?: AdMetricsDailyPoint;
}

function AdsPerformanceTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0]?.payload;
  if (!point) {
    return null;
  }

  const dailyCtr =
    point.impressions > 0 ? (point.clicks / point.impressions) * 100 : 0;

  return (
    <div className="min-w-44 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1.5 font-medium text-foreground">
        {formatFullDateAR(point.metric_date)}
      </p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: "var(--chart-1)" }}
            />
            <span>Impresiones</span>
          </span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {formatIntegerAR(point.impressions)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: "var(--chart-2)" }}
            />
            <span>Clics</span>
          </span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {formatIntegerAR(point.clicks)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-1">
          <span className="text-muted-foreground">CTR diario</span>
          <span className="font-mono font-medium tabular-nums text-foreground">
            {formatPercentAR(dailyCtr)}
          </span>
        </div>
      </div>
    </div>
  );
}

interface AdsPerformanceChartProps {
  series: AdMetricsDailyPoint[];
  days: DashboardDaysRange;
  scopeLabel: string;
}

export function AdsPerformanceChart({
  series,
  days,
  scopeLabel,
}: AdsPerformanceChartProps) {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [mode, setMode] = React.useState<AdsChartMode>("both");

  const hasData = series.some(
    (point) => point.impressions > 0 || point.clicks > 0
  );

  const { chartData, avgImpressions, avgClicks } = React.useMemo(() => {
    const count = Math.max(series.length, 1);
    const impressionsSum = series.reduce((acc, point) => acc + point.impressions, 0);
    const clicksSum = series.reduce((acc, point) => acc + point.clicks, 0);
    const mapped = series.map((point) => ({
      ...point,
      shortDate: formatDayMonthShortAR(point.metric_date),
    }));

    return {
      chartData: mapped,
      avgImpressions: impressionsSum / count,
      avgClicks: clicksSum / count,
    };
  }, [series]);

  const showImpressions = mode === "both" || mode === "impressions";
  const showClicks = mode === "both" || mode === "clicks";
  const refValue = mode === "clicks" ? avgClicks : avgImpressions;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">
            Rendimiento diario de publicidad
          </CardTitle>
          <CardDescription>
            Impresiones y clics en los últimos {days} días para{" "}
            {scopeLabel.toLowerCase()}.
            {hasData ? (
              <span className="ml-1.5 font-mono text-xs tabular-nums text-foreground">
                Promedio: {formatDecimalAR(avgImpressions)} impresiones/día y{" "}
                {formatDecimalAR(avgClicks)} clics/día.
              </span>
            ) : null}
          </CardDescription>
        </div>

        <div
          role="group"
          aria-label="Serie publicitaria"
          className="inline-flex shrink-0 items-center rounded-lg border border-border bg-muted/40 p-0.5"
        >
          {MODE_OPTIONS.map((option) => {
            const isActive = option.value === mode;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setMode(option.value)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  isActive
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {hasData ? (
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            {showImpressions ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: "var(--chart-1)" }}
                />
                <span>Impresiones</span>
              </span>
            ) : null}
            {showClicks ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: "var(--chart-2)" }}
                />
                <span>Clics</span>
              </span>
            ) : null}
          </div>
        ) : null}

        {!hasData ? (
          <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Sin impresiones registradas en los últimos {days} días
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Cuando una campaña activa rote en las aplicaciones, la evolución
              diaria de <code className="font-mono">core.ad_metrics_daily</code>{" "}
              aparecerá acá.
            </p>
          </div>
        ) : !mounted ? (
          <div className="h-64 w-full animate-pulse rounded-lg bg-muted/50" />
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="adsImpressionsGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.26}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                  <linearGradient
                    id="adsClicksGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--chart-2)"
                      stopOpacity={0.24}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--chart-2)"
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--border)"
                  strokeOpacity={0.6}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="shortDate"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                />
                <Tooltip
                  cursor={{
                    stroke: "var(--border)",
                    strokeWidth: 1,
                    strokeDasharray: "3 3",
                  }}
                  content={<AdsPerformanceTooltip />}
                />
                {refValue > 0 ? (
                  <ReferenceLine
                    y={refValue}
                    stroke="var(--muted-foreground)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.65}
                  />
                ) : null}
                {showImpressions ? (
                  <Area
                    type="monotone"
                    dataKey="impressions"
                    name="impressions"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    fill="url(#adsImpressionsGradient)"
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                ) : null}
                {showClicks ? (
                  <Area
                    type="monotone"
                    dataKey="clicks"
                    name="clicks"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    fill="url(#adsClicksGradient)"
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                ) : null}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
