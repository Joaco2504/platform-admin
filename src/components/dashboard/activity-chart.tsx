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
import {
  formatDayMonthShortAR,
  formatDecimalAR,
  formatFullDateAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import type {
  ActivitySeriesPoint,
  DashboardDaysRange,
} from "@/modules/core/types";

const emptySubscribe = () => () => {};

type ChartMode = "both" | "users" | "sessions";

const MODE_OPTIONS: { value: ChartMode; label: string }[] = [
  { value: "both", label: "Comparativa" },
  { value: "users", label: "Usuarios activos" },
  { value: "sessions", label: "Sesiones" },
];

interface TooltipEntry {
  dataKey?: string;
  value?: number | string;
  color?: string;
  payload?: ActivitySeriesPoint;
}

function ActivityTooltip({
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

  return (
    <div className="min-w-44 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1.5 font-medium text-foreground">
        {formatFullDateAR(point.activity_date)}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => {
          const isUsers = entry.dataKey === "active_users";
          return (
            <div
              key={entry.dataKey}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor: isUsers
                      ? "var(--chart-1)"
                      : "var(--chart-2)",
                  }}
                />
                <span>{isUsers ? "Usuarios activos" : "Sesiones"}</span>
              </span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {formatIntegerAR(Number(entry.value ?? 0))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ActivityChartProps {
  series: ActivitySeriesPoint[];
  days: DashboardDaysRange;
  scopeName: string;
}

export function ActivityChart({ series, days, scopeName }: ActivityChartProps) {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [mode, setMode] = React.useState<ChartMode>("both");

  const hasActivity = series.some(
    (point) => point.active_users > 0 || point.total_sessions > 0
  );

  const { chartData, avgUsers, avgSessions } = React.useMemo(() => {
    const count = Math.max(series.length, 1);
    const usersSum = series.reduce((acc, point) => acc + point.active_users, 0);
    const sessionsSum = series.reduce((acc, point) => acc + point.total_sessions, 0);
    const mapped = series.map((point) => ({
      ...point,
      shortDate: formatDayMonthShortAR(point.activity_date),
    }));

    return {
      chartData: mapped,
      avgUsers: usersSum / count,
      avgSessions: sessionsSum / count,
    };
  }, [series]);

  const refAvgValue = mode === "sessions" ? avgSessions : avgUsers;
  const refAvgLabel =
    mode === "sessions"
      ? `Prom. ${formatDecimalAR(avgSessions)}`
      : `Prom. ${formatDecimalAR(avgUsers)}`;

  const showUsers = mode === "both" || mode === "users";
  const showSessions = mode === "both" || mode === "sessions";

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">
            Evolución diaria de actividad
          </CardTitle>
          <CardDescription>
            Últimos {days} días en {scopeName.toLowerCase()}.
            {hasActivity ? (
              <span className="ml-1.5 font-mono text-xs tabular-nums text-foreground">
                Promedio: {formatDecimalAR(avgUsers)} usuarios/día y{" "}
                {formatDecimalAR(avgSessions)} sesiones/día.
              </span>
            ) : null}
          </CardDescription>
        </div>

        <div
          role="group"
          aria-label="Serie del gráfico"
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
        {hasActivity ? (
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            {showUsers ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: "var(--chart-1)" }}
                />
                <span>Usuarios activos</span>
              </span>
            ) : null}
            {showSessions ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: "var(--chart-2)" }}
                />
                <span>Sesiones</span>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0 w-4 border-t border-dashed border-muted-foreground" />
              <span className="tabular-nums">
                Promedio diario ({refAvgLabel})
              </span>
            </span>
          </div>
        ) : null}

        {!hasActivity ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Sin actividad registrada en los últimos {days} días
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Cambiá el rango de días o verificá el envío de eventos mediante{" "}
              <code className="font-mono">core.record_activity</code>.
            </p>
          </div>
        ) : !mounted ? (
          <div className="h-72 w-full animate-pulse rounded-lg bg-muted/50" />
        ) : (
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="activityUsersGradient"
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
                    id="activitySessionsGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--chart-2)"
                      stopOpacity={0.22}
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
                  content={<ActivityTooltip />}
                />
                {refAvgValue > 0 ? (
                  <ReferenceLine
                    y={refAvgValue}
                    stroke="var(--muted-foreground)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.65}
                  />
                ) : null}
                {showSessions ? (
                  <Area
                    type="monotone"
                    dataKey="total_sessions"
                    name="total_sessions"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    fill="url(#activitySessionsGradient)"
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                ) : null}
                {showUsers ? (
                  <Area
                    type="monotone"
                    dataKey="active_users"
                    name="active_users"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    fill="url(#activityUsersGradient)"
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
