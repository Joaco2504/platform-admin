import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { LocalitiesManager } from "@/components/localities/localities-manager";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { getCoreLocalities } from "@/modules/core/queries";

async function LocalidadesContent() {
  const session = await requireSuperadmin();
  const localitiesRes = await getCoreLocalities(session);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Localidades</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Catálogo territorial en{" "}
          <code className="font-mono">core.localities</code>. Se desactivan sin
          borrado físico para preservar el historial.
        </p>
      </div>

      {!localitiesRes.ok ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudo cargar core.localities</AlertTitle>
          <AlertDescription>{localitiesRes.error}</AlertDescription>
        </Alert>
      ) : (
        <LocalitiesManager localities={localitiesRes.data} />
      )}
    </div>
  );
}

export default function LocalidadesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4">
          <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <LocalidadesContent />
    </Suspense>
  );
}
