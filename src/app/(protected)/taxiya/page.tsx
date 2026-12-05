import { Suspense } from "react";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { TaxiyaWorkspace } from "@/components/taxiya/taxiya-workspace";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  parseTaxiyaLocalityFilter,
  parseTaxiyaTab,
  parseTaxiyaTripsDays,
} from "@/modules/taxiya/constants";
import {
  getTaxiyaLocalitiesList,
  getTaxiyaPageData,
} from "@/modules/taxiya/queries";

interface TaxiyaPageProps {
  searchParams: Promise<{
    tab?: string;
    locality?: string;
    days?: string;
    app?: string;
  }>;
}

async function TaxiyaContent({ searchParams }: TaxiyaPageProps) {
  const session = await requireSuperadmin();
  const [params, localitiesRes] = await Promise.all([
    searchParams,
    getTaxiyaLocalitiesList(session),
  ]);

  const validLocalityIds = localitiesRes.ok
    ? localitiesRes.data.map((loc) => loc.id)
    : [];
  const localityId = parseTaxiyaLocalityFilter(
    params.locality,
    validLocalityIds
  );
  const currentTab = parseTaxiyaTab(params.tab);
  const tripsDays = parseTaxiyaTripsDays(params.days);

  const dataRes = await getTaxiyaPageData(session, { localityId, tripsDays });

  if (!dataRes.ok) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              TaxiYa
            </h1>
            <p className="text-sm text-muted-foreground">
              Módulo operativo del esquema{" "}
              <code className="font-mono text-xs">taxiya</code>.
            </p>
          </div>
          <RefreshButton label="Reintentar" />
        </div>

        <ErrorState
          title="No se pudo cargar el módulo TaxiYa"
          description={dataRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      </div>
    );
  }

  return (
    <TaxiyaWorkspace
      data={dataRes.data}
      currentTab={currentTab}
      currentLocalityId={localityId}
      tripsDays={tripsDays}
      currentUserId={session.userId}
    />
  );
}

export default function TaxiyaPage({ searchParams }: TaxiyaPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-8 w-36 animate-pulse rounded-lg bg-secondary" />
              <div className="h-4 w-80 animate-pulse rounded-md bg-secondary/70" />
            </div>
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-52 animate-pulse rounded-xl bg-secondary" />
              <div className="h-10 w-28 animate-pulse rounded-xl bg-secondary" />
            </div>
          </div>
          <LoadingState variant="cards" rows={4} />
          <LoadingState variant="skeleton" />
          <LoadingState variant="table" rows={5} />
        </div>
      }
    >
      <TaxiyaContent searchParams={searchParams} />
    </Suspense>
  );
}
