import { Suspense } from "react";
import { AlertCircle, CheckCircle2, Database, ShieldCheck } from "lucide-react";
import { RefreshButton } from "@/components/core/refresh-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  APP_SCOPE_OPTIONS,
  INITIAL_LOCALITIES,
  parseAppScope,
} from "@/modules/core/constants";
import { getCoreAppsConnectionStatus } from "@/modules/core/queries";

interface HomePageProps {
  searchParams: Promise<{ app?: string }>;
}

async function HomeContent({
  searchParams,
}: {
  searchParams: Promise<{ app?: string }>;
}) {
  const session = await requireSuperadmin();
  const [appsStatus, params] = await Promise.all([
    getCoreAppsConnectionStatus(),
    searchParams,
  ]);

  const activeScope = parseAppScope(params.app);
  const scopeLabel =
    APP_SCOPE_OPTIONS.find((item) => item.value === activeScope)?.label ??
    "Todas";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Resumen del panel
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Confirmación de sesión y estado de conexión con Supabase en Fase 0.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline">Filtro activo: {scopeLabel}</Badge>
          <RefreshButton label="Actualizar estado" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <span>Sesión de superadministrador</span>
            </CardTitle>
            <CardDescription>
              Validada en servidor contra Supabase Auth y{" "}
              <code className="font-mono">core.profiles</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Estado</span>
              <Badge className="bg-primary text-primary-foreground">
                Autorizado
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Correo</span>
              <span className="truncate font-medium">
                {session.email ?? "Sin correo"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">ID de usuario</span>
              <code className="truncate font-mono text-xs text-muted-foreground">
                {session.userId}
              </code>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Localidades base</span>
              <span className="text-right text-xs text-muted-foreground">
                {INITIAL_LOCALITIES.map((loc) => loc.name).join(", ")}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Database className="size-4 text-secondary" aria-hidden="true" />
              <span>Conexión con core.apps</span>
            </CardTitle>
            <CardDescription>
              Lectura directa del catálogo de aplicaciones registradas en
              Supabase.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {appsStatus.connected ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Estado</span>
                  <Badge variant="secondary" className="gap-1">
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    Conectado
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    Aplicaciones encontradas
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {appsStatus.totalCount}
                  </span>
                </div>

                {appsStatus.apps.length > 0 ? (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {appsStatus.apps.map((app) => (
                      <li
                        key={app.id}
                        className="flex items-center justify-between gap-3 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{app.name}</p>
                          <p className="truncate font-mono text-xs text-muted-foreground">
                            {app.id}
                          </p>
                        </div>
                        {app.isActive !== null ? (
                          <Badge
                            variant={app.isActive ? "outline" : "destructive"}
                          >
                            {app.isActive ? "Activa" : "Inactiva"}
                          </Badge>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No hay aplicaciones registradas en{" "}
                    <code className="font-mono">core.apps</code>. Cargá los
                    registros iniciales en Supabase para verlos acá.
                  </p>
                )}
              </>
            ) : (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Error al consultar core.apps</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>{appsStatus.errorMessage}</p>
                  {appsStatus.errorCode ? (
                    <p className="font-mono text-xs">
                      Código: {appsStatus.errorCode}
                    </p>
                  ) : null}
                  <p>
                    Revisá los permisos RLS del esquema{" "}
                    <code className="font-mono">core</code> y probá de nuevo.
                  </p>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-5xl space-y-4">
          <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-52 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-52 animate-pulse rounded-xl border border-border bg-card" />
          </div>
        </div>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
