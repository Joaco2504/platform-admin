import { Suspense } from "react";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { LocalitiesManager } from "@/components/localities/localities-manager";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { parseAppFilter } from "@/modules/core/constants";
import {
  getAppSelectorOptions,
  getLocalitiesAnalytics,
} from "@/modules/core/queries";

interface LocalidadesPageProps {
  searchParams: Promise<{ app?: string }>;
}

async function LocalidadesContent({ searchParams }: LocalidadesPageProps) {
  const session = await requireSuperadmin();
  const [params, appsRes] = await Promise.all([
    searchParams,
    getAppSelectorOptions(session),
  ]);

  const apps = appsRes.ok ? appsRes.data : [];
  const validAppIds = apps.map((app) => app.id);
  const appId = parseAppFilter(params.app, validAppIds);
  const selectedApp = appId ? apps.find((app) => app.id === appId) : null;
  const scopeLabel = selectedApp
    ? selectedApp.name
    : "todas las aplicaciones";

  const analyticsRes = await getLocalitiesAnalytics(session, appId);

  if (!analyticsRes.ok) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              Localidades
            </h1>
            <p className="text-sm text-muted-foreground">
              Distribución territorial para {scopeLabel}.
            </p>
          </div>
          <RefreshButton label="Reintentar" />
        </div>

        <ErrorState
          title="No se pudo cargar core.localities"
          description={analyticsRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      </div>
    );
  }

  return (
    <LocalitiesManager analytics={analyticsRes.data} scopeLabel={scopeLabel} />
  );
}

export default function LocalidadesPage({
  searchParams,
}: LocalidadesPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-8 w-44 animate-pulse rounded-lg bg-secondary" />
              <div className="h-4 w-72 animate-pulse rounded-md bg-secondary/70" />
            </div>
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-28 animate-pulse rounded-xl bg-secondary" />
              <div className="h-10 w-36 animate-pulse rounded-xl bg-secondary" />
            </div>
          </div>
          <LoadingState variant="cards" rows={4} />
          <LoadingState variant="skeleton" />
          <LoadingState variant="table" rows={5} />
        </div>
      }
    >
      <LocalidadesContent searchParams={searchParams} />
    </Suspense>
  );
}
