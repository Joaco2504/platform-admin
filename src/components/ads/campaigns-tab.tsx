"use client";

import * as React from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ImageIcon,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { CampaignFormDialog } from "@/components/ads/campaign-form-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deleteCampaignAction,
  toggleCampaignActiveAction,
} from "@/modules/core/actions/ads";
import {
  AD_PLACEMENT_LABELS,
  CAMPAIGN_STATUS_LABELS,
  buildCampaignWhatsAppReport,
  isRenderableImageUrl,
} from "@/modules/core/ads-constants";
import type {
  CampaignComputedStatus,
  CoreAdCampaign,
  CoreAdPackage,
  CoreAdvertiser,
} from "@/modules/core/ads-types";
import {
  formatDateAR,
  formatIntegerAR,
  formatPercentAR,
  formatUsdAR,
} from "@/modules/core/formatters";
import type {
  AppSelectorOption,
  CoreLocality,
  DashboardDaysRange,
} from "@/modules/core/types";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, CoreAdCampaign>();

function CampaignStatusBadge({ status }: { status: CampaignComputedStatus }) {
  if (status === "active") {
    return <Badge variant="secondary">{CAMPAIGN_STATUS_LABELS.active}</Badge>;
  }
  if (status === "scheduled") {
    return (
      <Badge className="bg-primary text-primary-foreground">
        {CAMPAIGN_STATUS_LABELS.scheduled}
      </Badge>
    );
  }
  if (status === "expired") {
    return <Badge variant="destructive">{CAMPAIGN_STATUS_LABELS.expired}</Badge>;
  }
  return (
    <Badge variant="outline" className="text-muted-foreground">
      {CAMPAIGN_STATUS_LABELS.paused}
    </Badge>
  );
}

interface CampaignsTabProps {
  campaigns: CoreAdCampaign[];
  advertisers: CoreAdvertiser[];
  packages: CoreAdPackage[];
  apps: AppSelectorOption[];
  localities: CoreLocality[];
  days: DashboardDaysRange;
  expiringOnly: boolean;
}

