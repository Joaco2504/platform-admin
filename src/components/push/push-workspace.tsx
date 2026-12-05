"use client";

import { ApplicationBadge } from "@/components/aurora/application-badge";
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { RefreshButton } from "@/components/core/refresh-button";
import { PushComposer } from "@/components/push/push-composer";
import { PushDeliveryChart } from "@/components/push/push-delivery-chart";
import { PushHistoryTable } from "@/components/push/push-history-table";
import { formatIntegerAR, formatPercentAR } from "@/modules/core/formatters";
import type { PushPageData } from "@/modules/core/push-types";

export interface PushWorkspaceProps {
  data: PushPageData;
}

export function PushWorkspace({ data }: PushWorkspaceProps) {
  const { metrics, apps, localities, initialAudience, logs, chartPoints } =
    data;

  const activeApp =
    data.selectedAppId !== "all"
      ? apps.find((app) => app.id === data.selectedAppId) ?? null
      : null;

  const projectsDescription =
    metrics.totalFirebaseProjects === 0
      ? "Sin proyectos Firebase registrados"
      : `${formatIntegerAR(metrics.connectedFirebaseProjects)} de ${formatIntegerAR(
          metrics.totalFirebaseProjects
        )} ${
          metrics.totalFirebaseProjects === 1
            ? "proyecto Firebase conectado"
            : "proyectos Firebase conectados"
        }`;

  const deliveryRateDescription =
    metrics.deliveryRate30dPct !== null
      ? `Tasa de entrega: ${formatPercentAR(metrics.deliveryRate30dPct)}`
      : "Sin envíos reales en los últimos 30 días";

  const dryRunsCount = logs.filter((log) => log.status === "dry_run").length;
  const campaignsDescription =
    dryRunsCount > 0
      ? `Excluye ${formatIntegerAR(dryRunsCount)} ${
          dryRunsCount === 1 ? "simulación registrada" : "simulaciones registradas"
        }`
      : "Campañas reales registradas";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* 1. Encabezado */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              Notificaciones
            </h1>
            {activeApp ? (
              <ApplicationBadge
                appId={activeApp.id}
                name={activeApp.name}
                status={activeApp.status}
              />
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            Envío centralizado por Firebase Cloud Messaging con soporte
            multi-proyecto, segmentación y depuración automática de tokens.
          </p>
        </div>

        <RefreshButton label="Actualizar" />
      </header>

      {/* 2. Cuatro indicadores superiores */}
      <section
        aria-label="Indicadores de notificaciones push"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AnimatedContent delay={0}>
          <MetricCard
            title="Dispositivos registrados"
            value={metrics.registeredDevices}
            icon="smartphone"
            accent="primary"
            description={projectsDescription}
          />
        </AnimatedContent>

        <AnimatedContent delay={0.05}>
          <MetricCard
            title="Envíos realizados"
            value={metrics.sentCampaignsCount}
            icon="send"
            accent="info"
            description={campaignsDescription}
          />
        </AnimatedContent>

        <AnimatedContent delay={0.1}>
          <MetricCard
            title="Entregas exitosas (30 días)"
            value={metrics.delivered30d}
            icon="checkCircle"
            accent="turquoise"
            description={deliveryRateDescription}
          />
        </AnimatedContent>

        <AnimatedContent delay={0.15}>
          <MetricCard
            title="Tokens depurados (30 días)"
            value={metrics.prunedTokens30d}
            icon="broom"
            accent="amber"
            description="Limpiados automáticamente tras rechazos de FCM"
          />
        </AnimatedContent>
      </section>

      {/* 3. Bloque operativo principal: compositor + audiencia en vivo */}
      <PushComposer
        key={data.selectedAppId}
        initialAppId={data.selectedAppId}
        apps={apps}
        localities={localities}
        initialAudience={initialAudience}
      />

      {/* 4. Historial operativo de envíos */}
      <PushHistoryTable logs={logs} />

      {/* 5. Gráfico compacto al final de la página */}
      <PushDeliveryChart points={chartPoints} />
    </div>
  );
}
