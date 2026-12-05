"use client";

import * as React from "react";
import { AdvertiserFormDialog } from "@/components/ads/advertiser-form-dialog";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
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
import { changeAdvertiserBillingStatusAction } from "@/modules/core/actions/ads";
import {
  ADVERTISER_BILLING_LABELS,
  buildWhatsAppUrl,
} from "@/modules/core/ads-constants";
import type {
  AdvertiserBillingStatus,
  CoreAdvertiser,
} from "@/modules/core/ads-types";
import { formatIntegerAR } from "@/modules/core/formatters";
import type { CoreLocality } from "@/modules/core/types";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<CoreAdvertiser>();

const BILLING_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "active", label: "Al día" },
  { value: "pending", label: "Pendiente" },
  { value: "paused", label: "Pausado" },
];

function getBillingTone(status: AdvertiserBillingStatus): StatusBadgeTone {
  if (status === "active") return "success";
  if (status === "pending") return "warning";
  return "neutral";
}

export interface AdvertisersTabProps {
  advertisers: CoreAdvertiser[];
  localities: CoreLocality[];
  externalCreateOpen?: boolean;
  onExternalCreateOpenChange?: (open: boolean) => void;
}

export function AdvertisersTab({
  advertisers,
  localities,
  externalCreateOpen = false,
  onExternalCreateOpenChange,
}: AdvertisersTabProps) {
  const [search, setSearch] = React.useState("");
  const [billingFilter, setBillingFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingAdvertiser, setEditingAdvertiser] =
    React.useState<CoreAdvertiser | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const isFormOpen = dialogOpen || externalCreateOpen;
  const activeEditingAdvertiser = externalCreateOpen ? null : editingAdvertiser;

  function handleFormOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDialogOpen(false);
      setEditingAdvertiser(null);
      onExternalCreateOpenChange?.(false);
    }
  }

  function openCreateDialog() {
    setEditingAdvertiser(null);
    setDialogOpen(true);
  }

  function clearFilters() {
    setSearch("");
    setBillingFilter("all");
    setPage(1);
  }

  const hasActiveFilters = search.trim().length > 0 || billingFilter !== "all";

  const filteredAdvertisers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return advertisers.filter((adv) => {
      if (billingFilter !== "all" && adv.billing_status !== billingFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        adv.business_name.toLowerCase().includes(q) ||
        (adv.contact_name ?? "").toLowerCase().includes(q) ||
        (adv.whatsapp ?? "").toLowerCase().includes(q) ||
        (adv.locality_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [advertisers, search, billingFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAdvertisers.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedAdvertisers = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAdvertisers.slice(start, start + PAGE_SIZE);
  }, [filteredAdvertisers, safePage]);

  const handleBillingChange = React.useCallback(
    (advertiser: CoreAdvertiser, nextStatus: AdvertiserBillingStatus) => {
      if (advertiser.billing_status === nextStatus) return;
      startTransition(async () => {
        const result = await changeAdvertiserBillingStatusAction({
          id: advertiser.id,
          billing_status: nextStatus,
        });
        if (result.ok) {
          notifySuccess(result.message);
        } else {
          notifyError("No se pudo actualizar el estado de cobro", {
            description: result.error,
          });
        }
      });
    },
    []
  );

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor("business_name", {
        header: "Nombre comercial",
        cell: ({ row }) => (
          <div className="min-w-44 space-y-0.5">
            <p className="font-semibold text-foreground">
              {row.original.business_name}
            </p>
            {row.original.notes ? (
              <p className="max-w-xs truncate text-xs text-muted-foreground">
                {row.original.notes}
              </p>
            ) : null}
          </div>
        ),
      }),
      columnHelper.accessor("contact_name", {
        header: "Contacto",
        cell: (info) => (
          <span className="text-sm text-muted-foreground">
            {info.getValue() || "Sin contacto"}
          </span>
        ),
      }),
      columnHelper.accessor("whatsapp", {
        header: "WhatsApp",
        cell: (info) => {
          const raw = info.getValue();
          const waUrl = buildWhatsAppUrl(raw);
          if (!raw) {
            return (
              <span className="text-xs text-muted-foreground">Sin número</span>
            );
          }
          if (!waUrl) {
            return (
              <span className="font-mono text-xs tabular-nums">{raw}</span>
            );
          }
          return (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-primary tabular-nums hover:underline"
            >
              <span>{raw}</span>
              <AppIcon name="externalLink" size="xs" />
            </a>
          );
        },
      }),
      columnHelper.accessor("locality_name", {
        header: "Localidad",
        cell: (info) => (
          <span className="text-xs text-muted-foreground">
            {info.getValue() || "Sin localidad"}
          </span>
        ),
      }),
      columnHelper.accessor("billing_status", {
        header: "Estado de cobro",
        cell: (info) => {
          const status = info.getValue();
          return (
            <StatusBadge
              tone={getBillingTone(status)}
              label={ADVERTISER_BILLING_LABELS[status]}
            />
          );
        },
      }),
      columnHelper.accessor("campaigns_count", {
        header: "Campañas",
        cell: (info) => (
          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
            {formatIntegerAR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Acciones</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <IconButton
                icon="edit"
                size="sm"
                variant="ghost"
                label={`Editar ${item.business_name}`}
                onClick={() => {
                  setEditingAdvertiser(item);
                  setDialogOpen(true);
                }}
              />

              <AuroraDropdownMenu>
                <AuroraDropdownTrigger
                  render={
                    <IconButton
                      icon="moreVertical"
                      size="sm"
                      variant="ghost"
                      disabled={isMutating}
                      label={`Cambiar estado de cobro de ${item.business_name}`}
                    />
                  }
                />
                <AuroraDropdownContent align="end" className="w-48">
                  <AuroraDropdownItem
                    icon="edit"
                    onClick={() => {
                      setEditingAdvertiser(item);
                      setDialogOpen(true);
                    }}
                  >
                    Editar anunciante
                  </AuroraDropdownItem>
                  <AuroraDropdownSeparator />
                  <AuroraDropdownItem
                    icon="checkCircle"
                    disabled={isMutating || item.billing_status === "active"}
                    onClick={() => handleBillingChange(item, "active")}
                  >
                    Marcar al día
                  </AuroraDropdownItem>
                  <AuroraDropdownItem
                    icon="clock"
                    disabled={isMutating || item.billing_status === "pending"}
                    onClick={() => handleBillingChange(item, "pending")}
                  >
                    Marcar pendiente
                  </AuroraDropdownItem>
                  <AuroraDropdownItem
                    icon="pause"
                    disabled={isMutating || item.billing_status === "paused"}
                    onClick={() => handleBillingChange(item, "paused")}
                  >
                    Pausar cobro
                  </AuroraDropdownItem>
                </AuroraDropdownContent>
              </AuroraDropdownMenu>
            </div>
          );
        },
      }),
    ]),
    [handleBillingChange, isMutating]
  );

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar comercio, contacto, WhatsApp o localidad"
              aria-label="Buscar anunciantes"
            />
          </div>
          <div className="md:col-span-4">
            <FilterSelect
              value={billingFilter}
              onValueChange={(next) => {
                setBillingFilter(next);
                setPage(1);
              }}
              options={BILLING_FILTER_OPTIONS}
              icon="filter"
              ariaLabel="Filtrar por estado de cobro"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredAdvertisers.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(advertisers.length)}
            </strong>{" "}
            {advertisers.length === 1 ? "anunciante" : "anunciantes"}
          </span>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold text-primary hover:underline"
            >
              <AppIcon name="close" size="xs" />
              <span>Limpiar filtros</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabla */}
      <DataTable
        data={paginatedAdvertisers}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Listado de anunciantes"
        emptyIcon="users"
        emptyTitle={
          advertisers.length === 0
            ? "Todavía no hay anunciantes registrados"
            : "No se encontraron anunciantes con esos filtros"
        }
        emptyDescription={
          advertisers.length === 0
            ? "Creá el primer anunciante para asociarlo a campañas pagas."
            : "Probá limpiando la búsqueda o el filtro de cobro."
        }
        emptyAction={
          advertisers.length === 0 ? (
            <AuroraButton
              variant="primary"
              leftIcon="plus"
              onClick={openCreateDialog}
            >
              Crear anunciante
            </AuroraButton>
          ) : (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          )
        }
        renderMobileCard={(item) => {
          const waUrl = buildWhatsAppUrl(item.whatsapp);
          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-semibold text-foreground">
                    {item.business_name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.contact_name || "Sin contacto"} ·{" "}
                    {item.locality_name || "Sin localidad"}
                  </p>
                </div>
                <StatusBadge
                  tone={getBillingTone(item.billing_status)}
                  label={ADVERTISER_BILLING_LABELS[item.billing_status]}
                />
              </div>

              {item.notes ? (
                <p className="text-xs text-muted-foreground">{item.notes}</p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {item.whatsapp ? (
                  waUrl ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono font-medium text-primary hover:underline"
                    >
                      <span>{item.whatsapp}</span>
                      <AppIcon name="externalLink" size="xs" />
                    </a>
                  ) : (
                    <span className="font-mono text-muted-foreground">
                      {item.whatsapp}
                    </span>
                  )
                ) : (
                  <span className="text-muted-foreground">Sin WhatsApp</span>
                )}

                <span className="font-mono text-muted-foreground tabular-nums">
                  {formatIntegerAR(item.campaigns_count)}{" "}
                  {item.campaigns_count === 1 ? "campaña" : "campañas"}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 pt-3">
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="edit"
                  onClick={() => {
                    setEditingAdvertiser(item);
                    setDialogOpen(true);
                  }}
                >
                  Editar
                </AuroraButton>
                {item.billing_status !== "active" ? (
                  <AuroraButton
                    variant="tertiary"
                    size="sm"
                    disabled={isMutating}
                    onClick={() => handleBillingChange(item, "active")}
                  >
                    Marcar al día
                  </AuroraButton>
                ) : (
                  <AuroraButton
                    variant="tertiary"
                    size="sm"
                    disabled={isMutating}
                    onClick={() => handleBillingChange(item, "pending")}
                  >
                    Marcar pendiente
                  </AuroraButton>
                )}
              </div>
            </div>
          );
        }}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredAdvertisers.length}
          itemLabel="anunciantes"
          onPageChange={setPage}
        />
      ) : null}

      <AdvertiserFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        editingAdvertiser={activeEditingAdvertiser}
        localities={localities}
      />
    </div>
  );
}
