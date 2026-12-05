"use client";

import * as React from "react";
import Link from "next/link";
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
import { Pagination } from "@/components/aurora/pagination";
import { PlanBadge } from "@/components/aurora/plan-badge";
import { SearchInput } from "@/components/aurora/search-input";
import { StatusBadge } from "@/components/aurora/status-badge";
import { formatDateAR, formatIntegerAR } from "@/modules/core/formatters";
import { KARRITO_TO_CORE_PLAN_MAP } from "@/modules/karrito/constants";
import type { KarritoAiProfileRecord } from "@/modules/karrito/types";

const PAGE_SIZE = 15;

const columnHelper = createAuroraColumnHelper<KarritoAiProfileRecord>();

const PLAN_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los planes" },
  { value: "free", label: "Gratuito (free)" },
  { value: "basic_2usd", label: "Sin anuncios (basic_2usd)" },
  { value: "pro_3usd", label: "Premium (pro_3usd)" },
];

const AI_ACTIVITY_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Toda la actividad" },
  { value: "today", label: "Con uso hoy" },
  { value: "history", label: "Con historial de uso" },
];

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: "daily_desc", label: "Mayor daily_ai_count" },
  { value: "date_desc", label: "Última fecha de uso" },
];

export interface AiUsageTabProps {
  profiles: KarritoAiProfileRecord[];
  todayDateAR: string;
}

