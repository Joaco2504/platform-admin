"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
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
import {
  FilterSelect,
  type FilterSelectOption,
} from "@/components/aurora/filter-select";
import { IconButton } from "@/components/aurora/icon-button";
import { MetricCard } from "@/components/aurora/metric-card";
import { Modal } from "@/components/aurora/modal";
import { AnimatedContent } from "@/components/aurora/motion/animated-content";
import { Pagination } from "@/components/aurora/pagination";
import { SearchInput } from "@/components/aurora/search-input";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { RefreshButton } from "@/components/core/refresh-button";
import {
  deleteResolvedSyncErrorsAction,
  deleteSyncErrorAction,
  purgeOldSyncErrorsAction,
  toggleSyncErrorResolvedAction,
} from "@/modules/core/actions/sync-errors";
import {
  SYNC_ERROR_SCHEMA_OPTIONS,
  SYNC_ERROR_STATE_OPTIONS,
  parseSyncErrorSchemaFilter,
  parseSyncErrorStateFilter,
} from "@/modules/core/constants";
import {
  formatDateAR,
  formatDateTimeAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import type {
  CoreSyncError,
  SyncErrorSchemaFilter,
  SyncErrorStateFilter,
  SyncErrorsStats,
} from "@/modules/core/types";

const PAGE_SIZE = 20;

const columnHelper = createAuroraColumnHelper<CoreSyncError>();

const SCHEMA_FILTER_OPTIONS: FilterSelectOption[] =
  SYNC_ERROR_SCHEMA_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.value === "all" ? "Todos los orígenes" : opt.label,
  }));

const STATE_FILTER_OPTIONS: FilterSelectOption[] =
  SYNC_ERROR_STATE_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.value === "all" ? "Todos los estados" : opt.label,
  }));

const SCHEMA_BADGE_CLASSES: Record<string, string> = {
  core: "border-[color-mix(in_srgb,var(--aurora-primary)_32%,transparent)] bg-[color-mix(in_srgb,var(--aurora-primary)_12%,transparent)] text-[#4B3CD9] dark:text-[#B9AEFF]",
  taxiya:
    "border-[color-mix(in_srgb,var(--aurora-info)_34%,transparent)] bg-[color-mix(in_srgb,var(--aurora-info)_13%,transparent)] text-[#1267A8] dark:text-[#66C0FF]",
  karrito:
    "border-[color-mix(in_srgb,var(--aurora-turquoise)_34%,transparent)] bg-[color-mix(in_srgb,var(--aurora-turquoise)_13%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]",
  auth: "border-[color-mix(in_srgb,var(--aurora-amber)_38%,transparent)] bg-[color-mix(in_srgb,var(--aurora-amber)_15%,transparent)] text-[#9F5504] dark:text-[#FFB454]",
};

function SchemaOriginBadge({
  schema,
  table,
}: {
  schema: string;
  table: string;
}) {
  const badgeStyle =
    SCHEMA_BADGE_CLASSES[schema] ??
    "border-border bg-secondary text-muted-foreground";

  return (
    <div className="inline-flex max-w-full items-center gap-1.5 font-mono text-xs">
      <span
        className={cn(
          "rounded-md border px-1.5 py-0.5 font-semibold",
          badgeStyle
        )}
      >
        {schema}
      </span>
      <span className="truncate font-medium text-foreground">.{table}</span>
    </div>
  );
}

function formatJsonPayload(payload: unknown): string {
  if (payload === null || payload === undefined) {
    return "null";
  }
  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return String(payload);
  }
}

function buildCopyDetailText(item: CoreSyncError): string {
  return JSON.stringify(
    {
      id: item.id,
      source: `${item.source_schema}.${item.source_table}`,
      record_id: item.record_id,
      created_at: item.created_at,
      resolved_at: item.resolved_at,
      error_message: item.error_message,
      payload: item.payload,
    },
    null,
    2
  );
}

export interface SyncErrorsManagerProps {
  errors: CoreSyncError[];
  stats: SyncErrorsStats;
  currentSchema: SyncErrorSchemaFilter;
  currentState: SyncErrorStateFilter;
}

