import { Suspense } from "react";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { SyncErrorsManager } from "@/components/sync-errors/sync-errors-manager";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  parseSyncErrorSchemaFilter,
  parseSyncErrorStateFilter,
} from "@/modules/core/constants";
import { getSyncErrorsBundle } from "@/modules/core/queries";

interface SyncErrorsPageProps {
  searchParams: Promise<{
    schema?: string;
    state?: string;
  }>;
}

async function SyncErrorsContent({ searchParams }: SyncErrorsPageProps) {
  const session = await requireSuperadmin();
  const params = await searchParams;
  const schemaFilter = parseSyncErrorSchemaFilter(params.schema);
  const stateFilter = parseSyncErrorStateFilter(params.state);

  const bundleRes = await getSyncErrorsBundle(session, {
    schemaFilter,
    stateFilter,
  });

  if (!bundleRes.ok) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              Errores de sincronización
            </h1>
            <p className="text-sm text-muted-foreground">
              Monitoreo de triggers entre esquemas en{" "}
              <code className="font-mono text-xs">core.sync_errors</code>.
            </p>
          </div>
          <RefreshButton label="Reintentar" />
        </div>

        <ErrorState
          title="No se pudo cargar core.sync_errors"
          description={bundleRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      </div>
    );
  }

  return (
    <SyncErrorsManager
      errors={bundleRes.data.errors}
      stats={bundleRes.data.stats}
      currentSchema={schemaFilter}
      currentState={stateFilter}
    />
  );
}

export default function ErroresSincronizacionPage({
  searchParams,
}: SyncErrorsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-8 w-64 animate-pulse rounded-lg bg-secondary" />
              <div className="h-4 w-80 animate-pulse rounded-md bg-secondary/70" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-28 animate-pulse rounded-xl bg-secondary" />
              <div className="h-10 w-44 animate-pulse rounded-xl bg-secondary" />
            </div>
          </div>
          <LoadingState variant="cards" rows={4} />
          <LoadingState variant="table" rows={6} />
        </div>
      }
    >
      <SyncErrorsContent searchParams={searchParams} />
    </Suspense>
  );
}
