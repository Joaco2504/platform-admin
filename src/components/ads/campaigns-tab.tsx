"use client";

import * as React from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { CampaignFormDialog } from "@/components/ads/campaign-form-dialog";
import { AppIcon } from "@/components/aurora/app-icon";
import { ApplicationBadge } from "@/components/aurora/application-badge";
import { AuroraButton } from "@/components/aurora/button";
import { ConfirmationDialog } from "@/components/aurora/confirmation-dialog";
import {
  createAuroraColumnHelper,
  DataTable,
} from "@/components/aurora/data-table";
import {
  AuroraDropdownContent,
  AuroraDropdownItem,
  AuroraDropdownMenu,
  AuroraDropdownSeparator,
  AuroraDropdownTrigger,
} from "@/components/aurora/dropdown-menu";
import {
  FilterSelect,
  type FilterSelectOption,
} from "@/components/aurora/filter-select";
import { IconButton } from "@/components/aurora/icon-button";
import { Modal } from "@/components/aurora/modal";
import { Pagination } from "@/components/aurora/pagination";
import { SearchInput } from "@/components/aurora/search-input";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import {
  deleteCampaignAction,
  finishCampaignAction,
  toggleCampaignActiveAction,
} from "@/modules/core/actions/ads";
import {
  AD_PLACEMENT_LABELS,
  CAMPAIGN_STATUS_LABELS,
  buildCampaignWhatsAppReport,
  isRenderableImageUrl,
} from "@/modules/core/ads-constants";
import type {
  AdPlacement,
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

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<CoreAdCampaign>();

const STATUS_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "active", label: "Activas" },
  { value: "scheduled", label: "Pendientes" },
  { value: "paused", label: "Pausadas" },
  { value: "expired", label: "Finalizadas" },
];

const PLACEMENT_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los formatos" },
  { value: "home_banner", label: "Banner principal" },
  { value: "interstitial", label: "Intersticial" },
];

function getCampaignStatusTone(status: CampaignComputedStatus): StatusBadgeTone {
  if (status === "active") return "success";
  if (status === "scheduled") return "info";
  if (status === "paused") return "warning";
  return "neutral";
}

function CampaignValidityPill({ campaign }: { campaign: CoreAdCampaign }) {
  if (campaign.computed_status === "expired" || campaign.days_left < 0) {
    return (
      <span className="inline-flex items-center rounded-full border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
        Finalizada
      </span>
    );
  }

  if (campaign.days_left <= 5) {
    return (
      <span className="inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--aurora-warning)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_15%,transparent)] px-2 py-0.5 text-[11px] font-semibold text-[#9E5B08] dark:text-[#FFC06B]">
        {campaign.days_left === 0
          ? "Vence hoy"
          : campaign.days_left === 1
            ? "Vence en 1 día"
            : `Vence en ${campaign.days_left} días`}
      </span>
    );
  }

  return (
    <span className="text-[11px] tabular-nums text-muted-foreground">
      {formatIntegerAR(campaign.days_left)} días restantes
    </span>
  );
}

export interface CampaignsTabProps {
  campaigns: CoreAdCampaign[];
  advertisers: CoreAdvertiser[];
  packages: CoreAdPackage[];
  apps: AppSelectorOption[];
  localities: CoreLocality[];
  days: DashboardDaysRange;
  expiringOnly: boolean;
  externalCreateOpen?: boolean;
  onExternalCreateOpenChange?: (open: boolean) => void;
}

