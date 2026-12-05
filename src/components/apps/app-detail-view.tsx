"use client";

import * as React from "react";
import Link from "next/link";
import { AppFormDialog } from "@/components/apps/app-form-dialog";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { EmptyState } from "@/components/aurora/empty-state";
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { PlanBadge } from "@/components/aurora/plan-badge";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { RefreshButton } from "@/components/core/refresh-button";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import {
  formatDateAR,
  formatDateTimeAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import type { AppStatus, CoreAppDetailData } from "@/modules/core/types";

function renderAppStatus(status: AppStatus) {
  if (status === "active") {
    return <StatusBadge tone="success" label="Activa" />;
  }
  if (status === "maintenance") {
    return <StatusBadge tone="warning" label="En mantenimiento" />;
  }
  return <StatusBadge tone="error" label="Desactivada" />;
}

function formatPct(part: number, total: number): string {
  if (total <= 0) return "0,0%";
  return `${new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format((part / total) * 100)}%`;
}

export function AppDetailView({ detail }: { detail: CoreAppDetailData }) {
  const { app, metrics, activitySeries30d } = detail;
  const [editOpen, setEditOpen] = React.useState(false);
  const [copiedConfig, setCopiedConfig] = React.useState(false);

  const formattedConfig = React.useMemo(
    () => JSON.stringify(app.config ?? {}, null, 2),
    [app.config]
  );

  function handleCopyConfig() {
    navigator.clipboard
      .writeText(formattedConfig)
      .then(() => {
        setCopiedConfig(true);
        notifySuccess("Configuración JSON copiada.");
        setTimeout(() => setCopiedConfig(false), 2000);
      })
      .catch(() => {
        notifyError("No se pudo copiar el JSON al portapapeles.");
      });
  }

  const encodedId = encodeURIComponent(app.id);
  const totalMemberships = app.memberships.total;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Navegación superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/aplicaciones">
          <AuroraButton variant="tertiary" size="md" leftIcon="chevronLeft">
            Volver a aplicaciones
          </AuroraButton>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton label="Actualizar" />
          <AuroraButton
            variant="primary"
            size="md"
            leftIcon="edit"
            onClick={() => setEditOpen(true)}
          >
            Editar
          </AuroraButton>
        </div>
      </div>

      {/* Tarjeta principal de identidad y accesos rápidos */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-sm)]">
        <div
          className="flex flex-col gap-4 border-b border-border/80 px-6 py-5 lg:flex-row lg:items-center lg:justify-between"
          style={{
            backgroundImage:
              "linear-gradient(90deg, color-mix(in srgb, var(--aurora-primary) 7%, var(--card)), var(--card))",
          }}
        >
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--aurora-primary)_16%,transparent)] text-primary">
              <AppIcon name="app" size="lg" />
            </span>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
                  {app.name}
                </h1>
                {renderAppStatus(app.status)}
              </div>
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-muted-foreground">
                <span>{app.id}</span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span>min_version: {app.min_version}</span>
                {app.schema_name ? (
                  <>
                    <span aria-hidden="true" className="text-border">
                      ·
                    </span>
                    <span>esquema: {app.schema_name}</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/?app=${encodedId}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-[var(--aurora-shadow-xs)] transition-colors hover:border-primary/40 hover:bg-secondary"
            >
              <AppIcon name="dashboard" size="xs" className="text-primary" />
              <span>Ver en Resumen</span>
            </Link>
            <Link
              href={`/usuarios?app=${encodedId}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-[var(--aurora-shadow-xs)] transition-colors hover:border-primary/40 hover:bg-secondary"
            >
              <AppIcon name="users" size="xs" className="text-primary" />
              <span>Ver usuarios</span>
            </Link>
            <Link
              href={`/publicidad?app=${encodedId}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-[var(--aurora-shadow-xs)] transition-colors hover:border-primary/40 hover:bg-secondary"
            >
              <AppIcon name="ads" size="xs" className="text-primary" />
              <span>Ver publicidad</span>
            </Link>
          </div>
        </div>

        <dl className="grid grid-cols-1 divide-y divide-border/80 text-xs sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="px-6 py-4">
            <dt className="text-muted-foreground">Paquete Android</dt>
            <dd className="mt-1 truncate font-mono font-semibold text-foreground">
              {app.package_name || "Sin paquete definido"}
            </dd>
          </div>
          <div className="px-6 py-4">
            <dt className="text-muted-foreground">Versión mínima</dt>
            <dd className="mt-1 font-mono font-semibold text-foreground tabular-nums">
              {app.min_version}
            </dd>
          </div>
          <div className="px-6 py-4">
            <dt className="text-muted-foreground">Fecha de creación</dt>
            <dd className="mt-1 font-mono font-semibold text-foreground tabular-nums">
              {formatDateAR(app.created_at)}
            </dd>
          </div>
          <div className="px-6 py-4">
            <dt className="text-muted-foreground">Última actualización</dt>
            <dd className="mt-1 font-mono font-semibold text-foreground tabular-nums">
              {formatDateTimeAR(app.updated_at)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Indicadores clave reales de la aplicación */}
      <section
        aria-label="Métricas operativas de la aplicación"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <AnimatedContent distance={8} delay={0}>
          <MetricCard
            title="Activos última hora"
            value={metrics.active_last_1h}
            icon="clock"
            accent="info"
            description="Ventana móvil de 60 min"
            className="h-full"
          />
        </AnimatedContent>
        <AnimatedContent distance={8} delay={35}>
          <MetricCard
            title="Activos hoy (DAU)"
            value={metrics.dau}
            icon="activity"
            accent="primary"
            description="Usuarios únicos hoy"
            className="h-full"
          />
        </AnimatedContent>
        <AnimatedContent distance={8} delay={70}>
          <MetricCard
            title="Activos 7 días (WAU)"
            value={metrics.wau}
            icon="calendar"
            accent="turquoise"
            description="Últimos 7 días"
            className="h-full"
          />
        </AnimatedContent>
        <AnimatedContent distance={8} delay={105}>
          <MetricCard
            title="Activos 30 días (MAU)"
            value={metrics.mau}
            icon="users"
            accent="primary"
            description="Últimos 30 días"
            className="h-full"
          />
        </AnimatedContent>
        <AnimatedContent
          distance={8}
          delay={140}
          className="sm:col-span-2 lg:col-span-1"
        >
          <MetricCard
            title="Usuarios registrados"
            value={app.registered_users}
            icon="layers"
            accent="amber"
            description="En core.app_memberships"
            className="h-full"
          />
        </AnimatedContent>
      </section>

      {/* Gráfico de actividad diaria (30 días) en Apache ECharts */}
      <ActivityChart
        series={activitySeries30d}
        days={30}
        scopeName={app.name}
      />

      {/* Bloques de detalle técnico */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Distribución real de membresías */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]">
          <header className="flex items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]">
                <AppIcon name="users" size="sm" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Distribución de membresías
                </h2>
                <p className="text-xs text-muted-foreground">
                  Conteo real por plan y estado en{" "}
                  <code className="font-mono">core.app_memberships</code>.
                </p>
              </div>
            </div>
            <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
              {formatIntegerAR(totalMemberships)}
            </span>
          </header>

          <div className="flex-1 space-y-5 p-5">
            {totalMemberships === 0 ? (
              <EmptyState
                compact
                icon="users"
                title="Sin membresías en esta aplicación"
                description="Cuando los usuarios ingresen o se asignen membresías, verás el desglose acá."
              />
            ) : (
              <>
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Por plan
                  </p>
                  <ul className="divide-y divide-border/75 rounded-xl border border-border">
                    {(["free", "no_ads", "premium"] as const).map((tier) => {
                      const count = app.memberships.byPlan[tier];
                      return (
                        <li
                          key={tier}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <PlanBadge tier={tier} />
                          <span className="font-mono tabular-nums">
                            <strong className="text-foreground">
                              {formatIntegerAR(count)}
                            </strong>
                            <span className="ml-2 text-muted-foreground">
                              {formatPct(count, totalMemberships)}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Por estado
                  </p>
                  <ul className="divide-y divide-border/75 rounded-xl border border-border">
                    <li className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <StatusBadge tone="success" label="Activa" />
                      <span className="font-mono tabular-nums">
                        <strong className="text-foreground">
                          {formatIntegerAR(app.memberships.byStatus.active)}
                        </strong>
                        <span className="ml-2 text-muted-foreground">
                          {formatPct(
                            app.memberships.byStatus.active,
                            totalMemberships
                          )}
                        </span>
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <StatusBadge tone="warning" label="Pendiente" />
                      <span className="font-mono tabular-nums">
                        <strong className="text-foreground">
                          {formatIntegerAR(
                            app.memberships.byStatus.pending_verification
                          )}
                        </strong>
                        <span className="ml-2 text-muted-foreground">
                          {formatPct(
                            app.memberships.byStatus.pending_verification,
                            totalMemberships
                          )}
                        </span>
                      </span>
                    </li>
                    <li className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <StatusBadge tone="error" label="Suspendida" />
                      <span className="font-mono tabular-nums">
                        <strong className="text-foreground">
                          {formatIntegerAR(app.memberships.byStatus.suspended)}
                        </strong>
                        <span className="ml-2 text-muted-foreground">
                          {formatPct(
                            app.memberships.byStatus.suspended,
                            totalMemberships
                          )}
                        </span>
                      </span>
                    </li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Configuración JSON y mensaje de mantenimiento */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]">
          <header className="flex items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary">
                <AppIcon name="terminal" size="sm" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Configuración y mantenimiento
                </h2>
                <p className="text-xs text-muted-foreground">
                  Objeto <code className="font-mono">config</code> publicado en{" "}
                  <code className="font-mono">core.apps</code>.
                </p>
              </div>
            </div>

            <AuroraButton
              variant="secondary"
              size="sm"
              leftIcon={copiedConfig ? "check" : "copy"}
              state={copiedConfig ? "success" : "idle"}
              successText="Copiado"
              onClick={handleCopyConfig}
            >
              Copiar JSON
            </AuroraButton>
          </header>

          <div className="flex-1 space-y-4 p-5">
            {app.maintenance_message ? (
              <div className="rounded-xl border border-[color-mix(in_srgb,var(--aurora-warning)_38%,var(--border))] bg-[color-mix(in_srgb,var(--aurora-warning)_12%,var(--card))] p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#8C4E04] dark:text-[#FFC06B]">
                  <AppIcon name="maintenance" size="xs" />
                  <span>Mensaje de mantenimiento configurado</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-foreground">
                  {app.maintenance_message}
                </p>
              </div>
            ) : null}

            <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-secondary/50 p-4 font-mono text-xs leading-relaxed text-foreground">
              {formattedConfig}
            </pre>
          </div>
        </section>
      </div>

      <AppFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editingApp={app}
      />
    </div>
  );
}