export function CampaignsTab({
  campaigns,
  advertisers,
  packages,
  apps,
  localities,
  days,
  expiringOnly,
}: CampaignsTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingCampaign, setEditingCampaign] =
    React.useState<CoreAdCampaign | null>(null);
  const [campaignToDelete, setCampaignToDelete] =
    React.useState<CoreAdCampaign | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const filteredCampaigns = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((campaign) => {
      if (expiringOnly && !(campaign.is_active && campaign.days_left <= 5)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        campaign.title.toLowerCase().includes(q) ||
        (campaign.advertiser_name ?? "").toLowerCase().includes(q) ||
        campaign.target_app_names.some((name) => name.toLowerCase().includes(q))
      );
    });
  }, [campaigns, search, expiringOnly]);

  function clearExpiringFilter() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("expiring");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  const handleToggleActive = React.useCallback((campaign: CoreAdCampaign) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleCampaignActiveAction({
        id: campaign.id,
        is_active: !campaign.is_active,
      });
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
    });
  }, []);

  const handleCopyReport = React.useCallback(
    (campaign: CoreAdCampaign) => {
      const text = buildCampaignWhatsAppReport(campaign, days);
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopiedId(campaign.id);
          setFeedback({
            type: "success",
            text: `Reporte de "${campaign.title}" copiado para WhatsApp.`,
          });
          setTimeout(() => {
            setCopiedId((prev) => (prev === campaign.id ? null : prev));
          }, 2000);
        })
        .catch(() => {
          setFeedback({
            type: "error",
            text: "No se pudo copiar el reporte al portapapeles.",
          });
        });
    },
    [days]
  );

  function confirmDelete() {
    if (!campaignToDelete) {
      return;
    }
    const target = campaignToDelete;
    setFeedback(null);

    startTransition(async () => {
      const result = await deleteCampaignAction({ id: target.id });
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
      setCampaignToDelete(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "creative",
          header: "Campaña",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex min-w-52 items-center gap-3">
                <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted/50">
                  {isRenderableImageUrl(item.image_url) ? (
                    <Image
                      src={item.image_url}
                      alt={item.title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                      <ImageIcon className="size-4" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-medium text-foreground">
                    {item.title}
                  </p>
                  {item.is_house_ad ? (
                    <Badge variant="outline" className="text-[11px]">
                      Promoción cruzada
                    </Badge>
                  ) : (
                    <p className="truncate text-xs text-muted-foreground">
                      {item.advertiser_name ?? "Sin anunciante"}
                    </p>
                  )}
                </div>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "targeting",
          header: "Formato y destino",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="min-w-44 space-y-1 text-xs">
                <p className="font-medium text-foreground">
                  {AD_PLACEMENT_LABELS[item.placement]}
                </p>
                <div className="flex flex-wrap gap-1">
                  {item.target_app_names.length > 0 ? (
                    item.target_app_names.map((appName) => (
                      <Badge
                        key={appName}
                        variant="outline"
                        className="text-[11px] font-normal"
                      >
                        {appName}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted-foreground">Sin apps</span>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {item.target_locality_names.length === 0
                    ? "Todas las localidades"
                    : item.target_locality_names.join(", ")}
                </p>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "billing",
          header: "Precio y vencimiento",
          cell: ({ row }) => {
            const item = row.original;
            const isExpired = item.days_left < 0;
            const isExpiringSoon = item.days_left >= 0 && item.days_left <= 5;
            const priceLabel =
              item.currency === "USD"
                ? formatUsdAR(item.agreed_price)
                : `${item.currency} ${item.agreed_price}`;

            return (
              <div className="space-y-1 text-xs">
                <p className="font-mono font-medium tabular-nums text-foreground">
                  {item.is_house_ad && item.agreed_price === 0
                    ? "Sin cargo"
                    : priceLabel}
                </p>
                <p className="tabular-nums text-muted-foreground">
                  Vence: {formatDateAR(item.expires_at)}
                </p>
                {isExpired ? (
                  <Badge variant="destructive" className="text-[11px]">
                    Vencida
                  </Badge>
                ) : isExpiringSoon ? (
                  <Badge className="bg-primary text-primary-foreground text-[11px]">
                    {item.days_left === 0
                      ? "Vence hoy"
                      : item.days_left === 1
                        ? "Vence en 1 día"
                        : `Vence en ${item.days_left} días`}
                  </Badge>
                ) : (
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {item.days_left} días restantes
                  </span>
                )}
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "performance",
          header: `Rendimiento (${days}d)`,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="space-y-0.5 font-mono text-xs tabular-nums">
                <p>
                  <span className="text-muted-foreground">Imp.:</span>{" "}
                  {formatIntegerAR(item.impressions)}
                </p>
                <p>
                  <span className="text-muted-foreground">Clics:</span>{" "}
                  {formatIntegerAR(item.clicks)}
                </p>
                <p className="font-semibold text-foreground">
                  CTR: {formatPercentAR(item.ctr_pct)}
                </p>
              </div>
            );
          },
        }),
        columnHelper.accessor("computed_status", {
          header: "Estado",
          cell: (info) => <CampaignStatusBadge status={info.getValue()} />,
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          cell: ({ row }) => {
            const item = row.original;
            const isCopied = copiedId === item.id;
            return (
              <div className="flex flex-wrap items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => handleCopyReport(item)}
                  title="Copiar reporte para WhatsApp"
                >
                  {isCopied ? (
                    <>
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" aria-hidden="true" />
                      <span>Copiar reporte</span>
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={isMutating}
                  aria-label={
                    item.is_active
                      ? `Pausar ${item.title}`
                      : `Activar ${item.title}`
                  }
                  title={item.is_active ? "Pausar campaña" : "Activar campaña"}
                  onClick={() => handleToggleActive(item)}
                >
                  {item.is_active ? (
                    <Pause className="size-3.5" />
                  ) : (
                    <Play className="size-3.5" />
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Editar ${item.title}`}
                  onClick={() => {
                    setEditingCampaign(item);
                    setDialogOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={isMutating}
                  aria-label={`Eliminar ${item.title}`}
                  onClick={() => setCampaignToDelete(item)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [copiedId, days, handleCopyReport, handleToggleActive, isMutating]
  );

  const table = useTable({
    features,
    columns,
    data: filteredCampaigns,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por título o anunciante"
              className="pl-8"
              aria-label="Buscar campañas"
            />
          </div>

          {expiringOnly ? (
            <Badge className="gap-1 bg-primary text-primary-foreground">
              <span>Vencen en 5 días o menos</span>
              <button
                type="button"
                aria-label="Quitar filtro de vencimientos"
                onClick={clearExpiringFilter}
                className="ml-0.5 rounded-full hover:opacity-80"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ) : null}
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditingCampaign(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Crear campaña</span>
        </Button>
      </div>

      {feedback ? (
        <Alert variant={feedback.type === "error" ? "destructive" : "default"}>
          {feedback.type === "error" ? (
            <AlertCircle className="size-4" />
          ) : (
            <CheckCircle2 className="size-4 text-secondary" />
          )}
          <AlertDescription>{feedback.text}</AlertDescription>
        </Alert>
      ) : null}

      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-32 text-center text-sm text-muted-foreground"
                >
                  {campaigns.length === 0
                    ? "Todavía no hay campañas creadas. Usá Crear campaña para subir el primer banner WebP."
                    : expiringOnly
                      ? "No hay campañas activas que venzan en los próximos 5 días."
                      : "No hay campañas que coincidan con la búsqueda."}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <CampaignFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingCampaign={editingCampaign}
        advertisers={advertisers}
        packages={packages}
        apps={apps}
        localities={localities}
        onSuccess={(message) => setFeedback({ type: "success", text: message })}
      />

      <AlertDialog
        open={Boolean(campaignToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setCampaignToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Eliminar la campaña &ldquo;{campaignToDelete?.title}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se borrará la campaña, su segmentación y el archivo en{" "}
              <code className="font-mono">core_public</code> si fue subido desde
              este panel. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isMutating}
              onClick={confirmDelete}
            >
              {isMutating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Eliminando
                </>
              ) : (
                "Eliminar campaña"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
