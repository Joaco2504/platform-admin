"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { EChart } from "@/components/aurora/echart";
import { AURORA_CHART_PALETTE } from "@/lib/charts/aurora-themes";
import { echarts, type AuroraChartOption } from "@/lib/charts/echarts-setup";
import type { ActivitySeriesPoint } from "@/modules/core/types";

interface DauSparklineProps {
  points: ActivitySeriesPoint[];
}

export function DauSparkline({ points }: DauSparklineProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const recentPoints = React.useMemo(() => points.slice(-7), [points]);
  const hasValues = recentPoints.some((point) => point.active_users > 0);

  const option = React.useMemo<AuroraChartOption>(() => {
    const stroke = isDark
      ? AURORA_CHART_PALETTE.dark.primary
      : AURORA_CHART_PALETTE.light.primary;
    const gradientTop = isDark
      ? "rgba(139, 124, 255, 0.34)"
      : "rgba(102, 87, 245, 0.28)";
    const gradientBottom = isDark
      ? "rgba(139, 124, 255, 0.02)"
      : "rgba(102, 87, 245, 0.02)";

    return {
      tooltip: { show: false },
      grid: {
        top: 5,
        right: 2,
        bottom: 2,
        left: 2,
        containLabel: false,
      },
      xAxis: {
        type: "category",
        show: false,
        boundaryGap: false,
        data: recentPoints.map((point) => point.activity_date),
      },
      yAxis: {
        type: "value",
        show: false,
        min: 0,
      },
      series: [
        {
          type: "line",
          smooth: 0.4,
          showSymbol: false,
          silent: true,
          lineStyle: {
            width: 2,
            color: stroke,
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: gradientTop },
              { offset: 1, color: gradientBottom },
            ]),
          },
          data: recentPoints.map((point) => point.active_users),
        },
      ],
    };
  }, [isDark, recentPoints]);

  if (recentPoints.length < 2 || !hasValues) {
    return null;
  }

  return (
    <EChart
      option={option}
      height={44}
      ariaLabel="Tendencia de usuarios activos diarios en los últimos 7 días"
      className="w-24"
    />
  );
}
