"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { AppFormDialog } from "@/components/apps/app-form-dialog";
import { AppIcon } from "@/components/aurora/app-icon";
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
import { EmptyState } from "@/components/aurora/empty-state";
import { FilterSelect } from "@/components/aurora/filter-select";
import { IconButton } from "@/components/aurora/icon-button";
import { MetricCard } from "@/components/aurora/metric-card";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { SpotlightSurface } from "@/components/aurora/motion/spotlight-surface";
import { Pagination } from "@/components/aurora/pagination";
import { SearchInput } from "@/components/aurora/search-input";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { RefreshButton } from "@/components/core/refresh-button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { changeAppStatusAction } from "@/modules/core/actions/apps";
import {
  formatDateAR,
  formatDateTimeAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import type { AppStatus, CoreAppWithStats } from "@/modules/core/types";

type StatusFilter = "all" | AppStatus;
type SortOption = "name" | "registered" | "active30d" | "updated";
type ViewMode = "cards" | "table";

const PAGE_SIZE = 10;
const columnHelper = createAuroraColumnHelper<CoreAppWithStats>();

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activa" },
  { value: "maintenance", label: "En mantenimiento" },
  { value: "disabled", label: "Desactivada" },
];

const SORT_OPTIONS = [
  { value: "name", label: "Nombre (A-Z)" },
  { value: "registered", label: "Usuarios registrados" },
  { value: "active30d", label: "Activos (30 días)" },
  { value: "updated", label: "Última actualización" },
];

function renderAppStatusBadge(status: AppStatus) {
  if (status === "active") {
    return <StatusBadge tone="success" label="Activa" />;
  }
  if (status === "maintenance") {
    return <StatusBadge tone="warning" label="En mantenimiento" />;
  }
  return <StatusBadge tone="error" label="Desactivada" />;
}

interface PendingStatusChange {
  app: CoreAppWithStats;
  targetStatus: "maintenance" | "disabled";
}

interface AppsManagerProps {
  apps: CoreAppWithStats[];
}

