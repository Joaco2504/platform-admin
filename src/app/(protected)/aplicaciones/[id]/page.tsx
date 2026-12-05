import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppDetailView } from "@/components/apps/app-detail-view";
import { ErrorState } from "@/components/aurora/error-state";
import { LoadingState } from "@/components/aurora/loading-state";
import { RefreshButton } from "@/components/core/refresh-button";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import { getCoreAppDetail } from "@/modules/core/queries";

interface AppDetailPageProps {
  params: Promise<{ id: string }>;
}

function AppDetailFallback() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div className="h-9 w-40 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
          <div className="h-9 w-24 rounded-[10px] bg-secondary motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="h-44 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      <LoadingState variant="cards" rows={4} label="Cargando métricas de la aplicación" />
      <div className="h-80 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
    </div>
  );
}

async function AppDetailContent({ params }: AppDetailPageProps) {
  const session = await requireSuperadmin();
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const detailRes = await getCoreAppDetail(session, decodedId);

  if (!detailRes.ok) {
    return (
      <div className="mx-auto w-full max-w-7xl">
        <ErrorState
          title="No se pudo cargar el detalle de la aplicación"
          description={detailRes.error}
          action={<RefreshButton label="Reintentar" />}
        />
      </div>
    );
  }

  if (!detailRes.data) {
    notFound();
  }

  return <AppDetailView detail={detailRes.data} />;
}

export default function AppDetailPage({ params }: AppDetailPageProps) {
  return (
    <Suspense fallback={<AppDetailFallback />}>
      <AppDetailContent params={params} />
    </Suspense>
  );
}
