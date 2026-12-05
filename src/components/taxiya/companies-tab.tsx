"use client";

import * as React from "react";
import Image from "next/image";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { ConfirmationDialog } from "@/components/aurora/confirmation-dialog";
import {
  createAuroraColumnHelper,
  DataTable,
} from "@/components/aurora/data-table";
import {
  FilterSelect,
  type FilterSelectOption,
} from "@/components/aurora/filter-select";
import { IconButton } from "@/components/aurora/icon-button";
import { Pagination } from "@/components/aurora/pagination";
import { SearchInput } from "@/components/aurora/search-input";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { CompanyFormDialog } from "@/components/taxiya/company-form-dialog";
import { isRenderableImageUrl } from "@/modules/core/ads-constants";
import { formatIntegerAR } from "@/modules/core/formatters";
import { toggleTaxiCompanyActiveAction } from "@/modules/taxiya/actions";
import type { TaxiyaCompany, TaxiyaLocality } from "@/modules/taxiya/types";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<TaxiyaCompany>();

const STATUS_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "active", label: "Activas" },
  { value: "inactive", label: "Inactivas" },
];

export interface CompaniesTabProps {
  companies: TaxiyaCompany[];
  localities: TaxiyaLocality[];
  defaultLocalityId: string | null;
  externalCreateOpen?: boolean;
  onExternalCreateOpenChange?: (open: boolean) => void;
}

