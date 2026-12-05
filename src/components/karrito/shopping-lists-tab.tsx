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
import { SearchInput } from "@/components/aurora/search-input";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  formatDateTimeAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import type { KarritoShoppingListRecord } from "@/modules/karrito/types";

const PAGE_SIZE = 15;

const columnHelper = createAuroraColumnHelper<KarritoShoppingListRecord>();

const TYPE_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todas las listas" },
  { value: "shared", label: "Compartidas" },
  { value: "private", label: "Privadas" },
];

export interface ShoppingListsTabProps {
  lists: KarritoShoppingListRecord[];
}

export function ShoppingListsTab({ lists }: ShoppingListsTabProps) {
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const filteredLists = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return lists.filter((item) => {
      if (typeFilter === "shared" && !item.is_shared) return false;
      if (typeFilter === "private" && item.is_shared) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.owner_name ?? "").toLowerCase().includes(q) ||
        (item.owner_email ?? "").toLowerCase().includes(q) ||
        (item.share_code ?? "").toLowerCase().includes(q)
      );
    });
  }, [lists, search, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLists.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedLists = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLists.slice(start, start + PAGE_SIZE);
  }, [filteredLists, safePage]);

  const hasActiveFilters = search.trim().length > 0 || typeFilter !== "all";

  function clearFilters() {
    setSearch("");
    setTypeFilter("all");
    setPage(1);
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("title", {
          header: "Lista",
          cell: (info) => (
            <div className="flex min-w-44 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]">
                <AppIcon name="listCheck" size="sm" />
              </span>
              <p className="truncate font-semibold text-foreground">
                {info.getValue()}
              </p>
            </div>
          ),
        }),
        columnHelper.accessor("owner_name", {
          header: "Propietario",
          cell: ({ row }) => {
            const item = row.original;
            const ownerLabel =
              item.owner_name ||
              item.owner_email ||
              `Usuario ${item.owner_id.slice(0, 8)}`;
            return (
              <Link
                href={`/usuarios/${item.owner_id}`}
                className="text-xs font-medium text-foreground hover:text-primary hover:underline"
              >
                {ownerLabel}
              </Link>
            );
          },
        }),
        columnHelper.accessor("is_shared", {
          header: "Visibilidad",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge
                  tone={item.is_shared ? "info" : "neutral"}
                  showDot={false}
                  icon={item.is_shared ? "share" : "lock"}
                  label={item.is_shared ? "Compartida" : "Privada"}
                />
                {item.is_shared && item.share_code ? (
                  <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                    {item.share_code}
                  </code>
                ) : null}
              </div>
            );
          },
        }),
        columnHelper.accessor("members_count", {
          header: "Miembros",
          cell: (info) => (
            <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
              {formatIntegerAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("total_items", {
          header: "Ítems (marcados / total)",
          cell: ({ row }) => {
            const item = row.original;
            const pct =
              item.total_items > 0
                ? Math.round((item.checked_items / item.total_items) * 100)
                : 0;
            return (
              <div className="min-w-36 space-y-1">
                <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                  <span className="font-semibold text-foreground">
                    {formatIntegerAR(item.checked_items)} /{" "}
                    {formatIntegerAR(item.total_items)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {pct}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-[var(--aurora-turquoise)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("updated_at", {
          header: "Última actualización (AR)",
          cell: (info) => (
            <span className="font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground">
              {formatDateTimeAR(info.getValue())}
            </span>
          ),
        }),
      ]),
    []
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
              placeholder="Buscar por título de lista, propietario o código"
              aria-label="Buscar listas de compras"
            />
          </div>
          <div className="md:col-span-4">
            <FilterSelect
              value={typeFilter}
              onValueChange={(next) => {
                setTypeFilter(next);
                setPage(1);
              }}
              options={TYPE_FILTER_OPTIONS}
              icon="filter"
              ariaLabel="Filtrar por tipo de lista"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredLists.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(lists.length)}
            </strong>{" "}
            {lists.length === 1 ? "lista" : "listas"}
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
        data={paginatedLists}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Listas de compras en Karrito"
        emptyIcon="listCheck"
        emptyTitle={
          lists.length === 0
            ? "Todavía no hay listas creadas en Karrito"
            : "No se encontraron listas con esos filtros"
        }
        emptyDescription={
          lists.length === 0
            ? "Cuando los usuarios creen listas de compras desde la app aparecerán acá."
            : "Probá limpiando los filtros o cambiando el criterio de búsqueda."
        }
        emptyAction={
          lists.length > 0 && hasActiveFilters ? (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(item) => {
          const ownerLabel =
            item.owner_name ||
            item.owner_email ||
            `Usuario ${item.owner_id.slice(0, 8)}`;
          const pct =
            item.total_items > 0
              ? Math.round((item.checked_items / item.total_items) * 100)
              : 0;
          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-semibold text-foreground">
                    {item.title}
                  </p>
                  <Link
                    href={`/usuarios/${item.owner_id}`}
                    className="block truncate text-xs text-primary hover:underline"
                  >
                    {ownerLabel}
                  </Link>
                </div>
                <StatusBadge
                  tone={item.is_shared ? "info" : "neutral"}
                  showDot={false}
                  icon={item.is_shared ? "share" : "lock"}
                  label={item.is_shared ? "Compartida" : "Privada"}
                />
              </div>

              <div className="space-y-1.5 rounded-lg bg-secondary/45 p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Ítems marcados / totales
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatIntegerAR(item.checked_items)} /{" "}
                    {formatIntegerAR(item.total_items)} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-[var(--aurora-turquoise)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">
                  {formatIntegerAR(item.members_count)} miembros
                  {item.is_shared && item.share_code
                    ? ` · ${item.share_code}`
                    : ""}
                </span>
                <span className="font-mono text-[11px] tabular-nums">
                  {formatDateTimeAR(item.updated_at)}
                </span>
              </div>
            </div>
          );
        }}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredLists.length}
          itemLabel="listas"
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
