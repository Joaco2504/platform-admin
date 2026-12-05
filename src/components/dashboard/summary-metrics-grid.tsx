"use client";

import * as React from "react";
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { DauSparkline } from "@/components/dashboard/dau-sparkline";
import type {
  ActivitySeriesPoint,
  DashboardMetrics,
} from "@/modules/core/types";

interface SummaryMetricsGridProps {
  metrics: DashboardMetrics;
  series: ActivitySeriesPoint[];
}

export function SummaryMetricsGrid({
  metrics,
  series,
}: SummaryMetricsGridProps) {
  const { dauDeltaPct, sparklinePoints } = React.useMemo(() => {
    const ordered = [...series].sort((a, b) =>
      a.activity_date.localeCompare(b.activity_date)
    );
    const latest = ordered[ordered.length - 1];
    const previous = ordered[ordered.length - 2];

    const computedDelta =
      latest && previous && previous.active_users > 0
        ? ((latest.active_users - previous.active_users) /
            previous.active_users) *
          100
        : null;

    return {
      dauDeltaPct: computedDelta,
      sparklinePoints: ordered.slice(-7),
    };
  }, [series]);

  return (
    <section aria-label="Métricas principales de uso" className="space-y-4">
      {/* Fila superior: 4 indicadores de actividad */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatedContent distance={8} delay={0}>
          <MetricCard
            title="Activos última hora"
            value={metrics.active_last_1h}
            icon="clock"
            accent="info"
            description="Ventana móvil de 60 minutos"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent distance={8} delay={40}>
          <MetricCard
            title="Activos hoy (DAU)"
            value={metrics.dau}
            icon="activity"
            accent="primary"
            deltaPct={dauDeltaPct}
            deltaLabel={dauDeltaPct !== null ? "vs. ayer" : undefined}
            description={
              dauDeltaPct === null ? "Usuarios únicos en el día" : undefined
            }
            sparkline={<DauSparkline points={sparklinePoints} />}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent distance={8} delay={80}>
          <MetricCard
            title="Activos 7 días (WAU)"
            value={metrics.wau}
            icon="calendar"
            accent="turquoise"
            description="Usuarios únicos en los últimos 7 días"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent distance={8} delay={120}>
          <MetricCard
            title="Activos 30 días (MAU)"
            value={metrics.mau}
            icon="users"
            accent="primary"
            description="Usuarios únicos en los últimos 30 días"
            className="h-full"
          />
        </AnimatedContent>
      </div>

      {/* Fila inferior equilibrada: 3 indicadores de retención y uso multi-aplicación */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatedContent distance={8} delay={150}>
          <MetricCard
            title="Adherencia DAU/MAU"
            value={metrics.stickiness_pct}
            decimals={1}
            suffix="%"
            icon="trendUp"
            accent="turquoise"
            description="Relación entre activos diarios y mensuales"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent distance={8} delay={185}>
          <MetricCard
            title="Retención a 7 días"
            value={metrics.retention_7d_pct}
            decimals={1}
            suffix="%"
            icon="shield"
            accent="success"
            description="Usuarios registrados hace 7 días que volvieron hoy"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent
          distance={8}
          delay={220}
          className="sm:col-span-2 lg:col-span-1"
        >
          <MetricCard
            title="Usuarios en más de una aplicación"
            value={metrics.cross_app_users}
            icon="layers"
            accent="amber"
            description="Cuentas activas en dos o más aplicaciones del sistema"
            className="h-full"
          />
        </AnimatedContent>
      </div>
    </section>
  );
}
