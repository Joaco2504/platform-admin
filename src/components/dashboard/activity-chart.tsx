"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatFullDateAR,
  formatIntegerAR,
  formatShortDateAR,
} from "@/modules/core/formatters";
import type {
  ActivitySeriesPoint,
  DashboardDaysRange,
} from "@/modules/core/types";

const emptySubscribe = () => () => {};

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

  const hasActivity = series.some(
    (point) => point.active_users > 0 || point.total_sessions > 0
  );

  const chartData = React.useMemo(
    () =>
      series.map((point) => ({
        ...point,
        shortDate: formatShortDateAR(point.activity_date),
      })),
    [series]
  );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">
            Evolución diaria de actividad
          </CardTitle>
          <CardDescription>
            Usuarios activos y sesiones totales en los últimos {days} días para{" "}
            {scopeName.toLowerCase()}.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {!hasActivity ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Sin actividad registrada en los últimos {days} días
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Probá otro rango de días o verificá que la aplicación envíe
              eventos mediante <code className="font-mono">core.record_activity</code>.
            </p>
          </div>
        ) : !mounted ? (
          <div className="h-72 w-full animate-pulse rounded-lg bg-muted/50" />
        ) : (
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="activeUsersFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient id="totalSessionsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--chart-2)"
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--chart-2)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="shortDate"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "0.5rem",
                    color: "var(--popover-foreground)",
                    fontSize: "0.75rem",
                  }}
                  labelFormatter={(_label, payload) => {
                    const first = payload?.[0]?.payload as
                      | ActivitySeriesPoint
                      | undefined;
                    return first?.activity_date
                      ? formatFullDateAR(first.activity_date)
                      : "";
                  }}
                  formatter={(value, name) => [
                    formatIntegerAR(Number(value ?? 0)),
                    name === "active_users" ? "Usuarios activos" : "Sesiones",
                  ]}
                />
                <Legend
                  verticalAlign="top"
                  height={28}
                  formatter={(value) =>
                    value === "active_users" ? "Usuarios activos" : "Sesiones"
                  }
                  wrapperStyle={{ fontSize: "0.75rem" }}
                />
                <Area
                  type="monotone"
                  dataKey="total_sessions"
                  name="total_sessions"
                  stroke="var(--chart-2)"
                  strokeWidth={2}
                  fill="url(#totalSessionsFill)"
                  activeDot={{ r: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="active_users"
                  name="active_users"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  fill="url(#activeUsersFill)"
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
