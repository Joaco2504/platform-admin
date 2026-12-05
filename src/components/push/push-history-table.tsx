"use client";

import * as React from "react";
import { AppIcon } from "@/components/aurora/app-icon";
import { ApplicationBadge } from "@/components/aurora/application-badge";
import { AuroraButton } from "@/components/aurora/button";
import {
  createAuroraColumnHelper,
  DataTable,
} from "@/components/aurora/data-table";
import { FilterSelect } from "@/components/aurora/filter-select";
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
import { formatDateTimeAR, formatIntegerAR } from "@/modules/core/formatters";
import { PUSH_LOG_STATUS_FILTER_OPTIONS } from "@/modules/core/push-schemas";
import type { PushLogItem, PushLogStatus } from "@/modules/core/push-types";

const PAGE_SIZE = 15;

const STATUS_BADGE_MAP: Record<
  PushLogStatus,
  { tone: StatusBadgeTone; label: string }
> = {
  completed: { tone: "success", label: "Completado" },
  partial: { tone: "warning", label: "Parcial" },
  failed: { tone: "error", label: "Fallido" },
  dry_run: { tone: "info", label: "Simulación" },
};

const columnHelper = createAuroraColumnHelper<PushLogItem>();

export interface PushHistoryTableProps {
  logs: PushLogItem[];
}

