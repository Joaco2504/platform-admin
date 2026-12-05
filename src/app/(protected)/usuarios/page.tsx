import { Suspense } from "react";
import { AlertCircle, Ban, Layers, Users } from "lucide-react";
import { RefreshButton } from "@/components/core/refresh-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UsersFiltersBar } from "@/components/users/users-filters-bar";
import { UsersTable } from "@/components/users/users-table";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  parseAppFilter,
  parsePositivePage,
  parseUserGlobalFilter,
  parseUserMembershipStatusFilter,
  parseUserTierFilter,
} from "@/modules/core/constants";
import { formatIntegerAR } from "@/modules/core/formatters";
import { getAppSelectorOptions } from "@/modules/core/queries";
import { getUsersList } from "@/modules/core/users-queries";

interface UsuariosPageProps {
  searchParams: Promise<{
    app?: string;
    q?: string;
    global?: string;
    status?: string;
    tier?: string;
    cross?: string;
    page?: string;
  }>;
}

async function UsuariosContent({
  searchParams,
}: {
  searchParams: UsuariosPageProps["searchParams"];
}) {
  const session = await requireSuperadmin();
  const [params, appsRes] = await Promise.all([
    searchParams,
    getAppSelectorOptions(session),
  ]);

  const apps = appsRes.ok ? appsRes.data : [];
  const validAppIds = apps.map((app) => app.id);
  const appId = parseAppFilter(params.app, validAppIds);
  const selectedApp = appId ? apps.find((app) => app.id === appId) : null;

  const filters = {
    appId,
    q: params.q?.trim() ?? "",
    global: parseUserGlobalFilter(params.global),
    status: parseUserMembershipStatusFilter(params.status),
    tier: parseUserTierFilter(params.tier),
    cross: params.cross === "1",
    page: parsePositivePage(params.page),
  };

  const hasActiveFilters =
    Boolean(filters.q) ||
    filters.global !== "all" ||
    filters.status !== "all" ||
    filters.tier !== "all" ||
    filters.cross;

  const listRes = await getUsersList(session, filters);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Usuarios</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Perfiles en <code className="font-mono">core.profiles</code>
            {selectedApp
              ? ` con membresía en ${selectedApp.name}.`
              : " de todas las aplicaciones."}
          </p>
        </div>

        <RefreshButton label="Actualizar" />
      </div>

      {!listRes.ok ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudo cargar el listado de usuarios</AlertTitle>
          <AlertDescription>{listRes.error}</AlertDescription>
        </Alert>
      ) : (
        <>
          <section
            aria-label="Resumen de usuarios"
            className="grid gap-3 sm:grid-cols-3"
          >
            <Card className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Perfiles encontrados
                </CardTitle>
                <Users
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatIntegerAR(listRes.data.totalCount)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Con los filtros activos
                </p>
              </CardContent>
            </Card>

            <Card className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Cuentas con baneo global
                </CardTitle>
                <Ban
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatIntegerAR(listRes.data.bannedCount)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Estado global baneado en el resultado
                </p>
              </CardContent>
            </Card>

            <Card className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  En más de una aplicación
                </CardTitle>
                <Layers
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </CardHeader>
              <CardContent className="px-4">
                <p className="text-2xl font-semibold tabular-nums">
                  {formatIntegerAR(listRes.data.crossAppCount)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Cuentas con 2 o más membresías
                </p>
              </CardContent>
            </Card>
          </section>

          <UsersFiltersBar
            key={`${filters.q}-${filters.global}-${filters.status}-${filters.tier}-${filters.cross}`}
            q={filters.q}
            global={filters.global}
            status={filters.status}
            tier={filters.tier}
            cross={filters.cross}
            hasActiveFilters={hasActiveFilters}
          />

          <UsersTable
            result={listRes.data}
            hasActiveFilters={hasActiveFilters}
            activeAppId={appId}
          />
        </>
      )}
    </div>
  );
}

export default function UsuariosPage({ searchParams }: UsuariosPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4">
          <div className="h-8 w-44 animate-pulse rounded-md bg-muted" />
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-xl border border-border bg-card"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <UsuariosContent searchParams={searchParams} />
    </Suspense>
  );
}
