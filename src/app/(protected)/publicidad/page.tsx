import { Suspense } from "react";
import { AdsWorkspace } from "@/components/ads/ads-workspace";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { parseAdsTab } from "@/modules/core/ads-constants";
import { getAdsPageData } from "@/modules/core/ads-queries";
import { parseAppFilter, parseDashboardDays } from "@/modules/core/constants";
import { getAppSelectorOptions } from "@/modules/core/queries";

interface PublicidadPageProps {
  searchParams: Promise<{
    app?: string;
    days?: string;
    tab?: string;
    expiring?: string;
  }>;
}

async function PublicidadContent({ searchParams }: PublicidadPageProps) {
  const session = await requireSuperadmin();
  const [params, appsRes] = await Promise.all([
    searchParams,
    getAppSelectorOptions(session),
  ]);

  const apps = appsRes.ok ? appsRes.data : [];
  const validAppIds = apps.map((app) => app.id);
  const appId = parseAppFilter(params.app, validAppIds);
  const days = parseDashboardDays(params.days);
  const currentTab = parseAdsTab(params.tab);
  const expiringOnly = params.expiring === "1";

  const selectedApp = appId ? apps.find((app) => app.id === appId) : null;
  const scopeLabel = selectedApp
    ? selectedApp.name
    : "todas las aplicaciones";

  const dataRes = await getAdsPageData(session, { appId, days });

  if (!dataRes.ok) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              Publicidad
            </h1>
            <p className="text-sm text-muted-foreground">
              Campañas, anunciantes y paquetes para {scopeLabel}.
            </p>
          </div>
          <RefreshButton label="Reintentar" />
        </div>

        <ErrorState
          title="No se pudo cargar el módulo de publicidad"
          description={dataRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      </div>
    );
  }

  return (
    <AdsWorkspace
      data={dataRes.data}
      currentTab={currentTab}
      days={days}
      scopeLabel={scopeLabel}
      expiringOnly={expiringOnly}
    />
  );
}

export default function PublicidadPage({ searchParams }: PublicidadPageProps) {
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
              <div className="h-10 w-56 animate-pulse rounded-xl bg-secondary" />
              <div className="h-10 w-36 animate-pulse rounded-xl bg-secondary" />
            </div>
          </div>
          <LoadingState variant="cards" rows={4} />
          <LoadingState variant="skeleton" />
          <LoadingState variant="table" rows={5} />
        </div>
      }
    >
      <PublicidadContent searchParams={searchParams} />
    </Suspense>
  );
}
