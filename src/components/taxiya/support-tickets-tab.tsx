"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import {
  createAuroraColumnHelper,
  DataTable,
} from "@/components/aurora/data-table";
import {
  FilterSelect,
  type FilterSelectOption,
} from "@/components/aurora/filter-select";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { buildWhatsAppUrl } from "@/modules/core/ads-constants";
import { formatDateTimeAR, formatIntegerAR } from "@/modules/core/formatters";
import { updateSupportTicketStatusAction } from "@/modules/taxiya/actions";
import {
  SUPPORT_TICKET_STATUSES,
  SUPPORT_TICKET_STATUS_LABELS,
  TRIP_STATUS_LABELS,
  formatTicketCategoryLabel,
} from "@/modules/taxiya/constants";
import type {
  SupportTicketStatus,
  TaxiyaLocality,
  TaxiyaSupportTicketRecord,
} from "@/modules/taxiya/types";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<TaxiyaSupportTicketRecord>();

const STATUS_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "open", label: "Abierto" },
  { value: "in_review", label: "En revisión" },
  { value: "resolved", label: "Resuelto" },
];

function getTicketStatusTone(status: SupportTicketStatus): StatusBadgeTone {
  if (status === "resolved") return "success";
  if (status === "in_review") return "info";
  return "warning";
}