export function SyncErrorsManager({
  errors,
  stats,
  currentSchema,
  currentState,
}: SyncErrorsManagerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [inspectingError, setInspectingError] =
    React.useState<CoreSyncError | null>(null);
  const [copiedDetail, setCopiedDetail] = React.useState(false);
  const [errorToDelete, setErrorToDelete] =
    React.useState<CoreSyncError | null>(null);
  const [purgeOldOpen, setPurgeOldOpen] = React.useState(false);
  const [purgeResolvedOpen, setPurgeResolvedOpen] = React.useState(false);
  const [isMutating, startTransition] = React.useTransition();

  function updateUrlParam(key: "schema" | "state", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    setPage(1);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function handleSchemaChange(next: string) {
    updateUrlParam("schema", parseSyncErrorSchemaFilter(next));
  }

  function handleStateChange(next: string) {
    updateUrlParam("state", parseSyncErrorStateFilter(next));
  }

  function clearAllFilters() {
    setSearch("");
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("schema");
    params.delete("state");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  const hasActiveFilters =
    search.trim().length > 0 ||
    currentSchema !== "all" ||
    currentState !== "all";

  const filteredErrors = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return errors;
    return errors.filter(
      (item) =>
        item.error_message.toLowerCase().includes(q) ||
        item.source_table.toLowerCase().includes(q) ||
        item.source_schema.toLowerCase().includes(q) ||
        (item.record_id ?? "").toLowerCase().includes(q)
    );
  }, [errors, search]);

  const totalPages = Math.max(1, Math.ceil(filteredErrors.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedErrors = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredErrors.slice(start, start + PAGE_SIZE);
  }, [filteredErrors, safePage]);

  const handleToggleResolved = React.useCallback((item: CoreSyncError) => {
    const nextResolved = !item.resolved_at;
    startTransition(async () => {
      const result = await toggleSyncErrorResolvedAction({
        id: item.id,
        resolved: nextResolved,
      });
      if (result.ok) {
        notifySuccess(result.message);
        setInspectingError((prev) =>
          prev && prev.id === item.id
            ? {
                ...prev,
                resolved_at: nextResolved ? new Date().toISOString() : null,
              }
            : prev
        );
      } else {
        notifyError("No se pudo cambiar el estado del error", {
          description: result.error,
        });
      }
    });
  }, []);

  function handleCopyDetail() {
    if (!inspectingError) return;
    navigator.clipboard
      .writeText(buildCopyDetailText(inspectingError))
      .then(() => {
        setCopiedDetail(true);
        notifySuccess("Detalle técnico copiado al portapapeles.");
        setTimeout(() => setCopiedDetail(false), 1800);
      })
      .catch(() => {
        notifyError("No se pudo copiar el detalle al portapapeles.");
      });
  }

  function confirmDeleteSingle() {
    if (!errorToDelete) return;
    const target = errorToDelete;

    startTransition(async () => {
      const result = await deleteSyncErrorAction({ id: target.id });
      if (result.ok) {
        notifySuccess(result.message);
        setInspectingError((prev) =>
          prev && prev.id === target.id ? null : prev
        );
      } else {
        notifyError("No se pudo eliminar el error", {
          description: result.error,
        });
      }
      setErrorToDelete(null);
    });
  }

  function confirmPurgeOld() {
    startTransition(async () => {
      const result = await purgeOldSyncErrorsAction();
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudieron eliminar los errores antiguos", {
          description: result.error,
        });
      }
      setPurgeOldOpen(false);
    });
  }

  function confirmDeleteResolved() {
    startTransition(async () => {
      const result = await deleteResolvedSyncErrorsAction();
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudieron eliminar los errores resueltos", {
          description: result.error,
        });
      }
      setPurgeResolvedOpen(false);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("source_schema", {
          header: "Origen",
          cell: ({ row }) => (
            <SchemaOriginBadge
              schema={row.original.source_schema}
              table={row.original.source_table}
            />
          ),
        }),
        columnHelper.accessor("record_id", {
          header: "Entidad",
          cell: (info) => (
            <code className="inline-block max-w-36 truncate rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
              {info.getValue() || "Sin ID"}
            </code>
          ),
        }),
        columnHelper.accessor("error_message", {
          header: "Mensaje de error",
          cell: (info) => (
            <p
              className="max-w-sm truncate text-xs text-foreground"
              title={info.getValue()}
            >
              {info.getValue()}
            </p>
          ),
        }),
        columnHelper.accessor("created_at", {
          header: "Fecha (AR)",
          cell: (info) => (
            <span className="font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground">
              {formatDateTimeAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("resolved_at", {
          header: "Estado",
          cell: (info) => {
            const isResolved = Boolean(info.getValue());
            return (
              <StatusBadge
                tone={isResolved ? "success" : "error"}
                label={isResolved ? "Resuelto" : "Pendiente"}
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
            const isResolved = Boolean(item.resolved_at);
            return (
              <div className="flex items-center justify-end gap-1">
                <IconButton
                  icon="terminal"
                  size="sm"
                  variant="ghost"
                  label="Ver detalle técnico"
                  onClick={() => {
                    setCopiedDetail(false);
                    setInspectingError(item);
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
                        label="Más acciones"
                      />
                    }
                  />
                  <AuroraDropdownContent align="end" className="w-48">
                    <AuroraDropdownItem
                      icon="terminal"
                      onClick={() => {
                        setCopiedDetail(false);
                        setInspectingError(item);
                      }}
                    >
                      Ver detalle
                    </AuroraDropdownItem>
                    <AuroraDropdownItem
                      icon={isResolved ? "refresh" : "checkCircle"}
                      disabled={isMutating}
                      onClick={() => handleToggleResolved(item)}
                    >
                      {isResolved ? "Reabrir" : "Marcar resuelto"}
                    </AuroraDropdownItem>
                    <AuroraDropdownSeparator />
                    <AuroraDropdownItem
                      icon="trash"
                      variant="danger"
                      disabled={isMutating}
                      onClick={() => setErrorToDelete(item)}
                    >
                      Eliminar error
                    </AuroraDropdownItem>
                  </AuroraDropdownContent>
                </AuroraDropdownMenu>
              </div>
            );
          },
        }),
      ]),
    [handleToggleResolved, isMutating]
  );

  const lastRecordPrimary = stats.lastCreatedAt
    ? formatDateAR(stats.lastCreatedAt)
    : "Sin registros";
  const lastRecordDescription = stats.lastCreatedAt
    ? formatDateTimeAR(stats.lastCreatedAt)
    : "Sin eventos capturados";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Encabezado */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[1.75rem]">
            Errores de sincronización
          </h1>
          <p className="text-sm text-muted-foreground">
            Últimos 100 fallos capturados por triggers en{" "}
            <code className="font-mono text-xs">core.sync_errors</code>,
            ordenados del más reciente al más antiguo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton label="Actualizar" />
          <AuroraButton
            type="button"
            variant="secondary"
            size="md"
            leftIcon="checkCircle"
            disabled={isMutating || stats.resolvedCount === 0}
            onClick={() => setPurgeResolvedOpen(true)}
          >
            Eliminar resueltos
          </AuroraButton>
          <AuroraButton
            type="button"
            variant="danger"
            size="md"
            leftIcon="trash"
            disabled={isMutating || stats.totalCount === 0}
            onClick={() => setPurgeOldOpen(true)}
          >
            Limpiar anteriores a 7 días
          </AuroraButton>
        </div>
      </header>

      {/* Cinco indicadores superiores */}
      <section
        aria-label="Resumen de errores de sincronización"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <AnimatedContent delay={0}>
          <MetricCard
            title="Errores totales"
            value={stats.totalCount}
            icon="syncErrors"
            accent="primary"
            description="Histórico actual en la tabla"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={40}>
          <MetricCard
            title="Pendientes"
            value={stats.pendingCount}
            icon={stats.pendingCount > 0 ? "alertTriangle" : "checkCircle"}
            accent={stats.pendingCount > 0 ? "error" : "success"}
            description={
              stats.pendingCount > 0
                ? "Requieren revisión técnica"
                : "Sin fallos pendientes"
            }
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={80}>
          <MetricCard
            title="Resueltos"
            value={stats.resolvedCount}
            icon="checkCircle"
            accent="success"
            description="Marcados como resueltos"
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={120}>
          <MetricCard
            title="Último registro"
            value={lastRecordPrimary}
            animateValue={false}
            icon="clock"
            accent="info"
            description={lastRecordDescription}
            className="h-full"
          />
        </AnimatedContent>

        <AnimatedContent delay={160} className="sm:col-span-2 lg:col-span-1">
          <MetricCard
            title="Orígenes afectados"
            value={stats.affectedSchemasCount}
            icon="layers"
            accent="amber"
            description={
              stats.affectedSchemas.length > 0
                ? stats.affectedSchemas.join(", ")
                : "Sin esquemas afectados"
            }
            className="h-full"
          />
        </AnimatedContent>
      </section>

      {/* Bloque de búsqueda y filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-6">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar por mensaje técnico, tabla o ID de registro"
              aria-label="Buscar errores de sincronización"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-3">
            <FilterSelect
              value={currentSchema}
              onValueChange={handleSchemaChange}
              options={SCHEMA_FILTER_OPTIONS}
              icon="layers"
              ariaLabel="Filtrar por esquema de origen"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-3">
            <FilterSelect
              value={currentState}
              onValueChange={handleStateChange}
              options={STATE_FILTER_OPTIONS}
              icon="filter"
              ariaLabel="Filtrar por estado"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredErrors.length)}
            </strong>{" "}
            {filteredErrors.length === 1 ? "registro" : "registros"} (límite de
            consulta: 100)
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

      {/* Tabla */}
      <DataTable
        data={paginatedErrors}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Registro de errores de sincronización"
        emptyIcon={stats.totalCount === 0 ? "checkCircle" : "inbox"}
        emptyTitle={
          stats.totalCount === 0
            ? "Sin errores de sincronización"
            : "No se encontraron errores con esos filtros"
        }
        emptyDescription={
          stats.totalCount === 0
            ? "Los triggers entre esquemas operan sin fallos registrados en core.sync_errors."
            : "Probá limpiando los filtros de esquema, estado o búsqueda."
        }
        emptyAction={
          stats.totalCount > 0 && hasActiveFilters ? (
            <AuroraButton variant="secondary" onClick={clearAllFilters}>
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(item) => {
          const isResolved = Boolean(item.resolved_at);
          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <SchemaOriginBadge
                    schema={item.source_schema}
                    table={item.source_table}
                  />
                  <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {formatDateTimeAR(item.created_at)} ·{" "}
                    {item.record_id || "Sin ID"}
                  </p>
                </div>

                <StatusBadge
                  tone={isResolved ? "success" : "error"}
                  label={isResolved ? "Resuelto" : "Pendiente"}
                />
              </div>

              <p className="rounded-lg bg-secondary/50 p-2.5 font-mono text-xs break-words text-foreground">
                {item.error_message}
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 pt-3">
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="terminal"
                  onClick={() => {
                    setCopiedDetail(false);
                    setInspectingError(item);
                  }}
                >
                  Ver detalle
                </AuroraButton>
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon={isResolved ? "refresh" : "checkCircle"}
                  disabled={isMutating}
                  onClick={() => handleToggleResolved(item)}
                >
                  {isResolved ? "Reabrir" : "Marcar resuelto"}
                </AuroraButton>
                <IconButton
                  icon="trash"
                  size="sm"
                  variant="danger"
                  disabled={isMutating}
                  label="Eliminar error"
                  onClick={() => setErrorToDelete(item)}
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
          totalItems={filteredErrors.length}
          itemLabel="errores"
          onPageChange={setPage}
        />
      ) : null}

      {/* Modal de detalle técnico */}
      <Modal
        open={Boolean(inspectingError)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setInspectingError(null);
          }
        }}
        size="lg"
        title="Detalle del error de sincronización"
        description={
          inspectingError
            ? `${inspectingError.source_schema}.${inspectingError.source_table} · ${formatDateTimeAR(inspectingError.created_at)}`
            : undefined
        }
        footer={
          inspectingError ? (
            <>
              <AuroraButton
                variant="secondary"
                leftIcon={inspectingError.resolved_at ? "refresh" : "checkCircle"}
                disabled={isMutating}
                onClick={() => handleToggleResolved(inspectingError)}
              >
                {inspectingError.resolved_at ? "Reabrir" : "Marcar resuelto"}
              </AuroraButton>
              <AuroraButton
                variant="primary"
                leftIcon={copiedDetail ? "check" : "copy"}
                onClick={handleCopyDetail}
              >
                {copiedDetail ? "Copiado" : "Copiar detalle"}
              </AuroraButton>
            </>
          ) : null
        }
      >
        {inspectingError ? (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 rounded-xl border border-border bg-secondary/35 p-3.5 text-xs sm:grid-cols-2">
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Esquema y tabla</p>
                <p className="font-mono font-semibold text-foreground">
                  {inspectingError.source_schema}.{inspectingError.source_table}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">ID de registro</p>
                <p className="font-mono font-semibold break-all text-foreground">
                  {inspectingError.record_id || "Sin ID"}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Fecha de captura (AR)</p>
                <p className="font-mono tabular-nums text-foreground">
                  {formatDateTimeAR(inspectingError.created_at)}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-muted-foreground">Estado de resolución</p>
                <div className="flex items-center gap-2 pt-0.5">
                  <StatusBadge
                    tone={inspectingError.resolved_at ? "success" : "error"}
                    label={
                      inspectingError.resolved_at ? "Resuelto" : "Pendiente"
                    }
                  />
                  {inspectingError.resolved_at ? (
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {formatDateTimeAR(inspectingError.resolved_at)}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground">
                Mensaje de error
              </p>
              <p className="rounded-xl border border-[color-mix(in_srgb,var(--aurora-error)_34%,transparent)] bg-[color-mix(in_srgb,var(--aurora-error)_9%,transparent)] p-3.5 font-mono text-xs break-words text-foreground">
                {inspectingError.error_message}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground">
                Payload JSON
              </p>
              <pre className="max-h-80 overflow-auto rounded-xl border border-border bg-secondary/45 p-3.5 font-mono text-xs leading-relaxed text-foreground">
                {formatJsonPayload(inspectingError.payload)}
              </pre>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Confirmación: eliminar un error */}
      <ConfirmationDialog
        open={Boolean(errorToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setErrorToDelete(null);
          }
        }}
        variant="danger"
        icon="trash"
        title="¿Eliminar este error de sincronización?"
        description={
          <>
            Se borrará el registro de{" "}
            <code className="font-mono">
              {errorToDelete?.source_schema}.{errorToDelete?.source_table}
            </code>{" "}
            en <code className="font-mono">core.sync_errors</code>. Esta acción
            no se puede deshacer.
          </>
        }
        confirmLabel="Eliminar error"
        loading={isMutating}
        onConfirm={confirmDeleteSingle}
      />

      {/* Confirmación: limpiar anteriores a 7 días */}
      <ConfirmationDialog
        open={purgeOldOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setPurgeOldOpen(false);
          }
        }}
        variant="danger"
        icon="trash"
        title="¿Limpiar los errores anteriores a 7 días?"
        description={
          <>
            Se borrarán todos los registros de{" "}
            <code className="font-mono">core.sync_errors</code> con más de 7
            días de antigüedad en todos los esquemas. Esta acción no se puede
            deshacer.
          </>
        }
        confirmLabel="Limpiar errores"
        loading={isMutating}
        onConfirm={confirmPurgeOld}
      />

      {/* Confirmación: eliminar resueltos */}
      <ConfirmationDialog
        open={purgeResolvedOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setPurgeResolvedOpen(false);
          }
        }}
        variant="danger"
        icon="trash"
        title="¿Eliminar todos los errores resueltos?"
        description={
          <>
            Se borrarán{" "}
            <strong className="font-mono">
              {formatIntegerAR(stats.resolvedCount)}
            </strong>{" "}
            {stats.resolvedCount === 1
              ? "registro marcado como resuelto"
              : "registros marcados como resueltos"}{" "}
            en <code className="font-mono">core.sync_errors</code>. Los errores
            pendientes no se modifican.
          </>
        }
        confirmLabel="Eliminar resueltos"
        loading={isMutating}
        onConfirm={confirmDeleteResolved}
      />
    </div>
  );
}
