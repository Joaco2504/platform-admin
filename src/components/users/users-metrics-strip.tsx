"use client";

import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";

interface UsersMetricsStripProps {
  totalCount: number;
  bannedCount: number;
  crossAppCount: number;
}

export function UsersMetricsStrip({
  totalCount,
  bannedCount,
  crossAppCount,
}: UsersMetricsStripProps) {
  return (
    <section
      aria-label="Indicadores de usuarios"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      <AnimatedContent distance={8} delay={0}>
        <MetricCard
          title="Perfiles encontrados"
          value={totalCount}
          icon="users"
          accent="primary"
          description="Coinciden con los filtros actuales"
          className="h-full"
        />
      </AnimatedContent>

      <AnimatedContent distance={8} delay={45}>
        <MetricCard
          title="Cuentas con baneo global"
          value={bannedCount}
          icon="ban"
          accent="error"
          description="Bloqueadas en todas las aplicaciones"
          className="h-full"
        />
      </AnimatedContent>

      <AnimatedContent distance={8} delay={90}>
        <MetricCard
          title="Usuarios en más de una aplicación"
          value={crossAppCount}
          icon="layers"
          accent="turquoise"
          description="Cuentas con membresía en 2 o más apps"
          className="h-full"
        />
      </AnimatedContent>
    </section>
  );
}
