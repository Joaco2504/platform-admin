import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { AppsManager } from "@/components/apps/apps-manager";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { getCoreApps } from "@/modules/core/queries";

async function AplicacionesContent() {
  const session = await requireSuperadmin();
  const appsRes = await getCoreApps(session);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Aplicaciones</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Catálogo de aplicaciones en{" "}
          <code className="font-mono">core.apps</code>, versión mínima y estado
          operativo.
        </p>
      </div>

      {!appsRes.ok ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudo cargar core.apps</AlertTitle>
          <AlertDescription>{appsRes.error}</AlertDescription>
        </Alert>
      ) : (
        <AppsManager apps={appsRes.data} />
      )}
    </div>
  );
}

export default function AplicacionesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4">
          <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <AplicacionesContent />
    </Suspense>
  );
}
