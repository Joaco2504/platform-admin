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
  AlertCircle,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { InlineNameEditor } from "@/components/users/inline-name-editor";
import {
  AssignAppQuickPopover,
  MembershipQuickPopover,
  type SuspendRequest,
} from "@/components/users/membership-quick-popover";
import { setUserStatusAction } from "@/modules/core/actions/users";
import {
  formatCompactDateTimeAR,
  formatIntegerAR,
  getUserInitials,
} from "@/modules/core/formatters";
import type {
  AppSelectorOption,
  CoreUserListItem,
  UsersListResult,
} from "@/modules/core/types";
import { TAXIYA_APP_IDS } from "@/modules/taxiya/constants";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, CoreUserListItem>();

function isTaxiyaApp(appId: string): boolean {
  return (TAXIYA_APP_IDS as readonly string[]).includes(appId);
}

interface UsersTableProps {
  result: UsersListResult;
  availableApps: AppSelectorOption[];
  currentAdminUserId: string;
  hasActiveFilters: boolean;
  activeAppId: string | null;
  onClearAllFilters: () => void;
}

export function UsersTable({
  result,
  availableApps,
  currentAdminUserId,
  hasActiveFilters,
  activeAppId,
  onClearAllFilters,
}: UsersTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [pendingSuspend, setPendingSuspend] =
    React.useState<SuspendRequest | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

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

  function confirmSuspend() {
    if (!pendingSuspend) return;
    const req = pendingSuspend;
    setFeedback(null);

    startTransition(async () => {
      const actionResult = await setUserStatusAction({
        p_user_id: req.userId,
        p_app_id: req.appId,
        p_status: "suspended",
      });

      setFeedback(
        actionResult.ok
          ? { type: "success", text: actionResult.message }
          : { type: "error", text: actionResult.error }
      );
      setPendingSuspend(null);
    });
  }

  const handleSuccessFeedback = React.useCallback((message: string) => {
    setFeedback({ type: "success", text: message });
  }, []);

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "user",
          header: "Usuario",
          cell: ({ row }) => {
            const user = row.original;
            const initials = getUserInitials(
              user.full_name,
              user.email,
              user.phone
            );
            const contact = [user.email?.trim(), user.phone?.trim()]
              .filter(Boolean)
              .join(" · ");

            return (
              <div className="flex min-w-56 items-center gap-3">
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    user.global_status === "banned"
                      ? "bg-destructive/15 text-destructive"
                      : user.is_superadmin
                        ? "bg-primary/20 text-foreground ring-1 ring-primary/50"
                        : "bg-muted text-foreground"
                  )}
                  aria-hidden="true"
                >
                  {initials}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <InlineNameEditor
                      userId={user.id}
                      initialName={user.full_name}
                      onSuccess={handleSuccessFeedback}
                    />
                    {user.is_superadmin ? (
                      <Badge className="gap-1 bg-primary text-primary-foreground text-[10px]">
                        <ShieldCheck className="size-2.5" aria-hidden="true" />
                        Superadmin
                      </Badge>
                    ) : null}
                    {user.global_status === "banned" ? (
                      <Badge variant="destructive" className="gap-1 text-[10px]">
                        <Ban className="size-2.5" aria-hidden="true" />
                        Baneado
                      </Badge>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {contact || "Sin correo ni teléfono"}
                  </p>
                </div>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "memberships",
          header: "Membresías",
          cell: ({ row }) => {
            const user = row.original;
            const userName =
              user.full_name?.trim() ||
              user.email?.trim() ||
              user.phone?.trim() ||
              "este usuario";
            const isOwnAccount = user.id === currentAdminUserId;
            const assignedIds = new Set(user.memberships.map((m) => m.app_id));
            const unassignedApps = availableApps.filter(
              (app) => !assignedIds.has(app.id)
            );

            return (
              <div className="flex flex-wrap items-center gap-1.5">
                {user.memberships.map((membership) => (
                  <MembershipQuickPopover
                    key={membership.id || membership.app_id}
                    userId={user.id}
                    userName={userName}
                    membership={membership}
                    isOwnAccount={isOwnAccount}
                    onSuccess={handleSuccessFeedback}
                    onRequestSuspend={setPendingSuspend}
                  />
                ))}
                {user.memberships.length === 0 ? (
                  <span className="text-xs text-muted-foreground">
                    Sin membresías
                  </span>
                ) : null}
                <AssignAppQuickPopover
                  userId={user.id}
                  userName={userName}
                  unassignedApps={unassignedApps}
                  isOwnAccount={isOwnAccount}
                  onSuccess={handleSuccessFeedback}
                  onRequestSuspend={setPendingSuspend}
                />
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "context",
          header: "Localidad y actividad",
          cell: ({ row }) => {
            const user = row.original;
            return (
              <div className="min-w-36 space-y-0.5 text-xs">
                <p className="font-medium text-foreground">
                  {user.default_locality_name || "Sin localidad"}
                </p>
                <p className="tabular-nums text-muted-foreground">
                  {formatCompactDateTimeAR(user.latest_last_seen_at)}
                </p>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Ficha</span>,
          cell: ({ row }) => (
            <div className="flex justify-end">
              <Link href={buildDetailHref(row.original.id)}>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <span>Ver ficha</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          ),
        }),
      ]),
    [
      availableApps,
      buildDetailHref,
      currentAdminUserId,
      handleSuccessFeedback,
    ]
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
    <div className="space-y-3">
      {feedback ? (
        <Alert variant={feedback.type === "error" ? "destructive" : "default"}>
          {feedback.type === "error" ? (
            <AlertCircle className="size-4" />
          ) : (
            <CheckCircle2 className="size-4 text-secondary" />
          )}
          <AlertDescription>{feedback.text}</AlertDescription>
        </Alert>
      ) : null}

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
                        onClick={onClearAllFilters}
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

      {/* Confirmación destructiva para suspensión rápida */}
      <AlertDialog
        open={Boolean(pendingSuspend)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setPendingSuspend(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Suspender el acceso de &ldquo;{pendingSuspend?.userName}&rdquo; en{" "}
              {pendingSuspend?.appName}?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <span className="block">
                El usuario quedará suspendido en {pendingSuspend?.appName} hasta
                que vuelvas a activar su membresía.
              </span>
              {pendingSuspend?.appId && isTaxiyaApp(pendingSuspend.appId) ? (
                <span className="block font-medium text-foreground">
                  En versiones anteriores de TaxiYa la suspensión también
                  desactiva taxiya.profiles.
                </span>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isMutating}
              onClick={confirmSuspend}
            >
              {isMutating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Suspendiendo
                </>
              ) : (
                "Suspender acceso"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
