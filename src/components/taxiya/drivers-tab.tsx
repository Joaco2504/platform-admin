"use client";

import * as React from "react";
import Link from "next/link";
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
import { DriverReviewModal } from "@/components/taxiya/driver-review-modal";
import {
  formatDateAR,
  formatDecimalAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import { moderateDriverStatusAction } from "@/modules/taxiya/actions";
import {
  DRIVER_STATUS_LABELS,
  formatCarTypeLabel,
} from "@/modules/taxiya/constants";
import type {
  DriverAccountStatus,
  TaxiyaCompany,
  TaxiyaDriverRecord,
  TaxiyaLocality,
} from "@/modules/taxiya/types";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<TaxiyaDriverRecord>();

const STATUS_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "pending", label: "Pendiente" },
  { value: "active", label: "Activo" },
  { value: "suspended", label: "Suspendido" },
  { value: "revoked", label: "Revocado" },
];

function getDriverStatusTone(status: DriverAccountStatus): StatusBadgeTone {
  if (status === "active") return "success";
  if (status === "pending") return "warning";
  return "error";
}

function PermitBadge({ driver }: { driver: TaxiyaDriverRecord }) {
  if (driver.permit_state === "expired") {
    return <StatusBadge tone="error" label="Vencida" />;
  }
  if (driver.permit_state === "expiring_soon") {
    return (
      <StatusBadge
        tone="warning"
        label={
          driver.permit_days_left === 0
            ? "Vence hoy"
            : driver.permit_days_left === 1
              ? "Vence en 1 día"
              : `Vence en ${driver.permit_days_left} días`
        }
      />
    );
  }
  return <StatusBadge tone="success" label="Vigente" />;
}

export interface DriversTabProps {
  drivers: TaxiyaDriverRecord[];
  companies: TaxiyaCompany[];
  localities: TaxiyaLocality[];
  currentUserId: string;
}

