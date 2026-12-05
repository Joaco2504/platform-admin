"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { EmptyState } from "@/components/aurora/empty-state";
import { LoadingState } from "@/components/aurora/loading-state";
import type { AppIconName } from "@/lib/design/icons";

export const auroraTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
});

export type AuroraTableFeatures = typeof auroraTableFeatures;
export type AuroraColumnDef<TData extends RowData> = ColumnDef<
  AuroraTableFeatures,
  TData,
  unknown
>;

export function createAuroraColumnHelper<TData extends RowData>() {
  return createColumnHelper<AuroraTableFeatures, TData>();
}

export interface DataTableProps<TData extends RowData> {
  data: TData[];
  columns: AuroraColumnDef<TData>[];
  loading?: boolean;
  skeletonRows?: number;
  enableSorting?: boolean;
  initialSorting?: SortingState;
  getRowId?: (originalRow: TData, index: number) => string;
  onRowClick?: (row: TData) => void;
  renderMobileCard?: (row: TData, index: number) => ReactNode;
  emptyIcon?: AppIconName;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  caption?: string;
  className?: string;
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  loading = false,
  skeletonRows = 6,
  enableSorting = true,
  initialSorting = [],
  getRowId,
  onRowClick,
  renderMobileCard,
  emptyIcon = "inbox",
  emptyTitle = "No se encontraron registros",
  emptyDescription = "Ajustá los filtros o creá un nuevo registro para verlo en esta tabla.",
  emptyAction,
  caption,
  className,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);

  const table = useTable<AuroraTableFeatures, TData>({
    features: auroraTableFeatures,
    data,
    columns,
    enableSorting,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getRowId,
  });

  if (loading) {
    return <LoadingState variant="table" rows={skeletonRows} className={className} />;
  }

  const rows = table.getRowModel().rows;

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className={className}
      />
    );
  }

  return (
    <div className={cn("w-full", className)}>
      {renderMobileCard ? (
        <div className="space-y-3 md:hidden">
          {rows.map((row, index) => (
            <div key={row.id}>{renderMobileCard(row.original, index)}</div>
          ))}
        </div>
      ) : null}

      <div
        className={cn(
          "w-full overflow-hidden rounded-xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]",
          renderMobileCard && "hidden md:block"
        )}
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            {caption ? <caption className="sr-only">{caption}</caption> : null}
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b border-border bg-secondary/55"
                >
                  {headerGroup.headers.map((header) => {
                    const canSort = enableSorting && header.column.getCanSort();
                    const sortDirection = header.column.getIsSorted();

                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={
                          sortDirection === "asc"
                            ? "ascending"
                            : sortDirection === "desc"
                              ? "descending"
                              : canSort
                                ? "none"
                                : undefined
                        }
                        className="px-4 py-3 text-xs font-semibold text-muted-foreground whitespace-nowrap"
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span>
                              <table.FlexRender header={header} />
                            </span>
                            <AppIcon
                              name={
                                sortDirection === "asc"
                                  ? "arrowUp"
                                  : sortDirection === "desc"
                                    ? "arrowDown"
                                    : "sort"
                              }
                              size="xs"
                              className={cn(
                                sortDirection
                                  ? "text-primary"
                                  : "opacity-55"
                              )}
                            />
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-border/80">
              {rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={
                    onRowClick ? () => onRowClick(row.original) : undefined
                  }
                  className={cn(
                    "transition-colors hover:bg-secondary/45",
                    onRowClick && "cursor-pointer"
                  )}
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-4 py-3.5 align-middle text-sm text-foreground"
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
