import { Suspense } from "react";
import { AppsManager } from "@/components/apps/apps-manager";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { getCoreAppsWithStats } from "@/modules/core/queries";

function AplicacionesFallback() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded-lg bg-secondary motion-safe:animate-pulse" />
          <div className="h-4 w-72 max-w-full rounded-md bg-secondary/80 motion-safe:animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
          <div className="h-9 w-36 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
        </div>
      </div>

      <LoadingState variant="cards" rows={4} label="Cargando aplicaciones" />
      <div className="h-16 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <LoadingState variant="cards" rows={3} label="Cargando catálogo de aplicaciones" />
    </div>
  );
}

async function AplicacionesContent() {
  const session = await requireSuperadmin();
  const appsRes = await getCoreAppsWithStats(session);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {!appsRes.ok ? (
        <ErrorState
          title="No se pudo cargar core.apps"
          description={appsRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      ) : (
        <AppsManager apps={appsRes.data} />
      )}
    </div>
  );
}

export default function AplicacionesPage() {
  return (
    <Suspense fallback={<AplicacionesFallback />}>
      <AplicacionesContent />
    </Suspense>
  );
}