export function DriversTab({
  drivers,
  companies,
  currentUserId,
}: DriversTabProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [companyFilter, setCompanyFilter] = React.useState("all");
  const [expiringPermitOnly, setExpiringPermitOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);

  const [reviewingDriverId, setReviewingDriverId] = React.useState<
    string | null
  >(null);
  const [quickModeration, setQuickModeration] = React.useState<{
    driver: TaxiyaDriverRecord;
    status: DriverAccountStatus;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const reviewingDriver = React.useMemo(
    () => drivers.find((d) => d.user_id === reviewingDriverId) ?? null,
    [drivers, reviewingDriverId]
  );

  const companyOptions = React.useMemo<FilterSelectOption[]>(
    () => [
      { value: "all", label: "Todas las empresas" },
      { value: "independent", label: "Independiente" },
      ...companies.map((c) => ({
        value: c.id,
        label: c.name,
      })),
    ],
    [companies]
  );

  const filteredDrivers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((driver) => {
      if (statusFilter !== "all" && driver.account_status !== statusFilter) {
        return false;
      }
      if (companyFilter === "independent" && driver.company_id !== null) {
        return false;
      }
      if (
        companyFilter !== "all" &&
        companyFilter !== "independent" &&
        driver.company_id !== companyFilter
      ) {
        return false;
      }
      if (expiringPermitOnly && driver.permit_state === "valid") {
        return false;
      }
      if (!q) return true;
      return (
        driver.full_name.toLowerCase().includes(q) ||
        driver.dni.toLowerCase().includes(q) ||
        driver.plate_number.toLowerCase().includes(q) ||
        (driver.municipal_mobile_num ?? "").toLowerCase().includes(q) ||
        driver.phone.toLowerCase().includes(q) ||
        (driver.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [drivers, search, statusFilter, companyFilter, expiringPermitOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredDrivers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedDrivers = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredDrivers.slice(start, start + PAGE_SIZE);
  }, [filteredDrivers, safePage]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    companyFilter !== "all" ||
    expiringPermitOnly;

  function clearAllFilters() {
    setSearch("");
    setStatusFilter("all");
    setCompanyFilter("all");
    setExpiringPermitOnly(false);
    setPage(1);
  }

  function confirmQuickModeration() {
    if (!quickModeration) return;
    const { driver, status } = quickModeration;

    startTransition(async () => {
      const result = await moderateDriverStatusAction({
        user_id: driver.user_id,
        status,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo actualizar el conductor", {
          description: result.error,
        });
      }
      setQuickModeration(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("full_name", {
          header: "Conductor",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="min-w-52 space-y-1">
                <p className="font-semibold text-foreground">
                  {item.full_name}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="font-mono">
                    DNI {item.dni || "Sin DNI"}
                  </span>
                  {item.phone ? (
                    <span className="font-mono">{item.phone}</span>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {item.company_name ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2 py-0.5 font-medium text-foreground">
                      <span
                        aria-hidden="true"
                        className="size-2 rounded-full"
                        style={{
                          backgroundColor:
                            item.company_badge_color ?? "#6657F5",
                        }}
                      />
                      <span className="max-w-36 truncate">
                        {item.company_name}
                      </span>
                    </span>
                  ) : (
                    <span className="rounded-full border border-border bg-secondary/40 px-2 py-0.5 text-muted-foreground">
                      Independiente
                    </span>
                  )}
                  <span className="text-muted-foreground">
                    {item.locality_name}
                  </span>
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("plate_number", {
          header: "Vehículo",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="min-w-44 space-y-1 text-xs">
                <p className="font-medium text-foreground">
                  {item.car_brand} {item.car_model}
                </p>
                <p className="text-muted-foreground">
                  {item.car_color} · {formatCarTypeLabel(item.car_type)}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  <span className="rounded bg-secondary px-1.5 py-0.5 font-semibold text-foreground uppercase">
                    {item.plate_number || "Sin patente"}
                  </span>
                  {item.municipal_mobile_num ? (
                    <span className="rounded bg-secondary/70 px-1.5 py-0.5 text-muted-foreground">
                      Móvil {item.municipal_mobile_num}
                    </span>
                  ) : null}
                </div>
                {!item.show_plate_public || !item.show_permit_public ? (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {!item.show_plate_public ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--aurora-warning)_16%,transparent)] px-2 py-0.5 text-[10px] font-semibold text-[#9E5B08] dark:text-[#FFC06B]">
                        <AppIcon name="eyeOff" size="xs" />
                        Patente oculta
                      </span>
                    ) : null}
                    {!item.show_permit_public ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--aurora-warning)_16%,transparent)] px-2 py-0.5 text-[10px] font-semibold text-[#9E5B08] dark:text-[#FFC06B]">
                        <AppIcon name="eyeOff" size="xs" />
                        Habilitación oculta
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          },
        }),
        columnHelper.accessor("permit_expiry_date", {
          header: "Habilitación",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="space-y-1 text-xs">
                <p className="font-mono font-medium tabular-nums text-foreground">
                  {formatDateAR(item.permit_expiry_date)}
                </p>
                <PermitBadge driver={item} />
              </div>
            );
          },
        }),
        columnHelper.accessor("is_online", {
          header: "Operación",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="space-y-1 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <span
                    aria-hidden="true"
                    className={
                      item.is_online
                        ? "size-2 rounded-full bg-[var(--aurora-success)]"
                        : "size-2 rounded-full bg-muted-foreground/60"
                    }
                  />
                  <span>{item.is_online ? "En línea" : "Desconectado"}</span>
                </span>
                <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums text-muted-foreground">
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <AppIcon
                      name="star"
                      size="xs"
                      className="text-[var(--aurora-amber)]"
                    />
                    {formatDecimalAR(item.rating_avg)}
                  </span>
                  <span>
                    {formatIntegerAR(item.total_trips)}{" "}
                    {item.total_trips === 1 ? "viaje" : "viajes"}
                  </span>
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("account_status", {
          header: "Estado",
          cell: (info) => {
            const status = info.getValue();
            return (
              <StatusBadge
                tone={getDriverStatusTone(status)}
                label={DRIVER_STATUS_LABELS[status]}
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
            const isSelf = item.user_id === currentUserId;
            return (
              <div className="flex items-center justify-end gap-1.5">
                <AuroraButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon="idBadge"
                  onClick={() => setReviewingDriverId(item.user_id)}
                >
                  Revisar legajo
                </AuroraButton>

                <AuroraDropdownMenu>
                  <AuroraDropdownTrigger
                    render={
                      <IconButton
                        icon="moreVertical"
                        size="sm"
                        variant="ghost"
                        disabled={isMutating}
                        label={`Más acciones para ${item.full_name}`}
                      />
                    }
                  />
                  <AuroraDropdownContent align="end" className="w-48">
                    <AuroraDropdownItem
                      icon="idBadge"
                      onClick={() => setReviewingDriverId(item.user_id)}
                    >
                      Revisar legajo
                    </AuroraDropdownItem>
                    <Link href={`/usuarios/${item.user_id}`}>
                      <AuroraDropdownItem icon="user">
                        Ver ficha de usuario
                      </AuroraDropdownItem>
                    </Link>

                    <AuroraDropdownSeparator />

                    <AuroraDropdownItem
                      icon="checkCircle"
                      disabled={isMutating || item.account_status === "active"}
                      onClick={() =>
                        setQuickModeration({ driver: item, status: "active" })
                      }
                    >
                      Aprobar legajo
                    </AuroraDropdownItem>
                    <AuroraDropdownItem
                      icon="ban"
                      variant="danger"
                      disabled={
                        isMutating ||
                        isSelf ||
                        item.account_status === "suspended"
                      }
                      onClick={() =>
                        setQuickModeration({
                          driver: item,
                          status: "suspended",
                        })
                      }
                    >
                      Suspender
                    </AuroraDropdownItem>
                    <AuroraDropdownItem
                      icon="xCircle"
                      variant="danger"
                      disabled={
                        isMutating ||
                        isSelf ||
                        item.account_status === "revoked"
                      }
                      onClick={() =>
                        setQuickModeration({ driver: item, status: "revoked" })
                      }
                    >
                      Revocar legajo
                    </AuroraDropdownItem>
                  </AuroraDropdownContent>
                </AuroraDropdownMenu>
              </div>
            );
          },
        }),
      ]),
    [currentUserId, isMutating]
  );

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar por nombre, DNI, patente, móvil o teléfono"
              aria-label="Buscar conductores"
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
              ariaLabel="Filtrar conductores por estado"
            />
          </div>

          <div className="sm:col-span-6 md:col-span-3">
            <FilterSelect
              value={companyFilter}
              onValueChange={(next) => {
                setCompanyFilter(next);
                setPage(1);
              }}
              options={companyOptions}
              icon="building"
              ariaLabel="Filtrar conductores por empresa"
            />
          </div>

          <div className="flex items-center md:col-span-2">
            <button
              type="button"
              aria-pressed={expiringPermitOnly}
              onClick={() => {
                setExpiringPermitOnly((prev) => !prev);
                setPage(1);
              }}
              className={cn(
                "inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                expiringPermitOnly
                  ? "border-[color-mix(in_srgb,var(--aurora-warning)_50%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_16%,transparent)] text-[#9E5B08] dark:text-[#FFC06B]"
                  : "border-border bg-background text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              )}
            >
              <AppIcon name="document" size="xs" />
              <span className="truncate">Por vencer</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredDrivers.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(drivers.length)}
            </strong>{" "}
            {drivers.length === 1 ? "conductor" : "conductores"}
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
        data={paginatedDrivers}
        columns={columns}
        getRowId={(row) => row.user_id}
        caption="Conductores y legajos de TaxiYa"
        emptyIcon="car"
        emptyTitle={
          drivers.length === 0
            ? "Todavía no hay conductores registrados en este alcance"
            : "No se encontraron conductores con esos filtros"
        }
        emptyDescription={
          drivers.length === 0
            ? "Cuando los choferes carguen su legajo desde TaxiYa Conductores aparecerán acá."
            : "Probá limpiando los filtros o cambiando el criterio de búsqueda."
        }
        emptyAction={
          drivers.length > 0 && hasActiveFilters ? (
            <AuroraButton variant="secondary" onClick={clearAllFilters}>
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(item) => (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="truncate font-semibold text-foreground">
                  {item.full_name}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  DNI {item.dni} · {item.locality_name}
                </p>
              </div>
              <StatusBadge
                tone={getDriverStatusTone(item.account_status)}
                label={DRIVER_STATUS_LABELS[item.account_status]}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary/45 p-2.5 text-xs">
              <div>
                <p className="text-[11px] text-muted-foreground">Vehículo</p>
                <p className="font-medium text-foreground">
                  {item.car_brand} {item.car_model}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground uppercase">
                  {item.plate_number}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">
                  Habilitación
                </p>
                <p className="font-mono font-medium text-foreground">
                  {formatDateAR(item.permit_expiry_date)}
                </p>
                <div className="mt-1">
                  <PermitBadge driver={item} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                {item.company_name ?? "Independiente"} ·{" "}
                {item.is_online ? "En línea" : "Desconectado"}
              </span>
              <span className="font-mono tabular-nums text-foreground">
                {formatDecimalAR(item.rating_avg)} ·{" "}
                {formatIntegerAR(item.total_trips)} viajes
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 pt-3">
              <Link href={`/usuarios/${item.user_id}`}>
                <AuroraButton variant="tertiary" size="sm">
                  Ficha
                </AuroraButton>
              </Link>
              <AuroraButton
                variant="primary"
                size="sm"
                leftIcon="idBadge"
                onClick={() => setReviewingDriverId(item.user_id)}
              >
                Revisar legajo
              </AuroraButton>
            </div>
          </div>
        )}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredDrivers.length}
          itemLabel="conductores"
          onPageChange={setPage}
        />
      ) : null}

      {/* Modal de revisión de legajo */}
      <DriverReviewModal
        open={Boolean(reviewingDriver)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setReviewingDriverId(null);
        }}
        driver={reviewingDriver}
        companies={companies}
        currentUserId={currentUserId}
      />

      {/* Confirmación de moderación rápida */}
      <ConfirmationDialog
        open={Boolean(quickModeration)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) setQuickModeration(null);
        }}
        variant={
          quickModeration?.status === "active" ? "primary" : "danger"
        }
        icon={
          quickModeration?.status === "active" ? "checkCircle" : "alertTriangle"
        }
        title={
          quickModeration
            ? `¿Cambiar el legajo de ${quickModeration.driver.full_name} a ${DRIVER_STATUS_LABELS[quickModeration.status].toLowerCase()}?`
            : "Confirmar cambio de estado"
        }
        description={
          quickModeration?.status === "revoked"
            ? "Se suspenderá su acceso en core.app_memberships para taxiya_conductores y se marcará taxiya.profiles.account_status como revocado."
            : "Se sincronizará el estado del conductor entre core.app_memberships y taxiya.profiles mediante core.admin_set_user_status."
        }
        confirmLabel={
          quickModeration?.status === "active"
            ? "Aprobar legajo"
            : quickModeration?.status === "revoked"
              ? "Revocar legajo"
              : "Suspender conductor"
        }
        loading={isMutating}
        onConfirm={confirmQuickModeration}
      />
    </div>
  );
}
