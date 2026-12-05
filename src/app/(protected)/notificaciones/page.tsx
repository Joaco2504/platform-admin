import { Suspense } from "react";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { PushWorkspace } from "@/components/push/push-workspace";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { getPushPageData } from "@/modules/core/push-queries";

interface NotificacionesPageProps {
  searchParams: Promise<{
    app?: string;
  }>;
}

async function NotificacionesContent({
  searchParams,
}: NotificacionesPageProps) {
  const session = await requireSuperadmin();
  const params = await searchParams;

  const dataRes = await getPushPageData(session, { appId: params.app });

  if (!dataRes.ok) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              Notificaciones
            </h1>
            <p className="text-sm text-muted-foreground">
              Envío centralizado por Firebase Cloud Messaging y auditoría en{" "}
              <code className="font-mono text-xs">core.push_logs</code>.
            </p>
          </div>
          <RefreshButton label="Reintentar" />
        </div>

        <ErrorState
          title="No se pudo cargar el módulo de notificaciones"
          description={dataRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      </div>
    );
  }

  return <PushWorkspace data={dataRes.data} />;
}

export default function NotificacionesPage({
  searchParams,
}: NotificacionesPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-8 w-44 animate-pulse rounded-lg bg-secondary" />
              <div className="h-4 w-96 animate-pulse rounded-md bg-secondary/70" />
            </div>
            <div className="h-10 w-28 animate-pulse rounded-xl bg-secondary" />
          </div>
          <LoadingState variant="cards" rows={4} />
          <LoadingState variant="skeleton" />
          <LoadingState variant="table" rows={6} />
        </div>
      }
    >
      <NotificacionesContent searchParams={searchParams} />
    </Suspense>
  );
}