export function CompaniesTab({
  companies,
  localities,
  defaultLocalityId,
  externalCreateOpen = false,
  onExternalCreateOpenChange,
}: CompaniesTabProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingCompany, setEditingCompany] =
    React.useState<TaxiyaCompany | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    React.useState<TaxiyaCompany | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const isFormOpen = dialogOpen || externalCreateOpen;
  const activeEditingCompany = externalCreateOpen ? null : editingCompany;

  function handleFormOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDialogOpen(false);
      setEditingCompany(null);
      onExternalCreateOpenChange?.(false);
    }
  }

  function openCreateDialog() {
    setEditingCompany(null);
    setDialogOpen(true);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  const hasActiveFilters = search.trim().length > 0 || statusFilter !== "all";

  const filteredCompanies = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((company) => {
      if (statusFilter === "active" && !company.is_active) return false;
      if (statusFilter === "inactive" && company.is_active) return false;
      if (!q) return true;
      return (
        company.name.toLowerCase().includes(q) ||
        company.locality_name.toLowerCase().includes(q)
      );
    });
  }, [companies, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCompanies.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedCompanies = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCompanies.slice(start, start + PAGE_SIZE);
  }, [filteredCompanies, safePage]);

  const handleToggleStatus = React.useCallback((company: TaxiyaCompany) => {
    if (company.is_active) {
      setConfirmDeactivate(company);
      return;
    }
    startTransition(async () => {
      const result = await toggleTaxiCompanyActiveAction({
        id: company.id,
        is_active: true,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo activar la empresa", {
          description: result.error,
        });
      }
    });
  }, []);

  function confirmDeactivation() {
    if (!confirmDeactivate) return;
    const target = confirmDeactivate;
    startTransition(async () => {
      const result = await toggleTaxiCompanyActiveAction({
        id: target.id,
        is_active: false,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo desactivar la empresa", {
          description: result.error,
        });
      }
      setConfirmDeactivate(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: "Empresa",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex min-w-48 items-center gap-3">
                {isRenderableImageUrl(item.logo_url) ? (
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary/40">
                    <Image
                      src={item.logo_url!}
                      alt={item.name}
                      fill
                      unoptimized
                      className="object-contain p-1"
                    />
                  </div>
                ) : (
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border text-white"
                    style={{ backgroundColor: item.badge_color }}
                  >
                    <AppIcon name="building" size="sm" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {item.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.locality_name}
                  </p>
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("badge_color", {
          header: "Color de insignia",
          cell: (info) => {
            const hex = info.getValue();
            return (
              <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/45 px-2.5 py-1">
                <span
                  aria-hidden="true"
                  className="size-3.5 rounded-full border border-black/15"
                  style={{ backgroundColor: hex }}
                />
                <code className="font-mono text-xs font-medium text-foreground uppercase">
                  {hex}
                </code>
              </div>
            );
          },
        }),
        columnHelper.accessor("locality_name", {
          header: "Localidad",
          cell: (info) => (
            <span className="text-sm text-foreground">{info.getValue()}</span>
          ),
        }),
        columnHelper.accessor("drivers_count", {
          header: "Conductores",
          cell: (info) => (
            <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
              {formatIntegerAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("is_active", {
          header: "Estado",
          cell: (info) => (
            <StatusBadge
              tone={info.getValue() ? "success" : "neutral"}
              label={info.getValue() ? "Activa" : "Inactiva"}
            />
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          enableSorting: false,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex items-center justify-end gap-1.5">
                <IconButton
                  icon="edit"
                  size="sm"
                  variant="ghost"
                  label={`Editar ${item.name}`}
                  onClick={() => {
                    setEditingCompany(item);
                    setDialogOpen(true);
                  }}
                />
                <AuroraButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon="power"
                  disabled={isMutating}
                  onClick={() => handleToggleStatus(item)}
                >
                  {item.is_active ? "Desactivar" : "Activar"}
                </AuroraButton>
              </div>
            );
          },
        }),
      ]),
    [handleToggleStatus, isMutating]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-8">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar empresa por nombre o localidad"
              aria-label="Buscar empresas"
            />
          </div>
          <div className="md:col-span-4">
            <FilterSelect
              value={statusFilter}
              onValueChange={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              options={STATUS_FILTER_OPTIONS}
              icon="filter"
              ariaLabel="Filtrar empresas por estado"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Las empresas se desactivan de forma lógica para conservar la
            asignación histórica de conductores.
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

      <DataTable
        data={paginatedCompanies}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Empresas y flotas de TaxiYa"
        emptyIcon="building"
        emptyTitle={
          companies.length === 0
            ? "Todavía no hay empresas registradas en este alcance"
            : "No se encontraron empresas con esos filtros"
        }
        emptyDescription={
          companies.length === 0
            ? "Creá una empresa para agrupar conductores con insignia propia en localidades que operen con flotas."
            : "Probá limpiando los filtros activos."
        }
        emptyAction={
          companies.length === 0 ? (
            <AuroraButton
              variant="primary"
              leftIcon="plus"
              onClick={openCreateDialog}
            >
              Crear empresa
            </AuroraButton>
          ) : (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          )
        }
        renderMobileCard={(item) => (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {isRenderableImageUrl(item.logo_url) ? (
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary/40">
                    <Image
                      src={item.logo_url!}
                      alt={item.name}
                      fill
                      unoptimized
                      className="object-contain p-1"
                    />
                  </div>
                ) : (
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: item.badge_color }}
                  >
                    <AppIcon name="building" size="sm" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {item.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.locality_name} ·{" "}
                    <span className="font-mono uppercase">
                      {item.badge_color}
                    </span>
                  </p>
                </div>
              </div>
              <StatusBadge
                tone={item.is_active ? "success" : "neutral"}
                label={item.is_active ? "Activa" : "Inactiva"}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Conductores asignados</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {formatIntegerAR(item.drivers_count)}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border/80 pt-3">
              <AuroraButton
                variant="secondary"
                size="sm"
                leftIcon="edit"
                onClick={() => {
                  setEditingCompany(item);
                  setDialogOpen(true);
                }}
              >
                Editar
              </AuroraButton>
              <AuroraButton
                variant="secondary"
                size="sm"
                leftIcon="power"
                disabled={isMutating}
                onClick={() => handleToggleStatus(item)}
              >
                {item.is_active ? "Desactivar" : "Activar"}
              </AuroraButton>
            </div>
          </div>
        )}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredCompanies.length}
          itemLabel="empresas"
          onPageChange={setPage}
        />
      ) : null}

      <CompanyFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        editingCompany={activeEditingCompany}
        localities={localities}
        defaultLocalityId={defaultLocalityId}
      />

      <ConfirmationDialog
        open={Boolean(confirmDeactivate)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) setConfirmDeactivate(null);
        }}
        variant="danger"
        icon="power"
        title={`¿Desactivar la empresa "${confirmDeactivate?.name ?? ""}"?`}
        description="No se borra el registro para conservar referencias históricas de los conductores ya asignados."
        confirmLabel="Desactivar empresa"
        loading={isMutating}
        onConfirm={confirmDeactivation}
      />
    </div>
  );
}
