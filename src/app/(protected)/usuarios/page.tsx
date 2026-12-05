import { Suspense } from "react";
import { AppIcon } from "@/components/aurora/app-icon";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { UsersMetricsStrip } from "@/components/users/users-metrics-strip";
import { UsersWorkspace } from "@/components/users/users-workspace";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  parseAppFilter,
  parsePositivePage,
  parseUserGlobalFilter,
  parseUserMembershipStatusFilter,
  parseUserTierFilter,
} from "@/modules/core/constants";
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

function UsuariosFallback() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-36 rounded-lg bg-secondary motion-safe:animate-pulse" />
          <div className="h-4 w-64 rounded-md bg-secondary/80 motion-safe:animate-pulse" />
        </div>
        <div className="h-9 w-28 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-32 rounded-xl border border-border bg-card motion-safe:animate-pulse"
          />
        ))}
      </div>

      <div className="h-32 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />

      <LoadingState variant="table" rows={6} label="Cargando listado de usuarios" />
    </div>
  );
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
  const scopeName = selectedApp ? selectedApp.name : "Todas las aplicaciones";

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
  const referenceNowMs = Date.parse(session.verifiedAt);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Usuarios
          </h1>
          <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <AppIcon
              name={selectedApp ? "app" : "layers"}
              size="xs"
              className="text-primary"
            />
            <span className="font-medium text-foreground">{scopeName}</span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span>
              Perfiles y membresías de{" "}
              <code className="font-mono text-xs text-foreground">core</code>
            </span>
          </p>
        </div>

        <RefreshButton label="Actualizar" />
      </header>

      {!listRes.ok ? (
        <ErrorState
          title="No se pudo cargar el listado de usuarios"
          description={listRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      ) : (
        <>
          <UsersMetricsStrip
            totalCount={listRes.data.totalCount}
            bannedCount={listRes.data.bannedCount}
            crossAppCount={listRes.data.crossAppCount}
          />

          <UsersWorkspace
            result={listRes.data}
            filters={filters}
            availableApps={apps}
            currentAdminUserId={session.userId}
            hasActiveFilters={hasActiveFilters}
            referenceNowMs={referenceNowMs}
          />
        </>
      )}
    </div>
  );
}

export default function UsuariosPage({ searchParams }: UsuariosPageProps) {
  return (
    <Suspense fallback={<UsuariosFallback />}>
      <UsuariosContent searchParams={searchParams} />
    </Suspense>
  );
}