export function CampaignsTab({
  campaigns,
  advertisers,
  packages,
  apps,
  localities,
  days,
  expiringOnly,
  externalCreateOpen = false,
  onExternalCreateOpenChange,
}: CampaignsTabProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [placementFilter, setPlacementFilter] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingCampaign, setEditingCampaign] =
    React.useState<CoreAdCampaign | null>(null);
  const [previewCampaign, setPreviewCampaign] =
    React.useState<CoreAdCampaign | null>(null);
  const [campaignToFinish, setCampaignToFinish] =
    React.useState<CoreAdCampaign | null>(null);
  const [campaignToDelete, setCampaignToDelete] =
    React.useState<CoreAdCampaign | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const isFormOpen = dialogOpen || externalCreateOpen;
  const activeEditingCampaign = externalCreateOpen ? null : editingCampaign;

  function handleFormOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDialogOpen(false);
      setEditingCampaign(null);
      onExternalCreateOpenChange?.(false);
    }
  }

  function openCreateDialog() {
    setEditingCampaign(null);
    setDialogOpen(true);
  }

  function toggleExpiringUrlFilter() {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "campanas");
    if (expiringOnly) {
      params.delete("expiring");
    } else {
      params.set("expiring", "1");
    }
    setPage(1);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function clearAllFilters() {
    setSearch("");
    setStatusFilter("all");
    setPlacementFilter("all");
    setPage(1);
    if (expiringOnly) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("expiring");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    }
  }

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    placementFilter !== "all" ||
    expiringOnly;

  const filteredCampaigns = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((campaign) => {
      if (
        expiringOnly &&
        !(
          campaign.computed_status === "active" &&
          campaign.days_left >= 0 &&
          campaign.days_left <= 5
        )
      ) {
        return false;
      }

      if (statusFilter !== "all" && campaign.computed_status !== statusFilter) {
        return false;
      }

      if (
        placementFilter !== "all" &&
        campaign.placement !== (placementFilter as AdPlacement)
      ) {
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
  }, [campaigns, search, statusFilter, placementFilter, expiringOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredCampaigns.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCampaigns = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCampaigns.slice(start, start + PAGE_SIZE);
  }, [filteredCampaigns, safePage]);

  const handleToggleActive = React.useCallback((campaign: CoreAdCampaign) => {
    startTransition(async () => {
      const result = await toggleCampaignActiveAction({
        id: campaign.id,
        is_active: !campaign.is_active,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo actualizar la campaña", {
          description: result.error,
        });
      }
    });
  }, []);

  const handleCopyReport = React.useCallback(
    (campaign: CoreAdCampaign) => {
      const text = buildCampaignWhatsAppReport(campaign, days);
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopiedId(campaign.id);
          notifySuccess("Reporte copiado para WhatsApp", {
            description: campaign.title,
          });
          setTimeout(() => {
            setCopiedId((prev) => (prev === campaign.id ? null : prev));
          }, 2000);
        })
        .catch(() => {
          notifyError("No se pudo copiar el reporte al portapapeles");
        });
    },
    [days]
  );

  function confirmFinishCampaign() {
    if (!campaignToFinish) return;
    const target = campaignToFinish;

    startTransition(async () => {
      const result = await finishCampaignAction({ id: target.id });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo finalizar la campaña", {
          description: result.error,
        });
      }
      setCampaignToFinish(null);
    });
  }

  function confirmDeleteCampaign() {
    if (!campaignToDelete) return;
    const target = campaignToDelete;

    startTransition(async () => {
      const result = await deleteCampaignAction({ id: target.id });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo eliminar la campaña", {
          description: result.error,
        });
      }
      setCampaignToDelete(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor("title", {
        header: "Campaña",
        cell: ({ row }) => {
          const item = row.original;
          const canPreview = isRenderableImageUrl(item.image_url);
          return (
            <div className="flex min-w-56 items-center gap-3">
              {canPreview ? (
                <button
                  type="button"
                  onClick={() => setPreviewCampaign(item)}
                  aria-label={`Ampliar creativo de ${item.title}`}
                  className="group relative h-11 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-border bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Image
                    src={item.image_url}
                    alt={item.title}
                    fill
                    unoptimized
                    className="object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-[#0B1020]/45 opacity-0 transition-opacity group-hover:opacity-100">
                    <AppIcon name="eye" size="xs" className="text-white" />
                  </span>
                </button>
              ) : (
                <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/40 text-muted-foreground">
                  <AppIcon name="image" size="sm" />
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <p className="truncate font-semibold text-foreground">
                  {item.title}
                </p>
                {item.is_house_ad ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--aurora-primary)_30%,transparent)] bg-[color-mix(in_srgb,var(--aurora-primary)_10%,transparent)] px-2 py-0.5 text-[11px] font-semibold text-primary">
                    <AppIcon name="spark" size="xs" />
                    <span>Promoción cruzada</span>
                  </span>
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
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-44 space-y-1.5 text-xs">
              <p className="font-medium text-foreground">
                {AD_PLACEMENT_LABELS[item.placement]}
              </p>
              <div className="flex flex-wrap gap-1">
                {item.target_app_ids.length > 0 ? (
                  item.target_app_ids.map((appId, index) => (
                    <ApplicationBadge
                      key={appId}
                      appId={appId}
                      name={item.target_app_names[index] ?? appId}
                    />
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
      columnHelper.accessor("expires_at", {
        header: "Precio y vigencia",
        cell: ({ row }) => {
          const item = row.original;
          const priceLabel =
            item.currency === "USD"
              ? formatUsdAR(item.agreed_price)
              : `${item.currency} ${item.agreed_price}`;

          return (
            <div className="space-y-1 text-xs">
              <p className="font-mono font-semibold tabular-nums text-foreground">
                {item.is_house_ad && item.agreed_price === 0
                  ? "Sin cargo"
                  : priceLabel}
              </p>
              <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                Vence {formatDateAR(item.expires_at)}
              </p>
              <CampaignValidityPill campaign={item} />
            </div>
          );
        },
      }),
      columnHelper.accessor("impressions", {
        header: `Rendimiento (${days}d)`,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="space-y-0.5 font-mono text-xs tabular-nums">
              <p>
                <span className="text-muted-foreground">Imp.</span>{" "}
                <span className="font-medium text-foreground">
                  {formatIntegerAR(item.impressions)}
                </span>
              </p>
              <p>
                <span className="text-muted-foreground">Clics</span>{" "}
                <span className="font-medium text-foreground">
                  {formatIntegerAR(item.clicks)}
                </span>
              </p>
              <p className="font-semibold text-primary">
                CTR {formatPercentAR(item.ctr_pct)}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor("computed_status", {
        header: "Estado",
        cell: (info) => {
          const status = info.getValue();
          return (
            <StatusBadge
              tone={getCampaignStatusTone(status)}
              label={CAMPAIGN_STATUS_LABELS[status]}
            />
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Acciones</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const isCopied = copiedId === item.id;
          const isExpired = item.computed_status === "expired";

          return (
            <div className="flex items-center justify-end gap-1">
              <IconButton
                icon={isCopied ? "check" : "copy"}
                size="sm"
                variant="ghost"
                label={`Copiar reporte de ${item.title}`}
                onClick={() => handleCopyReport(item)}
              />

              <AuroraDropdownMenu>
                <AuroraDropdownTrigger
                  render={
                    <IconButton
                      icon="moreVertical"
                      size="sm"
                      variant="ghost"
                      disabled={isMutating}
                      label={`Más acciones para ${item.title}`}
                    />
                  }
                />
                <AuroraDropdownContent align="end" className="w-48">
                  {isRenderableImageUrl(item.image_url) ? (
                    <AuroraDropdownItem
                      icon="eye"
                      onClick={() => setPreviewCampaign(item)}
                    >
                      Ver creativo
                    </AuroraDropdownItem>
                  ) : null}
                  <AuroraDropdownItem
                    icon="edit"
                    onClick={() => {
                      setEditingCampaign(item);
                      setDialogOpen(true);
                    }}
                  >
                    Editar campaña
                  </AuroraDropdownItem>
                  <AuroraDropdownItem
                    icon="copy"
                    onClick={() => handleCopyReport(item)}
                  >
                    Copiar reporte
                  </AuroraDropdownItem>

                  <AuroraDropdownSeparator />

                  <AuroraDropdownItem
                    icon={item.is_active ? "pause" : "play"}
                    disabled={isMutating || isExpired}
                    onClick={() => handleToggleActive(item)}
                  >
                    {item.is_active ? "Pausar campaña" : "Activar campaña"}
                  </AuroraDropdownItem>

                  <AuroraDropdownItem
                    icon="stop"
                    disabled={isMutating || isExpired}
                    onClick={() => setCampaignToFinish(item)}
                  >
                    Finalizar campaña
                  </AuroraDropdownItem>

                  <AuroraDropdownSeparator />

                  <AuroraDropdownItem
                    icon="trash"
                    variant="danger"
                    disabled={isMutating}
                    onClick={() => setCampaignToDelete(item)}
                  >
                    Eliminar campaña
                  </AuroraDropdownItem>
                </AuroraDropdownContent>
              </AuroraDropdownMenu>
            </div>
          );
        },
      }),
    ]),
    [copiedId, days, handleCopyReport, handleToggleActive, isMutating]
  );

  return (
    <div className="space-y-4">
      {/* Barra de filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar por título, anunciante o aplicación"
              aria-label="Buscar campañas"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-3">
            <FilterSelect
              value={statusFilter}
              onValueChange={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              options={STATUS_FILTER_OPTIONS}
              icon="filter"
              ariaLabel="Filtrar por estado"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-2">
            <FilterSelect
              value={placementFilter}
              onValueChange={(next) => {
                setPlacementFilter(next);
                setPage(1);
              }}
              options={PLACEMENT_FILTER_OPTIONS}
              icon="layers"
              ariaLabel="Filtrar por formato"
            />
          </div>

          <div className="flex items-center md:col-span-2">
            <button
              type="button"
              aria-pressed={expiringOnly}
              onClick={toggleExpiringUrlFilter}
              className={cn(
                "inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                expiringOnly
                  ? "border-[color-mix(in_srgb,var(--aurora-warning)_50%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_16%,transparent)] text-[#9E5B08] dark:text-[#FFC06B]"
                  : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              )}
            >
              <AppIcon name="clock" size="xs" />
              <span className="truncate">Por vencer</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredCampaigns.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(campaigns.length)}
            </strong>{" "}
            {campaigns.length === 1 ? "campaña" : "campañas"}
            {expiringOnly ? " · filtro de vencimientos activo" : ""}
          </span>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold text-primary hover:underline"
            >
              <AppIcon name="close" size="xs" />
              <span>Limpiar filtros</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabla de campañas */}
      <DataTable
        data={paginatedCampaigns}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Listado de campañas publicitarias"
        emptyIcon="megaphone"
        emptyTitle={
          campaigns.length === 0
            ? "Todavía no hay campañas creadas"
            : "No se encontraron campañas con esos filtros"
        }
        emptyDescription={
          campaigns.length === 0
            ? "Creá la primera campaña para subir un creativo WebP y rotarlo en las aplicaciones."
            : "Probá limpiando los filtros activos o cambiando el criterio de búsqueda."
        }
        emptyAction={
          campaigns.length === 0 ? (
            <AuroraButton
              variant="primary"
              leftIcon="plus"
              onClick={openCreateDialog}
            >
              Crear campaña
            </AuroraButton>
          ) : (
            <AuroraButton variant="secondary" onClick={clearAllFilters}>
              Limpiar filtros
            </AuroraButton>
          )
        }
        renderMobileCard={(item) => {
          const isExpired = item.computed_status === "expired";
          const priceLabel =
            item.currency === "USD"
              ? formatUsdAR(item.agreed_price)
              : `${item.currency} ${item.agreed_price}`;

          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {isRenderableImageUrl(item.image_url) ? (
                    <button
                      type="button"
                      onClick={() => setPreviewCampaign(item)}
                      aria-label={`Ver creativo de ${item.title}`}
                      className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary/40"
                    >
                      <Image
                        src={item.image_url}
                        alt={item.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </button>
                  ) : (
                    <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/40 text-muted-foreground">
                      <AppIcon name="image" size="sm" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.is_house_ad
                        ? "Promoción cruzada"
                        : (item.advertiser_name ?? "Sin anunciante")}
                    </p>
                  </div>
                </div>

                <StatusBadge
                  tone={getCampaignStatusTone(item.computed_status)}
                  label={CAMPAIGN_STATUS_LABELS[item.computed_status]}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-md bg-secondary px-2 py-0.5 font-medium text-foreground">
                  {AD_PLACEMENT_LABELS[item.placement]}
                </span>
                {item.target_app_ids.map((appId, idx) => (
                  <ApplicationBadge
                    key={appId}
                    appId={appId}
                    name={item.target_app_names[idx] ?? appId}
                  />
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-secondary/45 p-2.5 text-xs">
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Impresiones
                  </p>
                  <p className="font-mono font-semibold tabular-nums text-foreground">
                    {formatIntegerAR(item.impressions)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Clics</p>
                  <p className="font-mono font-semibold tabular-nums text-foreground">
                    {formatIntegerAR(item.clicks)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">CTR</p>
                  <p className="font-mono font-semibold tabular-nums text-primary">
                    {formatPercentAR(item.ctr_pct)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {item.is_house_ad && item.agreed_price === 0
                    ? "Sin cargo"
                    : priceLabel}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {formatDateAR(item.expires_at)}
                  </span>
                  <CampaignValidityPill campaign={item} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 pt-3">
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon={copiedId === item.id ? "check" : "copy"}
                  onClick={() => handleCopyReport(item)}
                >
                  {copiedId === item.id ? "Copiado" : "Copiar reporte"}
                </AuroraButton>

                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="edit"
                  onClick={() => {
                    setEditingCampaign(item);
                    setDialogOpen(true);
                  }}
                >
                  Editar
                </AuroraButton>

                {!isExpired ? (
                  <AuroraButton
                    variant="tertiary"
                    size="sm"
                    leftIcon="stop"
                    disabled={isMutating}
                    onClick={() => setCampaignToFinish(item)}
                  >
                    Finalizar
                  </AuroraButton>
                ) : null}

                <IconButton
                  icon="trash"
                  size="sm"
                  variant="danger"
                  disabled={isMutating}
                  label={`Eliminar ${item.title}`}
                  onClick={() => setCampaignToDelete(item)}
                />
              </div>
            </div>
          );
        }}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredCampaigns.length}
          itemLabel="campañas"
          onPageChange={setPage}
        />
      ) : null}

      {/* Modal de creación / edición */}
      <CampaignFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        editingCampaign={activeEditingCampaign}
        advertisers={advertisers}
        packages={packages}
        apps={apps}
        localities={localities}
      />

      {/* Vista previa ampliada del creativo */}
      <Modal
        open={Boolean(previewCampaign)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPreviewCampaign(null);
        }}
        size="lg"
        title={previewCampaign?.title ?? "Vista previa del creativo"}
        description={
          previewCampaign
            ? `${AD_PLACEMENT_LABELS[previewCampaign.placement]} · ${
                previewCampaign.is_house_ad
                  ? "Promoción cruzada"
                  : (previewCampaign.advertiser_name ?? "Sin anunciante")
              }`
            : undefined
        }
        footer={
          previewCampaign ? (
            <>
              <AuroraButton
                variant="secondary"
                onClick={() => setPreviewCampaign(null)}
              >
                Cerrar
              </AuroraButton>
              {isRenderableImageUrl(previewCampaign.image_url) ? (
                <a
                  href={previewCampaign.image_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <AuroraButton variant="primary" rightIcon="externalLink">
                    Abrir imagen original
                  </AuroraButton>
                </a>
              ) : null}
            </>
          ) : null
        }
      >
        {previewCampaign && isRenderableImageUrl(previewCampaign.image_url) ? (
          <div className="space-y-4">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-border bg-secondary/40">
              <Image
                src={previewCampaign.image_url}
                alt={previewCampaign.title}
                fill
                unoptimized
                className="object-contain"
              />
            </div>
            <div className="grid gap-3 rounded-xl border border-border bg-secondary/35 p-3.5 text-xs sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Vigencia</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-foreground">
                  {formatDateAR(previewCampaign.starts_at)} a{" "}
                  {formatDateAR(previewCampaign.expires_at)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Rendimiento ({days}d)</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-foreground">
                  {formatIntegerAR(previewCampaign.impressions)} imp. ·{" "}
                  {formatIntegerAR(previewCampaign.clicks)} clics
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">CTR</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-primary">
                  {formatPercentAR(previewCampaign.ctr_pct)}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Confirmación de finalización */}
      <ConfirmationDialog
        open={Boolean(campaignToFinish)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setCampaignToFinish(null);
          }
        }}
        variant="danger"
        icon="stop"
        title={`¿Finalizar la campaña "${campaignToFinish?.title ?? ""}"?`}
        description="Se desactivará la campaña y se marcará su vencimiento con la fecha actual para detener la rotación de inmediato. Los datos históricos y métricas se conservan."
        confirmLabel="Finalizar campaña"
        loading={isMutating}
        onConfirm={confirmFinishCampaign}
      />

      {/* Confirmación de eliminación */}
      <ConfirmationDialog
        open={Boolean(campaignToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setCampaignToDelete(null);
          }
        }}
        variant="danger"
        icon="trash"
        title={`¿Eliminar la campaña "${campaignToDelete?.title ?? ""}"?`}
        description={
          <>
            Se borrará la campaña, su segmentación y el archivo en{" "}
            <code className="font-mono">core_public</code> si fue subido desde
            este panel. Esta acción no se puede deshacer.
          </>
        }
        confirmLabel="Eliminar campaña"
        loading={isMutating}
        onConfirm={confirmDeleteCampaign}
      />
    </div>
  );
}
