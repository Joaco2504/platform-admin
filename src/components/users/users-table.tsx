"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GlobalStatusBadge } from "@/components/users/user-status-badges";
import {
  MEMBERSHIP_STATUS_LABELS,
  PLAN_TIER_SHORT_LABELS,
} from "@/modules/core/constants";
import { formatDateTimeAR, formatIntegerAR } from "@/modules/core/formatters";
import type { CoreUserListItem, UsersListResult } from "@/modules/core/types";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, CoreUserListItem>();

interface UsersTableProps {
  result: UsersListResult;
  hasActiveFilters: boolean;
  activeAppId: string | null;
}

export function UsersTable({
  result,
  hasActiveFilters,
  activeAppId,
}: UsersTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const buildDetailHref = React.useCallback(
    (userId: string) => {
      if (!activeAppId) {
        return `/usuarios/${userId}`;
      }
      return `/usuarios/${userId}?app=${encodeURIComponent(activeAppId)}`;
    },
    [activeAppId]
  );

  function goToPage(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(nextPage));
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function handleResetFilters() {
    const params = new URLSearchParams();
    if (activeAppId) {
      params.set("app", activeAppId);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "user",
          header: "Usuario",
          cell: ({ row }) => {
            const user = row.original;
            const displayName = user.full_name?.trim() || "Sin nombre";
            const contact =
              user.email?.trim() || user.phone?.trim() || "Sin contacto";
            return (
              <div className="min-w-44 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={buildDetailHref(user.id)}
                    className="font-medium text-foreground hover:text-primary hover:underline"
                  >
                    {displayName}
                  </Link>
                  {user.is_superadmin ? (
                    <Badge className="gap-1 bg-primary text-primary-foreground text-[11px]">
                      <ShieldCheck className="size-3" aria-hidden="true" />
                      Superadmin
                    </Badge>
                  ) : null}
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {contact}
                </p>
                {user.email && user.phone ? (
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {user.phone}
                  </p>
                ) : null}
              </div>
            );
          },
        }),
        columnHelper.accessor("global_status", {
          header: "Estado global",
          cell: (info) => <GlobalStatusBadge status={info.getValue()} />,
        }),
        columnHelper.display({
          id: "memberships",
          header: "Aplicaciones y membresías",
          cell: ({ row }) => {
            const memberships = row.original.memberships;
            if (memberships.length === 0) {
              return (
                <span className="text-xs text-muted-foreground">
                  Sin membresías
                </span>
              );
            }
            return (
              <div className="flex flex-wrap gap-1.5">
                {memberships.map((membership) => {
                  const isSuspended = membership.status === "suspended";
                  const isPending =
                    membership.status === "pending_verification";
                  const statusLabel = MEMBERSHIP_STATUS_LABELS[membership.status];
                  const tierLabel =
                    PLAN_TIER_SHORT_LABELS[membership.subscription_tier];

                  return (
                    <Badge
                      key={membership.id || membership.app_id}
                      variant={isSuspended ? "destructive" : "outline"}
                      className={
                        isPending
                          ? "border-primary/60 text-foreground font-normal"
                          : "font-normal"
                      }
                    >
                      <span className="font-medium">{membership.app_name}</span>
                      <span className="mx-1 opacity-50">/</span>
                      <span>{statusLabel}</span>
                      <span className="mx-1 opacity-50">/</span>
                      <span>{tierLabel}</span>
                    </Badge>
                  );
                })}
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "locality",
          header: "Localidad",
          cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">
              {row.original.default_locality_name || "Sin localidad"}
            </span>
          ),
        }),
        columnHelper.accessor("latest_last_seen_at", {
          header: "Última actividad",
          cell: (info) => (
            <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
              {info.getValue()
                ? formatDateTimeAR(info.getValue())
                : "Sin actividad"}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Ficha</span>,
          cell: ({ row }) => (
            <div className="flex justify-end">
              <Link href={buildDetailHref(row.original.id)}>
                <Button type="button" variant="outline" size="xs">
                  <span>Ver ficha</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          ),
        }),
      ]),
    [buildDetailHref]
  );

  const table = useTable({
    features,
    columns,
    data: result.items,
  });

  const startRow =
    result.totalCount === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const endRow = Math.min(result.page * result.pageSize, result.totalCount);

  return (
    <div className="rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-36 text-center">
                <div className="flex flex-col items-center justify-center gap-2 py-4">
                  <p className="text-sm font-medium text-foreground">
                    {hasActiveFilters
                      ? "No se encontraron usuarios con los filtros activos"
                      : activeAppId
                        ? "No hay usuarios con membresía en esta aplicación"
                        : "Todavía no hay usuarios registrados"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {hasActiveFilters
                      ? "Probá cambiar la búsqueda o quitar los filtros de estado, plan o multi-aplicación."
                      : activeAppId
                        ? "Cambiá el selector superior a Todas las aplicaciones para ver el listado completo."
                        : "Cuando se creen cuentas en las aplicaciones aparecerán en esta tabla."}
                  </p>
                  {hasActiveFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={handleResetFilters}
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      <span>Limpiar filtros</span>
                    </Button>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span className="tabular-nums">
          Mostrando {formatIntegerAR(startRow)} a {formatIntegerAR(endRow)} de{" "}
          {formatIntegerAR(result.totalCount)} perfiles
        </span>

        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Página {result.page} de {result.totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={result.page <= 1}
            onClick={() => goToPage(result.page - 1)}
          >
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            <span>Anterior</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={result.page >= result.totalPages}
            onClick={() => goToPage(result.page + 1)}
          >
            <span>Siguiente</span>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