function TicketDetailBody({
  ticket,
  onClose,
}: {
  ticket: TaxiyaSupportTicketRecord;
  onClose: () => void;
}) {
  const [nextStatus, setNextStatus] = React.useState<SupportTicketStatus>(
    ticket.status
  );
  const [isMutating, startTransition] = React.useTransition();

  const waUrl = buildWhatsAppUrl(ticket.user_phone);

  function handleSaveStatus() {
    if (nextStatus === ticket.status) {
      onClose();
      return;
    }
    startTransition(async () => {
      const result = await updateSupportTicketStatusAction({
        id: ticket.id,
        status: nextStatus,
      });
      if (result.ok) {
        notifySuccess(result.message);
        onClose();
      } else {
        notifyError("No se pudo actualizar el ticket", {
          description: result.error,
        });
      }
    });
  }

  return (
    <div className="space-y-4">
      {ticket.is_emergency ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--aurora-error)_45%,transparent)] bg-[color-mix(in_srgb,var(--aurora-error)_12%,transparent)] px-3.5 py-3 text-xs text-foreground">
          <AppIcon
            name="siren"
            size="sm"
            className="mt-0.5 shrink-0 text-[var(--aurora-error)]"
          />
          <div>
            <p className="font-semibold text-[#B83248] dark:text-[#FF8A9B]">
              Ticket marcado como emergencia
            </p>
            <p className="mt-0.5 text-muted-foreground">
              Priorizá el contacto directo con el usuario para asistirlo.
            </p>
          </div>
        </div>
      ) : null}

      {/* Descripción completa */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-muted-foreground">
          Descripción del reporte
        </p>
        <p className="rounded-xl border border-border bg-secondary/35 p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground">
          {ticket.description}
        </p>
      </div>

      {/* Datos del usuario */}
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 text-xs sm:grid-cols-2">
        <div className="space-y-1">
          <p className="text-muted-foreground">Usuario</p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/usuarios/${ticket.user_id}`}
              className="font-semibold text-primary hover:underline"
            >
              {ticket.user_name}
            </Link>
            {ticket.user_role ? (
              <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {ticket.user_role}
              </span>
            ) : null}
          </div>
          {ticket.user_email ? (
            <p className="text-muted-foreground">{ticket.user_email}</p>
          ) : null}
        </div>

        <div className="space-y-1">
          <p className="text-muted-foreground">Contacto directo y localidad</p>
          <p className="font-medium text-foreground">{ticket.locality_name}</p>
          {ticket.user_phone ? (
            waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-primary hover:underline"
              >
                <AppIcon name="phone" size="xs" />
                <span>{ticket.user_phone} (WhatsApp)</span>
                <AppIcon name="externalLink" size="xs" />
              </a>
            ) : (
              <p className="font-mono text-foreground">{ticket.user_phone}</p>
            )
          ) : (
            <p className="text-muted-foreground">Sin teléfono registrado</p>
          )}
        </div>
      </div>

      {/* Viaje vinculado (sin tarifas ni cobros) */}
      {ticket.trip ? (
        <div className="space-y-2.5 rounded-xl border border-border bg-secondary/25 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <AppIcon name="route" size="xs" className="text-primary" />
              <span>Viaje vinculado</span>
            </span>
            <StatusBadge
              tone={
                ticket.trip.status === "completed"
                  ? "success"
                  : ticket.trip.status === "cancelled"
                    ? "error"
                    : "info"
              }
              label={TRIP_STATUS_LABELS[ticket.trip.status]}
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground">Origen</p>
              <p className="mt-0.5 font-medium text-foreground">
                {ticket.trip.origin_address}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Destino</p>
              <p className="mt-0.5 font-medium text-foreground">
                {ticket.trip.dest_address}
              </p>
            </div>
          </div>

          <div className="grid gap-2 border-t border-border/80 pt-2.5 sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Solicitado</p>
              <p className="font-mono tabular-nums text-foreground">
                {formatDateTimeAR(ticket.trip.created_at)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Inicio</p>
              <p className="font-mono tabular-nums text-foreground">
                {ticket.trip.started_at
                  ? formatDateTimeAR(ticket.trip.started_at)
                  : "Sin iniciar"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Finalizado</p>
              <p className="font-mono tabular-nums text-foreground">
                {ticket.trip.completed_at
                  ? formatDateTimeAR(ticket.trip.completed_at)
                  : "Sin finalizar"}
              </p>
            </div>
          </div>

          {ticket.trip.cancel_reason ? (
            <p className="rounded-lg bg-card px-2.5 py-1.5 text-muted-foreground">
              Motivo de cancelación:{" "}
              <strong className="text-foreground">
                {ticket.trip.cancel_reason}
              </strong>
            </p>
          ) : null}
        </div>
      ) : ticket.trip_id ? (
        <p className="text-xs text-muted-foreground">
          ID de viaje asociado:{" "}
          <code className="font-mono">{ticket.trip_id}</code> (sin detalle
          disponible).
        </p>
      ) : null}

      {/* Control de estado */}
      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        <Label htmlFor="ticket-status-select">Estado del ticket</Label>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Select
              value={nextStatus}
              onValueChange={(value) => {
                if (
                  value &&
                  SUPPORT_TICKET_STATUSES.includes(value as SupportTicketStatus)
                ) {
                  setNextStatus(value as SupportTicketStatus);
                }
              }}
              disabled={isMutating}
            >
              <SelectTrigger id="ticket-status-select" className="w-full">
                <SelectValue>
                  {SUPPORT_TICKET_STATUS_LABELS[nextStatus]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {SUPPORT_TICKET_STATUSES.map((st) => (
                  <SelectItem key={st} value={st}>
                    {SUPPORT_TICKET_STATUS_LABELS[st]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <AuroraButton
            type="button"
            variant="primary"
            size="md"
            loading={isMutating}
            loadingText="Guardando"
            disabled={nextStatus === ticket.status}
            onClick={handleSaveStatus}
          >
            Guardar estado
          </AuroraButton>
        </div>
      </div>
    </div>
  );
}

export interface SupportTicketsTabProps {
  tickets: TaxiyaSupportTicketRecord[];
  localities: TaxiyaLocality[];
}

export function SupportTicketsTab({
  tickets,
  localities,
}: SupportTicketsTabProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [localityFilter, setLocalityFilter] = React.useState("all");
  const [emergenciesOnly, setEmergenciesOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const [inspectingTicketId, setInspectingTicketId] = React.useState<
    string | null
  >(null);

  const inspectingTicket = React.useMemo(
    () => tickets.find((t) => t.id === inspectingTicketId) ?? null,
    [tickets, inspectingTicketId]
  );

  const openEmergenciesCount = React.useMemo(
    () =>
      tickets.filter((t) => t.status !== "resolved" && t.is_emergency).length,
    [tickets]
  );

  const localityOptions = React.useMemo<FilterSelectOption[]>(
    () => [
      { value: "all", label: "Todas las localidades" },
      ...localities.map((loc) => ({
        value: loc.id,
        label: loc.name,
      })),
    ],
    [localities]
  );

  const filteredTickets = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusFilter !== "all" && ticket.status !== statusFilter) {
        return false;
      }
      if (localityFilter !== "all" && ticket.locality_id !== localityFilter) {
        return false;
      }
      if (emergenciesOnly && !ticket.is_emergency) {
        return false;
      }
      if (!q) return true;
      return (
        ticket.description.toLowerCase().includes(q) ||
        ticket.user_name.toLowerCase().includes(q) ||
        (ticket.user_phone ?? "").toLowerCase().includes(q) ||
        (ticket.user_email ?? "").toLowerCase().includes(q) ||
        formatTicketCategoryLabel(ticket.category).toLowerCase().includes(q)
      );
    });
  }, [tickets, search, statusFilter, localityFilter, emergenciesOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTickets = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredTickets.slice(start, start + PAGE_SIZE);
  }, [filteredTickets, safePage]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    localityFilter !== "all" ||
    emergenciesOnly;

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setLocalityFilter("all");
    setEmergenciesOnly(false);
    setPage(1);
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("is_emergency", {
          header: "Prioridad y categoría",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="min-w-52 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.is_emergency ? (
                    <StatusBadge tone="error" icon="siren" label="Emergencia" />
                  ) : null}
                  <span className="rounded-md border border-border bg-secondary/60 px-2 py-0.5 text-xs font-medium text-foreground">
                    {formatTicketCategoryLabel(item.category)}
                  </span>
                </div>
                <p
                  className="max-w-xs truncate text-xs text-muted-foreground"
                  title={item.description}
                >
                  {item.description}
                </p>
              </div>
            );
          },
        }),
        columnHelper.accessor("user_name", {
          header: "Usuario",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="space-y-0.5 text-xs">
                <Link
                  href={`/usuarios/${item.user_id}`}
                  className="font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {item.user_name}
                </Link>
                {item.user_phone ? (
                  <p className="font-mono text-muted-foreground">
                    {item.user_phone}
                  </p>
                ) : null}
              </div>
            );
          },
        }),
        columnHelper.accessor("locality_name", {
          header: "Localidad y viaje",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="space-y-1 text-xs">
                <p className="font-medium text-foreground">
                  {item.locality_name}
                </p>
                {item.trip_id ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-primary">
                    <AppIcon name="route" size="xs" />
                    <span>Viaje vinculado</span>
                  </span>
                ) : (
                  <span className="text-muted-foreground">Sin viaje</span>
                )}
              </div>
            );
          },
        }),
        columnHelper.accessor("status", {
          header: "Estado",
          cell: (info) => {
            const status = info.getValue();
            return (
              <StatusBadge
                tone={getTicketStatusTone(status)}
                label={SUPPORT_TICKET_STATUS_LABELS[status]}
              />
            );
          },
        }),
        columnHelper.accessor("created_at", {
          header: "Fecha (AR)",
          cell: (info) => (
            <span className="font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground">
              {formatDateTimeAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          enableSorting: false,
          cell: ({ row }) => (
            <div className="flex justify-end">
              <AuroraButton
                type="button"
                variant="secondary"
                size="sm"
                leftIcon="eye"
                onClick={() => setInspectingTicketId(row.original.id)}
              >
                Ver detalle
              </AuroraButton>
            </div>
          ),
        }),
      ]),
    []
  );

  return (
    <div className="space-y-4">
      {/* Alerta superior de emergencias abiertas */}
      {openEmergenciesCount > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[color-mix(in_srgb,var(--aurora-error)_50%,transparent)] bg-[color-mix(in_srgb,var(--aurora-error)_12%,transparent)] px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-error)_18%,transparent)] text-[var(--aurora-error)]">
              <AppIcon name="siren" size="md" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#B83248] dark:text-[#FF8A9B]">
                {openEmergenciesCount === 1
                  ? "Hay 1 ticket de emergencia abierto"
                  : `Hay ${formatIntegerAR(openEmergenciesCount)} tickets de emergencia abiertos`}
              </p>
              <p className="text-xs text-muted-foreground">
                Se muestran primero en el listado para asistencia inmediata.
              </p>
            </div>
          </div>

          <AuroraButton
            type="button"
            variant="danger"
            size="sm"
            onClick={() => {
              setEmergenciesOnly(true);
              setStatusFilter("open");
              setPage(1);
            }}
          >
            Ver emergencias
          </AuroraButton>
        </div>
      ) : null}

      {/* Barra de filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar por descripción, usuario o teléfono"
              aria-label="Buscar tickets de soporte"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-3">
            <FilterSelect
              value={statusFilter}
              onValueChange={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
              icon="filter"
              ariaLabel="Filtrar tickets por estado"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-3">
            <FilterSelect
              value={localityFilter}
              onValueChange={(next) => {
                setLocalityFilter(next);
                setPage(1);
              }}
              options={localityOptions}
              icon="mapPin"
              ariaLabel="Filtrar tickets por localidad"
            />
          </div>

          <div className="flex items-center md:col-span-2">
            <button
              type="button"
              aria-pressed={emergenciesOnly}
              onClick={() => {
                setEmergenciesOnly((prev) => !prev);
                setPage(1);
              }}
              className={cn(
                "inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                emergenciesOnly
                  ? "border-[color-mix(in_srgb,var(--aurora-error)_50%,transparent)] bg-[color-mix(in_srgb,var(--aurora-error)_15%,transparent)] text-[#B83248] dark:text-[#FF8A9B]"
                  : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              )}
            >
              <AppIcon name="siren" size="xs" />
              <span className="truncate">Solo emergencias</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredTickets.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(tickets.length)}
            </strong>{" "}
            {tickets.length === 1 ? "ticket" : "tickets"}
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
        data={paginatedTickets}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Tickets de soporte de TaxiYa"
        emptyIcon="headset"
        emptyTitle={
          tickets.length === 0
            ? "No hay tickets de soporte registrados"
            : "No se encontraron tickets con esos filtros"
        }
        emptyDescription={
          tickets.length === 0
            ? "Cuando pasajeros o conductores envíen reportes o alertas desde TaxiYa aparecerán ordenados por prioridad acá."
            : "Probá limpiando los filtros o cambiando el criterio de búsqueda."
        }
        emptyAction={
          tickets.length > 0 && hasActiveFilters ? (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(item) => (
          <div
            className={cn(
              "space-y-3 rounded-xl border bg-card p-4 shadow-[var(--aurora-shadow-xs)]",
              item.is_emergency && item.status !== "resolved"
                ? "border-[color-mix(in_srgb,var(--aurora-error)_55%,transparent)]"
                : "border-border"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.is_emergency ? (
                  <StatusBadge tone="error" icon="siren" label="Emergencia" />
                ) : null}
                <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-foreground">
                  {formatTicketCategoryLabel(item.category)}
                </span>
              </div>
              <StatusBadge
                tone={getTicketStatusTone(item.status)}
                label={SUPPORT_TICKET_STATUS_LABELS[item.status]}
              />
            </div>

            <p className="line-clamp-3 text-xs text-foreground">
              {item.description}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {item.user_name} · {item.locality_name}
              </span>
              <span className="font-mono text-[11px] tabular-nums">
                {formatDateTimeAR(item.created_at)}
              </span>
            </div>

            <div className="flex justify-end border-t border-border/80 pt-3">
              <AuroraButton
                variant="secondary"
                size="sm"
                leftIcon="eye"
                onClick={() => setInspectingTicketId(item.id)}
              >
                Ver detalle
              </AuroraButton>
            </div>
          </div>
        )}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredTickets.length}
          itemLabel="tickets"
          onPageChange={setPage}
        />
      ) : null}

      {/* Modal de detalle del ticket */}
      <Modal
        open={Boolean(inspectingTicket)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setInspectingTicketId(null);
        }}
        size="lg"
        title={
          inspectingTicket
            ? `Ticket de ${formatTicketCategoryLabel(inspectingTicket.category)}`
            : "Detalle del ticket"
        }
        description={
          inspectingTicket
            ? `Creado el ${formatDateTimeAR(inspectingTicket.created_at)} · ${inspectingTicket.locality_name}`
            : undefined
        }
      >
        {inspectingTicket ? (
          <TicketDetailBody
            key={inspectingTicket.id}
            ticket={inspectingTicket}
            onClose={() => setInspectingTicketId(null)}
          />
        ) : null}
      </Modal>
    </div>
  );
}
