"use client";

import * as React from "react";
import { PackageFormDialog } from "@/components/ads/package-form-dialog";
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
import { toggleAdPackageActiveAction } from "@/modules/core/actions/ads";
import type { CoreAdPackage } from "@/modules/core/ads-types";
import { formatIntegerAR, formatUsdAR } from "@/modules/core/formatters";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<CoreAdPackage>();

const STATUS_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
];

export interface PackagesTabProps {
  packages: CoreAdPackage[];
  externalCreateOpen?: boolean;
  onExternalCreateOpenChange?: (open: boolean) => void;
}

export function PackagesTab({
  packages,
  externalCreateOpen = false,
  onExternalCreateOpenChange,
}: PackagesTabProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingPackage, setEditingPackage] =
    React.useState<CoreAdPackage | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    React.useState<CoreAdPackage | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const isFormOpen = dialogOpen || externalCreateOpen;
  const activeEditingPackage = externalCreateOpen ? null : editingPackage;

  function handleFormOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDialogOpen(false);
      setEditingPackage(null);
      onExternalCreateOpenChange?.(false);
    }
  }

  function openCreateDialog() {
    setEditingPackage(null);
    setDialogOpen(true);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  const hasActiveFilters = search.trim().length > 0 || statusFilter !== "all";

  const filteredPackages = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((pkg) => {
      if (statusFilter === "active" && !pkg.is_active) return false;
      if (statusFilter === "inactive" && pkg.is_active) return false;
      if (!q) return true;
      return (
        pkg.name.toLowerCase().includes(q) ||
        pkg.id.toLowerCase().includes(q) ||
        (pkg.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [packages, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPackages.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedPackages = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredPackages.slice(start, start + PAGE_SIZE);
  }, [filteredPackages, safePage]);

  const handleToggle = React.useCallback((pkg: CoreAdPackage) => {
    if (pkg.is_active) {
      setConfirmDeactivate(pkg);
      return;
    }

    startTransition(async () => {
      const result = await toggleAdPackageActiveAction({
        id: pkg.id,
        is_active: true,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo activar el paquete", {
          description: result.error,
        });
      }
    });
  }, []);

  function confirmDeactivation() {
    if (!confirmDeactivate) return;
    const target = confirmDeactivate;

    startTransition(async () => {
      const result = await toggleAdPackageActiveAction({
        id: target.id,
        is_active: false,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo desactivar el paquete", {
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
        header: "Paquete",
        cell: ({ row }) => (
          <div className="min-w-44 space-y-0.5">
            <p className="font-semibold text-foreground">{row.original.name}</p>
            <p className="max-w-xs truncate text-xs text-muted-foreground">
              {row.original.description || "Sin descripción"}
            </p>
          </div>
        ),
      }),
      columnHelper.accessor("id", {
        header: "Slug",
        cell: (info) => (
          <code className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs text-muted-foreground">
            {info.getValue()}
          </code>
        ),
      }),
      columnHelper.accessor("max_apps", {
        header: "Máx. aplicaciones",
        cell: (info) => (
          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
            {formatIntegerAR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("suggested_price_usd", {
        header: "Precio sugerido",
        cell: (info) => (
          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
            {formatUsdAR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("priority_weight", {
        header: "Peso",
        cell: (info) => (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            x{formatIntegerAR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("is_active", {
        header: "Estado",
        cell: (info) => (
          <StatusBadge
            tone={info.getValue() ? "success" : "neutral"}
            label={info.getValue() ? "Activo" : "Inactivo"}
          />
        ),
      }),
      columnHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Acciones</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const pkg = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              <IconButton
                icon="edit"
                size="sm"
                variant="ghost"
                label={`Editar paquete ${pkg.name}`}
                onClick={() => {
                  setEditingPackage(pkg);
                  setDialogOpen(true);
                }}
              />
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                leftIcon="power"
                disabled={isMutating}
                onClick={() => handleToggle(pkg)}
              >
                {pkg.is_active ? "Desactivar" : "Activar"}
              </AuroraButton>
            </div>
          );
        },
      }),
    ]),
    [handleToggle, isMutating]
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
              placeholder="Buscar paquete por nombre, slug o descripción"
              aria-label="Buscar paquetes"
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
              ariaLabel="Filtrar paquetes por estado"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Los paquetes se desactivan de forma lógica para preservar campañas
            históricas.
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
        data={paginatedPackages}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Listado de paquetes publicitarios"
        emptyIcon="package"
        emptyTitle={
          packages.length === 0
            ? "Todavía no hay paquetes registrados"
            : "No se encontraron paquetes con esos filtros"
        }
        emptyDescription={
          packages.length === 0
            ? "Definí paquetes comerciales en core.ad_packages para agilizar la carga de campañas."
            : "Probá limpiando el buscador o el filtro de estado."
        }
        emptyAction={
          packages.length === 0 ? (
            <AuroraButton
              variant="primary"
              leftIcon="plus"
              onClick={openCreateDialog}
            >
              Crear paquete
            </AuroraButton>
          ) : (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          )
        }
        renderMobileCard={(pkg) => (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="truncate font-semibold text-foreground">
                  {pkg.name}
                </p>
                <code className="inline-block rounded-md bg-secondary px-2 py-0.5 font-mono text-xs text-muted-foreground">
                  {pkg.id}
                </code>
              </div>
              <StatusBadge
                tone={pkg.is_active ? "success" : "neutral"}
                label={pkg.is_active ? "Activo" : "Inactivo"}
              />
            </div>

            {pkg.description ? (
              <p className="text-xs text-muted-foreground">{pkg.description}</p>
            ) : null}

            <div className="grid grid-cols-3 gap-2 rounded-lg bg-secondary/45 p-2.5 text-xs">
              <div>
                <p className="text-[11px] text-muted-foreground">Máx. apps</p>
                <p className="font-mono font-semibold tabular-nums text-foreground">
                  {formatIntegerAR(pkg.max_apps)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Tarifa</p>
                <p className="font-mono font-semibold tabular-nums text-foreground">
                  {formatUsdAR(pkg.suggested_price_usd)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Peso</p>
                <p className="font-mono font-semibold tabular-nums text-foreground">
                  x{formatIntegerAR(pkg.priority_weight)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border/80 pt-3">
              <AuroraButton
                variant="secondary"
                size="sm"
                leftIcon="edit"
                onClick={() => {
                  setEditingPackage(pkg);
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
                onClick={() => handleToggle(pkg)}
              >
                {pkg.is_active ? "Desactivar" : "Activar"}
              </AuroraButton>
            </div>
          </div>
        )}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredPackages.length}
          itemLabel="paquetes"
          onPageChange={setPage}
        />
      ) : null}

      <PackageFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        editingPackage={activeEditingPackage}
      />

      <ConfirmationDialog
        open={Boolean(confirmDeactivate)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setConfirmDeactivate(null);
          }
        }}
        variant="danger"
        icon="power"
        title={`¿Desactivar el paquete "${confirmDeactivate?.name ?? ""}"?`}
        description="Dejará de ofrecerse al crear campañas nuevas, pero se conservará en las campañas históricas que ya lo referencian."
        confirmLabel="Desactivar paquete"
        loading={isMutating}
        onConfirm={confirmDeactivation}
      />
    </div>
  );
}
