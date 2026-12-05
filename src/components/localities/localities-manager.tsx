"use client";

import * as React from "react";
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
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { Pagination } from "@/components/aurora/pagination";
import { SearchInput } from "@/components/aurora/search-input";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { RefreshButton } from "@/components/core/refresh-button";
import { LocalitiesRankingChart } from "@/components/localities/localities-ranking-chart";
import { LocalityFormDialog } from "@/components/localities/locality-form-dialog";
import { toggleLocalityStatusAction } from "@/modules/core/actions/localities";
import { formatIntegerAR, formatPercentAR } from "@/modules/core/formatters";
import type {
  CoreLocalityWithStats,
  LocalitiesAnalyticsData,
} from "@/modules/core/types";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<CoreLocalityWithStats>();

const STATUS_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todas" },
  { value: "active", label: "Activas" },
  { value: "inactive", label: "Inactivas" },
];

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: "users_desc", label: "Más usuarios primero" },
  { value: "active_desc", label: "Más activos (30 días)" },
  { value: "name_asc", label: "Nombre (A-Z)" },
];

export interface LocalitiesManagerProps {
  analytics: LocalitiesAnalyticsData;
  scopeLabel: string;
}

export function LocalitiesManager({
  analytics,
  scopeLabel,
}: LocalitiesManagerProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState("users_desc");
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingLocality, setEditingLocality] =
    React.useState<CoreLocalityWithStats | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    React.useState<CoreLocalityWithStats | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const maxLocalityUsers = React.useMemo(
    () =>
      Math.max(
        ...analytics.localities.map((loc) => loc.registered_users),
        1
      ),
    [analytics.localities]
  );

  const filteredLocalities = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = analytics.localities.filter((loc) => {
      if (statusFilter === "active" && !loc.is_active) return false;
      if (statusFilter === "inactive" && loc.is_active) return false;
      if (!query) return true;
      return (
        loc.name.toLowerCase().includes(query) ||
        loc.id.toLowerCase().includes(query) ||
        loc.province.toLowerCase().includes(query) ||
        loc.country.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name_asc") {
        return a.name.localeCompare(b.name, "es-AR");
      }
      if (sortBy === "active_desc") {
        if (b.active_users_30d !== a.active_users_30d) {
          return b.active_users_30d - a.active_users_30d;
        }
        return a.name.localeCompare(b.name, "es-AR");
      }
      if (b.registered_users !== a.registered_users) {
        return b.registered_users - a.registered_users;
      }
      return a.name.localeCompare(b.name, "es-AR");
    });
  }, [analytics.localities, search, statusFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLocalities.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedLocalities = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLocalities.slice(start, start + PAGE_SIZE);
  }, [filteredLocalities, safePage]);

  const hasActiveFilters = search.trim().length > 0 || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  const handleOpenCreate = React.useCallback(() => {
    setEditingLocality(null);
    setDialogOpen(true);
  }, []);

  const handleOpenEdit = React.useCallback(
    (locality: CoreLocalityWithStats) => {
      setEditingLocality(locality);
      setDialogOpen(true);
    },
    []
  );

  const handleToggleStatus = React.useCallback(
    (locality: CoreLocalityWithStats) => {
      if (locality.is_active) {
        setConfirmDeactivate(locality);
        return;
      }

      startTransition(async () => {
        const result = await toggleLocalityStatusAction({
          id: locality.id,
          is_active: true,
        });
        if (result.ok) {
          notifySuccess(result.message);
        } else {
          notifyError("No se pudo activar la localidad", {
            description: result.error,
          });
        }
      });
    },
    []
  );

  function confirmDeactivation() {
    if (!confirmDeactivate) return;
    const target = confirmDeactivate;

    startTransition(async () => {
      const result = await toggleLocalityStatusAction({
        id: target.id,
        is_active: false,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo desactivar la localidad", {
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
          header: "Localidad",
          cell: ({ row }) => (
            <div className="flex min-w-44 items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary">
                <AppIcon name="mapPin" size="sm" />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="truncate font-semibold text-foreground">
                  {row.original.name}
                </p>
                <code className="inline-block rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {row.original.id}
                </code>
              </div>
            </div>
          ),
        }),
        columnHelper.accessor("province", {
          header: "Provincia y país",
          cell: ({ row }) => (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-foreground">{row.original.province}</span>
              <span className="rounded-md border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                {row.original.country}
              </span>
            </div>
          ),
        }),
        columnHelper.accessor("registered_users", {
          header: "Usuarios",
          cell: ({ row }) => {
            const loc = row.original;
            const barWidth =
              loc.registered_users > 0
                ? Math.max(
                    6,
                    Math.round((loc.registered_users / maxLocalityUsers) * 100)
                  )
                : 0;
            return (
              <div className="min-w-44 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                  <span className="font-semibold text-foreground">
                    {formatIntegerAR(loc.registered_users)}
                  </span>
                  <span className="text-muted-foreground">
                    {formatPercentAR(loc.registered_pct)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("active_users_30d", {
          header: "Activos (30d)",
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
            const locality = row.original;
            return (
              <div className="flex items-center justify-end gap-1.5">
                <IconButton
                  icon="edit"
                  size="sm"
                  variant="ghost"
                  label={`Editar ${locality.name}`}
                  onClick={() => handleOpenEdit(locality)}
                />
                <AuroraButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon="power"
                  disabled={isMutating}
                  onClick={() => handleToggleStatus(locality)}
                >
                  {locality.is_active ? "Desactivar" : "Activar"}
                </AuroraButton>
              </div>
            );
          },
        }),
      ]),
    [handleOpenEdit, handleToggleStatus, isMutating, maxLocalityUsers]
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Encabezado */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
            Localidades
          </h1>
          <p className="text-sm text-muted-foreground">
            Distribución territorial y catálogo en{" "}
            <code className="font-mono text-xs">core.localities</code> para{" "}
            <span className="font-medium text-foreground">{scopeLabel}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <RefreshButton label="Actualizar" />
          <AuroraButton
            type="button"
            variant="primary"
            size="md"
            leftIcon="plus"
            onClick={handleOpenCreate}
          >
            Nueva localidad
          </AuroraButton>
        </div>
      </header>

      {/* Cuatro indicadores superiores */}
      <section
        aria-label="Resumen territorial"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AnimatedContent delay={0}>
          <MetricCard
            title="Total de localidades"
            value={analytics.totalLocalities}
            icon="localities"
            accent="primary"
            description={`${formatIntegerAR(analytics.activeLocalities)} activas · ${formatIntegerAR(analytics.inactiveLocalities)} inactivas`}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={45}>
          <MetricCard
            title="Usuarios con localidad"
            value={analytics.identifiedUsers}
            icon="users"
            accent="turquoise"
            description={`${formatPercentAR(analytics.identifiedPct)} de ${formatIntegerAR(analytics.totalProfiles)} perfiles`}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={90}>
          <MetricCard
            title="Localidad líder"
            value={
              analytics.leaderLocality
                ? analytics.leaderLocality.name
                : "Sin datos"
            }
            animateValue={false}
            icon="crown"
            accent="info"
            description={
              analytics.leaderLocality
                ? `${formatIntegerAR(analytics.leaderLocality.users)} usuarios (${formatPercentAR(analytics.leaderLocality.pct)})`
                : "Todavía no hay usuarios con localidad"
            }
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={135}>
          <MetricCard
            title="Sin identificar"
            value={analytics.unidentifiedUsers}
            icon="alertTriangle"
            accent={analytics.unidentifiedUsers > 0 ? "amber" : "success"}
            description={`${formatPercentAR(analytics.unidentifiedPct)} sin localidad asignada`}
            className="h-full"
          />
        </AnimatedContent>
      </section>

      {/* Ranking territorial Apache ECharts */}
      <LocalitiesRankingChart analytics={analytics} scopeLabel={scopeLabel} />

      {/* Barra de búsqueda y filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar por nombre, slug o provincia"
              aria-label="Buscar localidades"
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
              ariaLabel="Filtrar localidades por estado"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-3">
            <FilterSelect
              value={sortBy}
              onValueChange={(next) => {
                setSortBy(next);
                setPage(1);
              }}
              options={SORT_OPTIONS}
              icon="sort"
              ariaLabel="Ordenar localidades"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredLocalities.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(analytics.localities.length)}
            </strong>{" "}
            {analytics.localities.length === 1 ? "localidad" : "localidades"} ·
            Baja lógica sin borrado físico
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

      {/* Tabla de localidades */}
      <DataTable
        data={paginatedLocalities}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Distribución y catálogo de localidades"
        emptyIcon="localities"
        emptyTitle={
          analytics.localities.length === 0
            ? "Todavía no hay localidades registradas"
            : "No se encontraron localidades con esos filtros"
        }
        emptyDescription={
          analytics.localities.length === 0
            ? "Creá la primera localidad para habilitar segmentación territorial en usuarios y campañas."
            : "Probá limpiando la búsqueda o el filtro de estado."
        }
        emptyAction={
          analytics.localities.length === 0 ? (
            <AuroraButton
              variant="primary"
              leftIcon="plus"
              onClick={handleOpenCreate}
            >
              Crear localidad
            </AuroraButton>
          ) : (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          )
        }
        renderMobileCard={(loc) => {
          const barWidth =
            loc.registered_users > 0
              ? Math.max(
                  6,
                  Math.round((loc.registered_users / maxLocalityUsers) * 100)
                )
              : 0;
          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-semibold text-foreground">
                    {loc.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px]">
                      {loc.id}
                    </code>
                    <span>
                      {loc.province}, {loc.country}
                    </span>
                  </div>
                </div>

                <StatusBadge
                  tone={loc.is_active ? "success" : "neutral"}
                  label={loc.is_active ? "Activa" : "Inactiva"}
                />
              </div>

              <div className="space-y-1.5 rounded-lg bg-secondary/45 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Usuarios registrados
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatIntegerAR(loc.registered_users)} (
                    {formatPercentAR(loc.registered_pct)})
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-muted-foreground">
                    Activos últimos 30 días
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatIntegerAR(loc.active_users_30d)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border/80 pt-3">
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="edit"
                  onClick={() => handleOpenEdit(loc)}
                >
                  Editar
                </AuroraButton>
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="power"
                  disabled={isMutating}
                  onClick={() => handleToggleStatus(loc)}
                >
                  {loc.is_active ? "Desactivar" : "Activar"}
                </AuroraButton>
              </div>
            </div>
          );
        }}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredLocalities.length}
          itemLabel="localidades"
          onPageChange={setPage}
        />
      ) : null}

      <LocalityFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingLocality={editingLocality}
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
        title={`¿Desactivar la localidad "${confirmDeactivate?.name ?? ""}"?`}
        description={
          <>
            No se borra el registro para conservar referencias históricas en{" "}
            <code className="font-mono">core.profiles</code> y{" "}
            <code className="font-mono">core.user_activity_daily</code>.
          </>
        }
        confirmLabel="Desactivar localidad"
        loading={isMutating}
        onConfirm={confirmDeactivation}
      />
    </div>
  );
}