export function AiUsageTab({ profiles, todayDateAR }: AiUsageTabProps) {
  const [search, setSearch] = React.useState("");
  const [planFilter, setPlanFilter] = React.useState("all");
  const [activityFilter, setActivityFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState("daily_desc");
  const [page, setPage] = React.useState(1);

  const filteredProfiles = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = profiles.filter((item) => {
      if (planFilter !== "all" && item.plan_tier !== planFilter) {
        return false;
      }
      if (activityFilter === "today" && !item.used_ai_today) {
        return false;
      }
      if (
        activityFilter === "history" &&
        !(item.daily_ai_count > 0 || item.last_ai_date !== null)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (item.display_name ?? "").toLowerCase().includes(q) ||
        (item.email ?? "").toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "date_desc") {
        const cmpDate = (b.last_ai_date ?? "").localeCompare(
          a.last_ai_date ?? ""
        );
        if (cmpDate !== 0) return cmpDate;
        return b.daily_ai_count - a.daily_ai_count;
      }
      if (b.daily_ai_count !== a.daily_ai_count) {
        return b.daily_ai_count - a.daily_ai_count;
      }
      return (b.last_ai_date ?? "").localeCompare(a.last_ai_date ?? "");
    });
  }, [profiles, search, planFilter, activityFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProfiles.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedProfiles = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProfiles.slice(start, start + PAGE_SIZE);
  }, [filteredProfiles, safePage]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    planFilter !== "all" ||
    activityFilter !== "all";

  function clearFilters() {
    setSearch("");
    setPlanFilter("all");
    setActivityFilter("all");
    setPage(1);
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("display_name", {
          header: "Usuario",
          cell: ({ row }) => {
            const item = row.original;
            const title =
              item.display_name ||
              (item.email ? item.email.split("@")[0] : "Usuario anónimo");
            return (
              <div className="min-w-48 space-y-0.5">
                <p className="truncate font-semibold text-foreground">
                  {title}
                </p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {item.email ?? `ID ${item.id.slice(0, 8)}`}
                </p>
              </div>
            );
          },
        }),
        columnHelper.accessor("plan_tier", {
          header: "Plan",
          cell: (info) => {
            const tier = info.getValue();
            return (
              <div className="flex flex-wrap items-center gap-1.5">
                <PlanBadge tier={KARRITO_TO_CORE_PLAN_MAP[tier]} />
                <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {tier}
                </code>
              </div>
            );
          },
        }),
        columnHelper.accessor("city", {
          header: "Ciudad",
          cell: (info) => (
            <span className="text-sm text-foreground">{info.getValue()}</span>
          ),
        }),
        columnHelper.accessor("daily_ai_count", {
          header: "Consultas IA",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="inline-flex items-center gap-2">
                <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                  {formatIntegerAR(item.daily_ai_count)}
                </span>
                {item.used_ai_today ? (
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] px-2 py-0.5 text-[10px] font-semibold text-primary">
                    Hoy
                  </span>
                ) : null}
              </div>
            );
          },
        }),
        columnHelper.accessor("last_ai_date", {
          header: "Última fecha IA",
          cell: (info) => {
            const raw = info.getValue();
            return (
              <span className="font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground">
                {raw ? formatDateAR(raw) : "Sin uso"}
              </span>
            );
          },
        }),
        columnHelper.accessor("is_banned", {
          header: "Estado",
          cell: (info) => (
            <StatusBadge
              tone={info.getValue() ? "error" : "success"}
              label={info.getValue() ? "Baneado" : "Activo"}
            />
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          enableSorting: false,
          cell: ({ row }) => (
            <div className="flex justify-end">
              <Link href={`/usuarios/${row.original.id}`}>
                <AuroraButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  rightIcon="externalLink"
                >
                  Gestionar usuario
                </AuroraButton>
              </Link>
            </div>
          ),
        }),
      ]),
    []
  );

  return (
    <div className="space-y-4">
      {/* Nota de solo lectura */}
      <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground">
        <AppIcon name="shield" size="sm" className="shrink-0 text-primary" />
        <span>
          Monitoreo en solo lectura sobre{" "}
          <code className="font-mono">karrito.users_profile</code> (referencia
          AR: <code className="font-mono">{formatDateAR(todayDateAR)}</code>).
          Los cambios de plan o baneo se gestionan desde la ficha central de
          usuarios.
        </span>
      </div>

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
              placeholder="Buscar por nombre, correo o ciudad"
              aria-label="Buscar consumo de IA por usuario"
            />
          </div>

          <div className="sm:col-span-4 md:col-span-3">
            <FilterSelect
              value={planFilter}
              onValueChange={(next) => {
                setPlanFilter(next);
                setPage(1);
              }}
              options={PLAN_FILTER_OPTIONS}
              icon="crown"
              ariaLabel="Filtrar por plan de Karrito"
            />
          </div>

          <div className="sm:col-span-4 md:col-span-3">
            <FilterSelect
              value={activityFilter}
              onValueChange={(next) => {
                setActivityFilter(next);
                setPage(1);
              }}
              options={AI_ACTIVITY_OPTIONS}
              icon="brain"
              ariaLabel="Filtrar por actividad de IA"
            />
          </div>

          <div className="sm:col-span-4 md:col-span-2">
            <FilterSelect
              value={sortBy}
              onValueChange={(next) => {
                setSortBy(next);
                setPage(1);
              }}
              options={SORT_OPTIONS}
              icon="sort"
              ariaLabel="Ordenar consumo de IA"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredProfiles.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(profiles.length)}
            </strong>{" "}
            perfiles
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
        data={paginatedProfiles}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Consumo de IA en Karrito"
        emptyIcon="brain"
        emptyTitle={
          profiles.length === 0
            ? "Todavía no hay perfiles registrados en Karrito"
            : "No se encontraron perfiles con esos filtros"
        }
        emptyDescription={
          profiles.length === 0
            ? "Cuando los usuarios abran Karrito, el consumo diario de IA aparecerá acá."
            : "Probá limpiando los filtros o cambiando el criterio de búsqueda."
        }
        emptyAction={
          profiles.length > 0 && hasActiveFilters ? (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(item) => {
          const title =
            item.display_name ||
            (item.email ? item.email.split("@")[0] : "Usuario anónimo");
          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-semibold text-foreground">
                    {title}
                  </p>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {item.email ?? `ID ${item.id.slice(0, 8)}`} · {item.city}
                  </p>
                </div>
                <StatusBadge
                  tone={item.is_banned ? "error" : "success"}
                  label={item.is_banned ? "Baneado" : "Activo"}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <PlanBadge tier={KARRITO_TO_CORE_PLAN_MAP[item.plan_tier]} />
                <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {item.plan_tier}
                </code>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary/45 p-2.5 text-xs">
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Consultas IA
                  </p>
                  <p className="font-mono font-semibold tabular-nums text-foreground">
                    {formatIntegerAR(item.daily_ai_count)}
                    {item.used_ai_today ? " (hoy)" : ""}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Última fecha
                  </p>
                  <p className="font-mono font-semibold tabular-nums text-foreground">
                    {item.last_ai_date
                      ? formatDateAR(item.last_ai_date)
                      : "Sin uso"}
                  </p>
                </div>
              </div>

              <div className="flex justify-end border-t border-border/80 pt-3">
                <Link href={`/usuarios/${item.id}`}>
                  <AuroraButton
                    variant="secondary"
                    size="sm"
                    rightIcon="externalLink"
                  >
                    Gestionar usuario
                  </AuroraButton>
                </Link>
              </div>
            </div>
          );
        }}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredProfiles.length}
          itemLabel="perfiles"
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