export function PushHistoryTable({ logs }: PushHistoryTableProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);
  const [selectedLog, setSelectedLog] = React.useState<PushLogItem | null>(
    null
  );

  const filteredLogs = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (statusFilter !== "all" && log.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        log.title.toLowerCase().includes(query) ||
        log.body.toLowerCase().includes(query) ||
        (log.app_name ?? "").toLowerCase().includes(query) ||
        (log.locality_name ?? "").toLowerCase().includes(query)
      );
    });
  }, [logs, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedLogs = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, safePage]);

  async function handleCopyJson(data: Record<string, unknown>) {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      notifySuccess("Payload JSON copiado al portapapeles.");
    } catch {
      notifyError("No se pudo copiar el JSON al portapapeles.");
    }
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("created_at", {
          header: "Fecha",
          cell: (info) => (
            <span className="font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
              {formatDateTimeAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("title", {
          header: "Título y mensaje",
          cell: (info) => {
            const row = info.row.original;
            const dataKeyCount = Object.keys(row.data ?? {}).length;
            return (
              <div className="min-w-[200px] max-w-md space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-semibold text-foreground">
                    {row.title}
                  </p>
                  {dataKeyCount > 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                      <AppIcon name="code" size="xs" />
                      <span>data</span>
                    </span>
                  ) : null}
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {row.body}
                </p>
              </div>
            );
          },
        }),
        columnHelper.accessor((row) => row.app_name ?? "Todas", {
          id: "segment",
          header: "Segmento",
          cell: (info) => {
            const row = info.row.original;
            return (
              <div className="flex flex-col items-start gap-1">
                {row.app_id ? (
                  <ApplicationBadge
                    appId={row.app_id}
                    name={row.app_name ?? row.app_id}
                    status={row.app_status ?? undefined}
                  />
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/80 px-2.5 py-0.5 text-xs font-medium text-foreground">
                    <AppIcon
                      name="apps"
                      size="xs"
                      className="text-muted-foreground"
                    />
                    <span>Todas las aplicaciones</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <AppIcon name="mapPin" size="xs" />
                  <span>{row.locality_name ?? "Todas las localidades"}</span>
                </span>
              </div>
            );
          },
        }),
        columnHelper.accessor("sent_count", {
          header: "Resultado",
          cell: (info) => {
            const row = info.row.original;
            if (row.status === "dry_run") {
              return (
                <div className="space-y-0.5 font-mono text-xs tabular-nums">
                  <p className="font-semibold text-foreground">
                    {formatIntegerAR(row.targeted_tokens)} objetivo
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Sin envío FCM
                  </p>
                </div>
              );
            }
            return (
              <div className="space-y-0.5 font-mono text-xs tabular-nums">
                <p className="font-semibold text-foreground">
                  {formatIntegerAR(row.sent_count)} /{" "}
                  {formatIntegerAR(row.targeted_tokens)}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  {row.failed_count > 0 ? (
                    <span className="text-[#B83248] dark:text-[#FF8A9B]">
                      {formatIntegerAR(row.failed_count)} fallidos
                    </span>
                  ) : null}
                  {row.pruned_tokens > 0 ? (
                    <span className="text-[#9F5504] dark:text-[#FFB454]">
                      {formatIntegerAR(row.pruned_tokens)} depurados
                    </span>
                  ) : null}
                  {row.failed_count === 0 && row.pruned_tokens === 0 ? (
                    <span>Entrega completa</span>
                  ) : null}
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("status", {
          header: "Estado",
          cell: (info) => {
            const badge = STATUS_BADGE_MAP[info.getValue()];
            return <StatusBadge tone={badge.tone} label={badge.label} />;
          },
        }),
        columnHelper.display({
          id: "actions",
          header: "",
          enableSorting: false,
          cell: (info) => (
            <div className="flex justify-end">
              <AuroraButton
                variant="secondary"
                size="sm"
                leftIcon="eye"
                onClick={() => setSelectedLog(info.row.original)}
              >
                Ver detalle
              </AuroraButton>
            </div>
          ),
        }),
      ]),
    []
  );

  const hasActiveFilters = search.trim().length > 0 || statusFilter !== "all";
  const selectedStatusBadge = selectedLog
    ? STATUS_BADGE_MAP[selectedLog.status]
    : null;
  const selectedDataJson = selectedLog
    ? JSON.stringify(selectedLog.data ?? {}, null, 2)
    : "{}";
  const selectedHasData =
    selectedLog !== null && Object.keys(selectedLog.data ?? {}).length > 0;

  return (
    <section
      aria-label="Historial de envíos push"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--aurora-shadow-xs)]"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-0.5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">
            Historial de notificaciones
          </h2>
          <p className="text-xs text-muted-foreground">
            Registro auditable de campañas y simulaciones guardadas en{" "}
            <code className="font-mono text-[11px]">core.push_logs</code>.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Buscar por título o mensaje"
            aria-label="Buscar notificaciones por título o mensaje"
            className="w-full sm:w-64"
          />

          <FilterSelect
            value={statusFilter}
            onValueChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
            options={[...PUSH_LOG_STATUS_FILTER_OPTIONS]}
            icon="filter"
            ariaLabel="Filtrar historial por estado"
            showReset
            resetValue="all"
          />
        </div>
      </div>

      <DataTable
        data={paginatedLogs}
        columns={columns}
        getRowId={(row) => row.id}
        emptyIcon="bell"
        emptyTitle={
          hasActiveFilters
            ? "Sin coincidencias para el filtro actual"
            : "Todavía no hay envíos registrados"
        }
        emptyDescription={
          hasActiveFilters
            ? "Probá otro término de búsqueda o restablecé el estado para ver todo el historial."
            : "Las campañas reales y simulaciones que ejecutes desde el compositor aparecerán acá."
        }
        emptyAction={
          hasActiveFilters ? (
            <AuroraButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPage(1);
              }}
            >
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(row) => {
          const badge = STATUS_BADGE_MAP[row.status];
          return (
            <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold text-foreground">{row.title}</p>
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {formatDateTimeAR(row.created_at)}
                  </p>
                </div>
                <StatusBadge tone={badge.tone} label={badge.label} />
              </div>

              <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                {row.body}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {row.app_id ? (
                  <ApplicationBadge
                    appId={row.app_id}
                    name={row.app_name ?? row.app_id}
                    status={row.app_status ?? undefined}
                  />
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-foreground">
                    Todas las aplicaciones
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <AppIcon name="mapPin" size="xs" />
                  {row.locality_name ?? "Todas las localidades"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/80 pt-3">
                <div className="font-mono text-xs tabular-nums">
                  {row.status === "dry_run" ? (
                    <span className="font-semibold text-foreground">
                      {formatIntegerAR(row.targeted_tokens)} objetivo
                    </span>
                  ) : (
                    <span className="font-semibold text-foreground">
                      {formatIntegerAR(row.sent_count)} /{" "}
                      {formatIntegerAR(row.targeted_tokens)} entregados
                      {row.pruned_tokens > 0
                        ? ` · ${formatIntegerAR(row.pruned_tokens)} depurados`
                        : ""}
                    </span>
                  )}
                </div>

                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="eye"
                  onClick={() => setSelectedLog(row)}
                >
                  Ver detalle
                </AuroraButton>
              </div>
            </div>
          );
        }}
      />

      {filteredLogs.length > 0 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredLogs.length}
          itemLabel="registros"
          onPageChange={setPage}
        />
      ) : null}

      <Modal
        open={selectedLog !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedLog(null);
        }}
        title={selectedLog?.title ?? "Detalle del envío"}
        description={
          selectedLog
            ? `Registrado el ${formatDateTimeAR(selectedLog.created_at)}${
                selectedLog.sent_by_name
                  ? ` por ${selectedLog.sent_by_name}`
                  : ""
              }.`
            : undefined
        }
        size="lg"
        footer={
          <AuroraButton
            variant="secondary"
            onClick={() => setSelectedLog(null)}
          >
            Cerrar
          </AuroraButton>
        }
      >
        {selectedLog && selectedStatusBadge ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                tone={selectedStatusBadge.tone}
                label={selectedStatusBadge.label}
              />
              {selectedLog.app_id ? (
                <ApplicationBadge
                  appId={selectedLog.app_id}
                  name={selectedLog.app_name ?? selectedLog.app_id}
                  status={selectedLog.app_status ?? undefined}
                />
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground">
                  <AppIcon name="apps" size="xs" />
                  <span>Todas las aplicaciones</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 text-xs text-muted-foreground">
                <AppIcon name="mapPin" size="xs" />
                <span>
                  {selectedLog.locality_name ?? "Todas las localidades"}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-secondary/35 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Objetivo
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-foreground tabular-nums">
                  {formatIntegerAR(selectedLog.targeted_tokens)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/35 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Entregados
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#0E7A65] tabular-nums dark:text-[#20D9C2]">
                  {formatIntegerAR(selectedLog.sent_count)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/35 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Fallidos
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#B83248] tabular-nums dark:text-[#FF8A9B]">
                  {formatIntegerAR(selectedLog.failed_count)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-secondary/35 p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Depurados
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#9F5504] tabular-nums dark:text-[#FFB454]">
                  {formatIntegerAR(selectedLog.pruned_tokens)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-foreground">
                Mensaje completo
              </p>
              <div className="rounded-xl border border-border bg-secondary/30 p-3.5 text-sm leading-relaxed text-foreground whitespace-pre-wrap">
                {selectedLog.body}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-foreground">
                  Payload data (JSON)
                </p>
                {selectedHasData ? (
                  <AuroraButton
                    variant="tertiary"
                    size="sm"
                    leftIcon="copy"
                    onClick={() => void handleCopyJson(selectedLog.data)}
                  >
                    Copiar JSON
                  </AuroraButton>
                ) : null}
              </div>
              <pre className="max-h-52 overflow-auto rounded-xl border border-border bg-secondary/45 p-3.5 font-mono text-xs text-foreground">
                {selectedHasData ? selectedDataJson : "{}"}
              </pre>
            </div>

            {selectedLog.error_summary ? (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-foreground">
                  Resumen de incidencias
                </p>
                <div className="flex items-start gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--aurora-warning)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_12%,transparent)] p-3.5 text-xs leading-relaxed text-[#8A4F07] dark:text-[#FFC06B]">
                  <AppIcon
                    name="alertTriangle"
                    size="sm"
                    className="mt-0.5 shrink-0"
                  />
                  <p className="whitespace-pre-wrap">
                    {selectedLog.error_summary}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
