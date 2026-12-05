import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { SyncErrorsManager } from "@/components/sync-errors/sync-errors-manager";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { parseSyncErrorSchemaFilter } from "@/modules/core/constants";
import { getSyncErrors } from "@/modules/core/queries";

interface SyncErrorsPageProps {
  searchParams: Promise<{ schema?: string }>;
}

async function SyncErrorsContent({
  searchParams,
}: {
  searchParams: Promise<{ schema?: string }>;
}) {
  const session = await requireSuperadmin();
  const params = await searchParams;
  const schemaFilter = parseSyncErrorSchemaFilter(params.schema);
  const errorsRes = await getSyncErrors(session, schemaFilter);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Errores de sincronización
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Últimos 100 fallos capturados por triggers en{" "}
          <code className="font-mono">core.sync_errors</code>, ordenados del más
          reciente al más antiguo.
        </p>
      </div>

      {!errorsRes.ok ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudo cargar core.sync_errors</AlertTitle>
          <AlertDescription>{errorsRes.error}</AlertDescription>
        </Alert>
      ) : (
        <SyncErrorsManager
          errors={errorsRes.data}
          currentSchema={schemaFilter}
        />
      )}
    </div>
  );
}

export default function ErroresSincronizacionPage({
  searchParams,
}: SyncErrorsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4">
          <div className="h-8 w-64 animate-pulse rounded-md bg-muted" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <SyncErrorsContent searchParams={searchParams} />
    </Suspense>
  );
}
