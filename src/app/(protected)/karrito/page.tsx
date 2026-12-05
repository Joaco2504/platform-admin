import { Suspense } from "react";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { KarritoWorkspace } from "@/components/karrito/karrito-workspace";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  parseKarritoDays,
  parseKarritoTab,
} from "@/modules/karrito/constants";
import { getKarritoPageData } from "@/modules/karrito/queries";

interface KarritoPageProps {
  searchParams: Promise<{
    tab?: string;
    days?: string;
    app?: string;
  }>;
}

async function KarritoContent({ searchParams }: KarritoPageProps) {
  const session = await requireSuperadmin();
  const params = await searchParams;
  const currentTab = parseKarritoTab(params.tab);
  const days = parseKarritoDays(params.days);

  const dataRes = await getKarritoPageData(session, { days });

  if (!dataRes.ok) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
              Karrito
            </h1>
            <p className="text-sm text-muted-foreground">
              Módulo operativo del esquema{" "}
              <code className="font-mono text-xs">karrito</code>.
            </p>
          </div>
          <RefreshButton label="Reintentar" />
        </div>

        <ErrorState
          title="No se pudo cargar el módulo Karrito"
          description={dataRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      </div>
    );
  }

  return (
    <KarritoWorkspace
      data={dataRes.data}
      currentTab={currentTab}
      days={days}
    />
  );
}

export default function KarritoPage({ searchParams }: KarritoPageProps) {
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
              <div className="h-10 w-44 animate-pulse rounded-xl bg-secondary" />
              <div className="h-10 w-28 animate-pulse rounded-xl bg-secondary" />
            </div>
          </div>
          <LoadingState variant="cards" rows={4} />
          <LoadingState variant="table" rows={6} />
          <LoadingState variant="skeleton" />
        </div>
      }
    >
      <KarritoContent searchParams={searchParams} />
    </Suspense>
  );
}