export function AppsManager({ apps }: AppsManagerProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [sortBy, setSortBy] = React.useState<SortOption>("name");
  const [viewMode, setViewMode] = React.useState<ViewMode>(
    apps.length <= 6 ? "cards" : "table"
  );
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingApp, setEditingApp] = React.useState<CoreAppWithStats | null>(
    null
  );
  const [pendingStatus, setPendingStatus] =
    React.useState<PendingStatusChange | null>(null);
  const [maintenanceNote, setMaintenanceNote] = React.useState("");
  const [isMutating, startTransition] = React.useTransition();

  const summary = React.useMemo(() => {
    let activeCount = 0;
    let nonActiveCount = 0;
    let totalMemberships = 0;
    for (const app of apps) {
      if (app.status === "active") {
        activeCount += 1;
      } else {
        nonActiveCount += 1;
      }
      totalMemberships += app.registered_users;
    }
    return {
      totalApps: apps.length,
      activeCount,
      nonActiveCount,
      totalMemberships,
    };
  }, [apps]);

  const filteredAndSortedApps = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = apps.filter((app) => {
      if (statusFilter !== "all" && app.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        app.name.toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q) ||
        (app.package_name ?? "").toLowerCase().includes(q) ||
        (app.schema_name ?? "").toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "registered") {
        return b.registered_users - a.registered_users;
      }
      if (sortBy === "active30d") {
        return b.active_users_30d - a.active_users_30d;
      }
      if (sortBy === "updated") {
        return Date.parse(b.updated_at || "0") - Date.parse(a.updated_at || "0");
      }
      return a.name.localeCompare(b.name, "es-AR");
    });
  }, [apps, search, sortBy, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedApps.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedApps = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAndSortedApps.slice(start, start + PAGE_SIZE);
  }, [filteredAndSortedApps, safePage]);

  const hasActiveFilters = search.trim().length > 0 || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  const handleRequestStatusChange = React.useCallback(
    (app: CoreAppWithStats, targetStatus: AppStatus) => {
      if (app.status === targetStatus) return;

      if (targetStatus === "active") {
        startTransition(async () => {
          const result = await changeAppStatusAction({
            id: app.id,
            status: "active",
          });
          if (result.ok) {
            notifySuccess(result.message);
          } else {
            notifyError("No se pudo activar la aplicación", {
              description: result.error,
            });
          }
        });
        return;
      }

      setMaintenanceNote(app.maintenance_message ?? "");
      setPendingStatus({ app, targetStatus });
    },
    []
  );

  function confirmStatusChange() {
    if (!pendingStatus) return;
    const { app, targetStatus } = pendingStatus;

    startTransition(async () => {
      const result = await changeAppStatusAction({
        id: app.id,
        status: targetStatus,
        maintenance_message:
          targetStatus === "maintenance" ? maintenanceNote : undefined,
      });

      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo cambiar el estado", {
          description: result.error,
        });
      }

      setPendingStatus(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: "Aplicación",
          cell: ({ row }) => {
            const app = row.original;
            return (
              <div className="flex min-w-52 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary">
                  <AppIcon name="app" size="md" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <Link
                    href={`/aplicaciones/${encodeURIComponent(app.id)}`}
                    className="block truncate font-display text-sm font-bold text-foreground transition-colors hover:text-primary"
                  >
                    {app.name}
                  </Link>
                  <code className="block truncate font-mono text-[11px] text-muted-foreground">
                    {app.id}
                  </code>
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("status", {
          header: "Estado",
          cell: (info) => renderAppStatusBadge(info.getValue()),
        }),
        columnHelper.accessor("min_version", {
          header: "Versión y técnico",
          cell: ({ row }) => {
            const app = row.original;
            return (
              <div className="min-w-44 space-y-0.5 font-mono text-xs">
                <p className="font-semibold text-foreground tabular-nums">
                  {app.min_version}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {app.package_name || "Sin paquete"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  esquema: {app.schema_name || "core"}
                </p>
              </div>
            );
          },
        }),
        columnHelper.accessor("registered_users", {
          header: "Usuarios y planes",
          cell: ({ row }) => {
            const app = row.original;
            return (
              <div className="min-w-48 space-y-1 text-xs">
                <div className="flex items-center gap-3 font-mono tabular-nums">
                  <span>
                    <strong className="text-foreground">
                      {formatIntegerAR(app.registered_users)}
                    </strong>{" "}
                    <span className="text-muted-foreground">reg.</span>
                  </span>
                  <span className="text-border">·</span>
                  <span>
                    <strong className="text-[#0E7A65] dark:text-[#20D9C2]">
                      {formatIntegerAR(app.active_users_30d)}
                    </strong>{" "}
                    <span className="text-muted-foreground">activos 30d</span>
                  </span>
                </div>
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  Gratis {formatIntegerAR(app.memberships.byPlan.free)} · Sin
                  anuncios {formatIntegerAR(app.memberships.byPlan.no_ads)} ·
                  Premium {formatIntegerAR(app.memberships.byPlan.premium)}
                </p>
              </div>
            );
          },
        }),
        columnHelper.accessor("updated_at", {
          header: "Fechas",
          cell: ({ row }) => (
            <div className="min-w-36 space-y-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
              <p>Alta: {formatDateAR(row.original.created_at)}</p>
              <p>Act.: {formatDateTimeAR(row.original.updated_at)}</p>
            </div>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="block text-right">Acciones</span>,
          enableSorting: false,
          cell: ({ row }) => {
            const app = row.original;
            const detailHref = `/aplicaciones/${encodeURIComponent(app.id)}`;

            return (
              <div className="flex items-center justify-end gap-1">
                <Link
                  href={detailHref}
                  className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-[color-mix(in_srgb,var(--aurora-primary)_10%,transparent)]"
                >
                  Ver detalle
                </Link>
                <IconButton
                  icon="edit"
                  size="sm"
                  variant="ghost"
                  label={`Editar ${app.name}`}
                  tooltip="Editar"
                  onClick={() => {
                    setEditingApp(app);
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
                        label={`Más acciones para ${app.name}`}
                        tooltip="Más acciones"
                      />
                    }
                  />
                  <AuroraDropdownContent align="end">
                    <AuroraDropdownItem
                      icon="externalLink"
                      onClick={() => router.push(detailHref)}
                    >
                      Ver detalle
                    </AuroraDropdownItem>
                    <AuroraDropdownItem
                      icon="edit"
                      onClick={() => {
                        setEditingApp(app);
                        setDialogOpen(true);
                      }}
                    >
                      Editar aplicación
                    </AuroraDropdownItem>
                    <AuroraDropdownSeparator />
                    <AuroraDropdownItem
                      icon="checkCircle"
                      disabled={app.status === "active"}
                      onClick={() => handleRequestStatusChange(app, "active")}
                    >
                      Activar
                    </AuroraDropdownItem>
                    <AuroraDropdownItem
                      icon="maintenance"
                      disabled={app.status === "maintenance"}
                      onClick={() =>
                        handleRequestStatusChange(app, "maintenance")
                      }
                    >
                      Pasar a mantenimiento
                    </AuroraDropdownItem>
                    <AuroraDropdownItem
                      icon="ban"
                      variant="danger"
                      disabled={app.status === "disabled"}
                      onClick={() => handleRequestStatusChange(app, "disabled")}
                    >
                      Desactivar
                    </AuroraDropdownItem>
                  </AuroraDropdownContent>
                </AuroraDropdownMenu>
              </div>
            );
          },
        }),
      ]),
    [handleRequestStatusChange, isMutating, router]
  );

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Aplicaciones
          </h1>
          <p className="text-sm text-muted-foreground">
            Catálogo en <code className="font-mono text-xs">core.apps</code>,
            adopción de usuarios, versión mínima y estado operativo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <RefreshButton label="Actualizar" />
          <AuroraButton
            variant="primary"
            size="md"
            leftIcon="plus"
            onClick={() => {
              setEditingApp(null);
              setDialogOpen(true);
            }}
          >
            Nueva aplicación
          </AuroraButton>
        </div>
      </header>

      {/* Tarjetas resumen superiores */}
      <section
        aria-label="Resumen de aplicaciones"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <AnimatedContent distance={8} delay={0}>
          <MetricCard
            title="Total de aplicaciones"
            value={summary.totalApps}
            icon="apps"
            accent="primary"
            description="Registradas en core.apps"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent distance={8} delay={40}>
          <MetricCard
            title="Aplicaciones activas"
            value={summary.activeCount}
            icon="checkCircle"
            accent="success"
            description="Operando normalmente"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent distance={8} delay={80}>
          <MetricCard
            title="Mantenimiento o desactivadas"
            value={summary.nonActiveCount}
            icon="maintenance"
            accent="amber"
            description="Requieren revisión o pausa"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent distance={8} delay={120}>
          <MetricCard
            title="Membresías registradas"
            value={summary.totalMemberships}
            icon="users"
            accent="turquoise"
            description="Acumulado en core.app_memberships"
            className="h-full"
          />
        </AnimatedContent>
      </section>

      {/* Barra de herramientas */}
      <section
        aria-label="Filtros y vista de aplicaciones"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)] lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Buscar por nombre, id, paquete o esquema"
            aria-label="Buscar aplicaciones"
            containerClassName="w-full sm:w-72"
          />

          <FilterSelect
            ariaLabel="Filtrar por estado de aplicación"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            icon="filter"
            onValueChange={(value) => {
              setStatusFilter(value as StatusFilter);
              setPage(1);
            }}
            triggerClassName="w-full sm:w-44"
          />

          <FilterSelect
            ariaLabel="Ordenar aplicaciones"
            value={sortBy}
            options={SORT_OPTIONS}
            icon="sort"
            onValueChange={(value) => setSortBy(value as SortOption)}
            triggerClassName="w-full sm:w-48"
          />

          {hasActiveFilters ? (
            <AuroraButton
              variant="tertiary"
              size="sm"
              leftIcon="close"
              onClick={clearFilters}
            >
              Limpiar filtros
            </AuroraButton>
          ) : null}
        </div>

        <div
          role="radiogroup"
          aria-label="Modo de visualización"
          className="inline-flex shrink-0 self-start rounded-[10px] border border-border bg-secondary/75 p-1 lg:self-auto"
        >
          <button
            type="button"
            role="radio"
            aria-checked={viewMode === "cards"}
            onClick={() => setViewMode("cards")}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all",
              viewMode === "cards"
                ? "bg-card text-foreground shadow-[var(--aurora-shadow-xs)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <AppIcon name="grid" size="xs" />
            <span>Tarjetas</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={viewMode === "table"}
            onClick={() => setViewMode("table")}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all",
              viewMode === "table"
                ? "bg-card text-foreground shadow-[var(--aurora-shadow-xs)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <AppIcon name="list" size="xs" />
            <span>Tabla</span>
          </button>
        </div>
      </section>

      {/* Contenido: Tarjetas o Tabla */}
      {filteredAndSortedApps.length === 0 ? (
        <EmptyState
          icon="apps"
          title={
            apps.length === 0
              ? "Todavía no hay aplicaciones registradas"
              : "No hay aplicaciones que coincidan con los filtros"
          }
          description={
            apps.length === 0
              ? "Usá Nueva aplicación para registrar la primera aplicación del estudio."
              : "Cambiá el término de búsqueda o restablecé el filtro de estado."
          }
          action={
            hasActiveFilters ? (
              <AuroraButton
                variant="secondary"
                size="sm"
                leftIcon="close"
                onClick={clearFilters}
              >
                Limpiar filtros
              </AuroraButton>
            ) : (
              <AuroraButton
                variant="primary"
                size="sm"
                leftIcon="plus"
                onClick={() => {
                  setEditingApp(null);
                  setDialogOpen(true);
                }}
              >
                Nueva aplicación
              </AuroraButton>
            )
          }
        />
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredAndSortedApps.map((app) => {
            const detailHref = `/aplicaciones/${encodeURIComponent(app.id)}`;
            return (
              <SpotlightSurface
                key={app.id}
                className="flex flex-col shadow-[var(--aurora-shadow-xs)]"
              >
                <div className="flex h-full flex-col justify-between gap-4 p-5">
                  <div className="space-y-4">
                    {/* Encabezado tarjeta */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary">
                          <AppIcon name="app" size="md" />
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={detailHref}
                            className="block truncate font-display text-base font-bold text-foreground transition-colors hover:text-primary"
                          >
                            {app.name}
                          </Link>
                          <code className="block truncate font-mono text-xs text-muted-foreground">
                            {app.id}
                          </code>
                        </div>
                      </div>

                      {renderAppStatusBadge(app.status)}
                    </div>

                    {/* Datos técnicos */}
                    <dl className="grid grid-cols-2 gap-2.5 rounded-xl bg-secondary/45 p-3 text-xs">
                      <div>
                        <dt className="text-muted-foreground">Versión mínima</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-foreground tabular-nums">
                          {app.min_version}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">Esquema</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-foreground">
                          {app.schema_name || "core"}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-muted-foreground">
                          Paquete Android
                        </dt>
                        <dd className="mt-0.5 truncate font-mono text-[11px] text-foreground">
                          {app.package_name || "Sin paquete definido"}
                        </dd>
                      </div>
                    </dl>

                    {/* Métricas reales de usuarios y planes */}
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl border border-border/80 px-3 py-2">
                          <p className="text-[11px] text-muted-foreground">
                            Registrados
                          </p>
                          <p className="mt-0.5 font-display text-lg font-bold text-foreground tabular-nums">
                            {formatIntegerAR(app.registered_users)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border/80 px-3 py-2">
                          <p className="text-[11px] text-muted-foreground">
                            Activos (30d)
                          </p>
                          <p className="mt-0.5 font-display text-lg font-bold text-[#0E7A65] tabular-nums dark:text-[#20D9C2]">
                            {formatIntegerAR(app.active_users_30d)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="font-mono tabular-nums">
                          Gratuito {formatIntegerAR(app.memberships.byPlan.free)}
                        </span>
                        <span className="font-mono tabular-nums text-[#0E7A65] dark:text-[#20D9C2]">
                          Sin anuncios{" "}
                          {formatIntegerAR(app.memberships.byPlan.no_ads)}
                        </span>
                        <span className="font-mono tabular-nums text-[#9F5504] dark:text-[#FFB454]">
                          Premium{" "}
                          {formatIntegerAR(app.memberships.byPlan.premium)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pie de fechas y acciones */}
                  <div className="space-y-3 border-t border-border/80 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                      <span>Alta: {formatDateAR(app.created_at)}</span>
                      <span>Act.: {formatDateTimeAR(app.updated_at)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={detailHref}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        <span>Ver detalle</span>
                        <AppIcon name="chevronRight" size="xs" />
                      </Link>

                      <div className="flex items-center gap-1">
                        <AuroraButton
                          variant="tertiary"
                          size="sm"
                          leftIcon="edit"
                          onClick={() => {
                            setEditingApp(app);
                            setDialogOpen(true);
                          }}
                        >
                          Editar
                        </AuroraButton>

                        <AuroraDropdownMenu>
                          <AuroraDropdownTrigger
                            render={
                              <IconButton
                                icon="moreVertical"
                                size="sm"
                                variant="ghost"
                                disabled={isMutating}
                                label={`Cambiar estado de ${app.name}`}
                                tooltip="Cambiar estado"
                              />
                            }
                          />
                          <AuroraDropdownContent align="end">
                            <AuroraDropdownItem
                              icon="checkCircle"
                              disabled={app.status === "active"}
                              onClick={() =>
                                handleRequestStatusChange(app, "active")
                              }
                            >
                              Activar
                            </AuroraDropdownItem>
                            <AuroraDropdownItem
                              icon="maintenance"
                              disabled={app.status === "maintenance"}
                              onClick={() =>
                                handleRequestStatusChange(app, "maintenance")
                              }
                            >
                              Pasar a mantenimiento
                            </AuroraDropdownItem>
                            <AuroraDropdownItem
                              icon="ban"
                              variant="danger"
                              disabled={app.status === "disabled"}
                              onClick={() =>
                                handleRequestStatusChange(app, "disabled")
                              }
                            >
                              Desactivar
                            </AuroraDropdownItem>
                          </AuroraDropdownContent>
                        </AuroraDropdownMenu>
                      </div>
                    </div>
                  </div>
                </div>
              </SpotlightSurface>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <DataTable
            data={paginatedApps}
            columns={columns}
            getRowId={(row) => row.id}
            caption="Listado de aplicaciones en core.apps"
            renderMobileCard={(app) => (
              <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <Link
                      href={`/aplicaciones/${encodeURIComponent(app.id)}`}
                      className="block truncate font-semibold text-foreground hover:text-primary"
                    >
                      {app.name}
                    </Link>
                    <p className="font-mono text-xs text-muted-foreground">
                      {app.id} · v{app.min_version}
                    </p>
                  </div>
                  {renderAppStatusBadge(app.status)}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary/45 p-2.5 text-xs">
                  <div>
                    <p className="text-[11px] text-muted-foreground">
                      Registrados
                    </p>
                    <p className="font-mono font-semibold tabular-nums text-foreground">
                      {formatIntegerAR(app.registered_users)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">
                      Activos (30d)
                    </p>
                    <p className="font-mono font-semibold tabular-nums text-foreground">
                      {formatIntegerAR(app.active_users_30d)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3">
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    Act. {formatDateTimeAR(app.updated_at)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Link href={`/aplicaciones/${encodeURIComponent(app.id)}`}>
                      <AuroraButton variant="secondary" size="sm" leftIcon="eye">
                        Ver detalle
                      </AuroraButton>
                    </Link>
                    <AuroraButton
                      variant="secondary"
                      size="sm"
                      leftIcon="edit"
                      onClick={() => {
                        setEditingApp(app);
                        setDialogOpen(true);
                      }}
                    >
                      Editar
                    </AuroraButton>
                  </div>
                </div>
              </div>
            )}
          />

          {filteredAndSortedApps.length > PAGE_SIZE ? (
            <Pagination
              page={safePage}
              totalPages={totalPages}
              totalItems={filteredAndSortedApps.length}
              itemLabel={
                filteredAndSortedApps.length === 1
                  ? "aplicación"
                  : "aplicaciones"
              }
              onPageChange={setPage}
            />
          ) : null}
        </div>
      )}

      {/* Modal de creación/edición */}
      <AppFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingApp={editingApp}
      />

      {/* Confirmación destructiva para mantenimiento o desactivación */}
      <ConfirmationDialog
        open={Boolean(pendingStatus)}
        onOpenChange={(open) => {
          if (!open && !isMutating) {
            setPendingStatus(null);
          }
        }}
        title={
          pendingStatus?.targetStatus === "maintenance"
            ? `¿Pasar "${pendingStatus.app.name}" a mantenimiento?`
            : `¿Desactivar "${pendingStatus?.app.name ?? ""}"?`
        }
        description={
          pendingStatus?.targetStatus === "maintenance"
            ? "Los clientes conectados verán el aviso de mantenimiento y detendrán el uso operativo hasta que vuelvas a activarla."
            : "La aplicación quedará bloqueada para los usuarios hasta que la reactives desde este panel."
        }
        confirmLabel={
          pendingStatus?.targetStatus === "maintenance"
            ? "Pasar a mantenimiento"
            : "Desactivar aplicación"
        }
        cancelLabel="Cancelar"
        variant="danger"
        icon={
          pendingStatus?.targetStatus === "maintenance" ? "maintenance" : "ban"
        }
        loading={isMutating}
        onConfirm={confirmStatusChange}
      >
        {pendingStatus?.targetStatus === "maintenance" ? (
          <div className="space-y-1.5">
            <Label
              htmlFor="confirm-maintenance-msg"
              className="text-xs font-semibold text-foreground"
            >
              Mensaje de mantenimiento (opcional)
            </Label>
            <Textarea
              id="confirm-maintenance-msg"
              rows={2}
              value={maintenanceNote}
              onChange={(event) => setMaintenanceNote(event.target.value)}
              placeholder="Estamos actualizando el servicio. Volvé a intentar en unos minutos."
              disabled={isMutating}
              className="rounded-[10px]"
            />
          </div>
        ) : null}
      </ConfirmationDialog>
    </div>
  );
}
