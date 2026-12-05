import { Suspense } from "react";
import Link from "next/link";
import { AppIcon } from "@/components/aurora/app-icon";
import { ApplicationBadge } from "@/components/aurora/application-badge";
import { AuroraButton } from "@/components/aurora/button";
import { EmptyState } from "@/components/aurora/empty-state";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { UserDetailManager } from "@/components/users/user-detail-manager";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  formatDateTimeAR,
  formatFullDateAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import { getUserDetail } from "@/modules/core/users-queries";

interface UserDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ app?: string }>;
}

function UserDetailFallback() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div className="h-9 w-36 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
        <div className="h-9 w-28 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
      </div>
      <div className="h-44 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <div className="h-64 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <LoadingState variant="table" rows={5} label="Cargando ficha del usuario" />
    </div>
  );
}

async function UserDetailContent({
  params,
  searchParams,
}: UserDetailPageProps) {
  const session = await requireSuperadmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const detailRes = await getUserDetail(session, id);

  const backHref =
    query.app && query.app !== "all"
      ? `/usuarios?app=${encodeURIComponent(query.app)}`
      : "/usuarios";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref}>
          <AuroraButton variant="tertiary" size="md" leftIcon="chevronLeft">
            Volver a usuarios
          </AuroraButton>
        </Link>

        <RefreshButton label="Actualizar" />
      </div>

      {!detailRes.ok ? (
        <ErrorState
          title="No se pudo cargar la ficha del usuario"
          description={detailRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      ) : !detailRes.data ? (
        <EmptyState
          icon="user"
          title="Usuario no encontrado"
          description="No existe ningún perfil en core.profiles con el identificador indicado."
          action={
            <Link href={backHref}>
              <AuroraButton variant="secondary" size="sm" leftIcon="chevronLeft">
                Volver a usuarios
              </AuroraButton>
            </Link>
          }
        />
      ) : (
        <>
          <UserDetailManager
            profile={detailRes.data.profile}
            availableApps={detailRes.data.availableApps}
            currentAdminUserId={session.userId}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Actividad reciente (últimos 15 registros) */}
            <section
              aria-label="Actividad diaria reciente"
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-xs)] lg:col-span-2"
            >
              <header className="flex items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary">
                    <AppIcon name="activity" size="sm" />
                  </span>
                  <div className="space-y-0.5">
                    <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                      Actividad reciente
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Últimos 15 registros en{" "}
                      <code className="font-mono">core.user_activity_daily</code>.
                    </p>
                  </div>
                </div>
              </header>

              <div className="flex-1 p-5">
                {detailRes.data.recentActivity.length === 0 ? (
                  <EmptyState
                    compact
                    icon="activity"
                    title="Sin actividad registrada"
                    description="Todavía no hay registros diarios para este usuario."
                  />
                ) : (
                  <div className="w-full overflow-x-auto rounded-xl border border-border">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-border bg-secondary/55 text-muted-foreground">
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Fecha
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Aplicación
                          </th>
                          <th
                            scope="col"
                            className="px-3.5 py-2.5 text-right font-semibold"
                          >
                            Sesiones
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Versión
                          </th>
                          <th scope="col" className="px-3.5 py-2.5 font-semibold">
                            Localidad
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/80">
                        {detailRes.data.recentActivity.map((item, idx) => (
                          <tr
                            key={`${item.activity_date}-${item.app_id}-${idx}`}
                            className="transition-colors hover:bg-secondary/40"
                          >
                            <td className="px-3.5 py-2.5 font-mono whitespace-nowrap text-foreground tabular-nums">
                              {formatFullDateAR(item.activity_date)}
                            </td>
                            <td className="px-3.5 py-2.5">
                              <ApplicationBadge
                                appId={item.app_id}
                                name={item.app_name}
                              />
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-foreground tabular-nums">
                              {formatIntegerAR(item.sessions_count)}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono text-muted-foreground">
                              {item.app_version
                                ? item.app_version
                                : "Sin versión"}
                            </td>
                            <td className="px-3.5 py-2.5 text-muted-foreground">
                              {item.locality_name || "Sin localidad"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* Dispositivos registrados (sin tokens crudos) */}
            <section
              aria-label="Dispositivos registrados"
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]"
            >
              <header className="flex items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]">
                    <AppIcon name="app" size="sm" />
                  </span>
                  <div className="space-y-0.5">
                    <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                      Dispositivos registrados
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Resumen en{" "}
                      <code className="font-mono">core.device_tokens</code> sin
                      exponer tokens FCM.
                    </p>
                  </div>
                </div>

                <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                  {formatIntegerAR(detailRes.data.totalDeviceTokens)}
                </span>
              </header>

              <div className="flex-1 p-5">
                {detailRes.data.deviceSummaries.length === 0 ? (
                  <EmptyState
                    compact
                    icon="app"
                    title="Sin dispositivos registrados"
                    description="Este usuario no tiene tokens activos para notificaciones push."
                  />
                ) : (
                  <ul className="divide-y divide-border/80 overflow-hidden rounded-xl border border-border">
                    {detailRes.data.deviceSummaries.map((device) => (
                      <li
                        key={`${device.app_id}-${device.platform}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-3 text-xs"
                      >
                        <div className="min-w-0 space-y-1">
                          <ApplicationBadge
                            appId={device.app_id}
                            name={device.app_name}
                          />
                          <p className="text-muted-foreground">
                            Plataforma:{" "}
                            <span className="font-mono font-semibold text-foreground">
                              {device.platform}
                            </span>
                          </p>
                          {device.last_updated_at ? (
                            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              Actualizado:{" "}
                              {formatDateTimeAR(device.last_updated_at)}
                            </p>
                          ) : null}
                        </div>

                        <span className="shrink-0 rounded-full border border-border bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground tabular-nums">
                          {formatIntegerAR(device.tokens_count)}{" "}
                          {device.tokens_count === 1 ? "token" : "tokens"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default function UserDetailPage({
  params,
  searchParams,
}: UserDetailPageProps) {
  return (
    <Suspense fallback={<UserDetailFallback />}>
      <UserDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
