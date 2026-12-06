"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { IconButton } from "@/components/aurora/icon-button";
import { Pagination } from "@/components/aurora/pagination";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { AuroraTooltip } from "@/components/aurora/tooltip";
import { InlineNameEditor } from "@/components/users/inline-name-editor";
import {
  AssignMembershipModal,
  MembershipQuickPopover,
  type SuspendRequest,
} from "@/components/users/membership-quick-popover";
import { setUserStatusAction } from "@/modules/core/actions/users";
import {
  formatCompactDateTimeAR,
  getUserInitials,
} from "@/modules/core/formatters";
import type {
  AppSelectorOption,
  CoreUserListItem,
  UsersListResult,
} from "@/modules/core/types";
import { TAXIYA_APP_IDS } from "@/modules/taxiya/constants";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const columnHelper = createAuroraColumnHelper<CoreUserListItem>();

function isTaxiyaApp(appId: string): boolean {
  return (TAXIYA_APP_IDS as readonly string[]).includes(appId);
}

interface DerivedUserStatus {
  kind: "banned" | "inactive" | "active";
  label: string;
  tone: "error" | "neutral" | "warning" | "success";
  tooltip: string | null;
}

function resolveUserDisplayStatus(
  user: CoreUserListItem,
  referenceNowMs: number
): DerivedUserStatus {
  if (user.global_status === "banned") {
    return {
      kind: "banned",
      label: "Baneado",
      tone: "error",
      tooltip: "Cuenta bloqueada globalmente en todas las aplicaciones.",
    };
  }

  const allSuspended =
    user.memberships.length > 0 &&
    user.memberships.every((membership) => membership.status === "suspended");

  if (allSuspended) {
    return {
      kind: "inactive",
      label: "Inactivo",
      tone: "warning",
      tooltip: "Todas sus membresías están suspendidas.",
    };
  }

  if (!user.latest_last_seen_at) {
    return {
      kind: "inactive",
      label: "Inactivo",
      tone: "neutral",
      tooltip: "Sin actividad registrada en el sistema.",
    };
  }

  const lastSeenMs = Date.parse(user.latest_last_seen_at);
  if (!Number.isNaN(lastSeenMs) && referenceNowMs - lastSeenMs > THIRTY_DAYS_MS) {
    return {
      kind: "inactive",
      label: "Inactivo",
      tone: "neutral",
      tooltip: "Sin actividad en los últimos 30 días.",
    };
  }

  return {
    kind: "active",
    label: "Activo",
    tone: "success",
    tooltip: null,
  };
}

function getUserDisplayLabel(user: CoreUserListItem): string {
  return (
    user.full_name?.trim() ||
    user.email?.trim() ||
    user.phone?.trim() ||
    "este usuario"
  );
}

interface PendingGlobalAction {
  userId: string;
  userName: string;
  targetStatus: "banned" | "active";
}

interface AssignTarget {
  userId: string;
  userName: string;
  unassignedApps: AppSelectorOption[];
  isOwnAccount: boolean;
}

interface UsersTableProps {
  result: UsersListResult;
  availableApps: AppSelectorOption[];
  currentAdminUserId: string;
  hasActiveFilters: boolean;
  activeAppId: string | null;
  referenceNowMs: number;
  onPageChange: (page: number) => void;
  onClearAllFilters: () => void;
}

export function UsersTable({
  result,
  availableApps,
  currentAdminUserId,
  hasActiveFilters,
  activeAppId,
  referenceNowMs,
  onPageChange,
  onClearAllFilters,
}: UsersTableProps) {
  const router = useRouter();

  const [editingUserId, setEditingUserId] = React.useState<string | null>(null);
  const [assignTarget, setAssignTarget] = React.useState<AssignTarget | null>(
    null
  );
  const [pendingSuspend, setPendingSuspend] =
    React.useState<SuspendRequest | null>(null);
  const [pendingGlobalAction, setPendingGlobalAction] =
    React.useState<PendingGlobalAction | null>(null);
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

  const handleDataMutated = React.useCallback(() => {
    router.refresh();
  }, [router]);

  function confirmSuspend() {
    if (!pendingSuspend) return;
    const req = pendingSuspend;

    startTransition(async () => {
      const actionResult = await setUserStatusAction({
        p_user_id: req.userId,
        p_app_id: req.appId,
        p_status: "suspended",
      });

      if (actionResult.ok) {
        notifySuccess(actionResult.message);
        router.refresh();
      } else {
        notifyError("No se pudo suspender el acceso", {
          description: actionResult.error,
        });
      }

      setPendingSuspend(null);
    });
  }

  function confirmGlobalStatus() {
    if (!pendingGlobalAction) return;
    const req = pendingGlobalAction;

    startTransition(async () => {
      const actionResult = await setUserStatusAction({
        p_user_id: req.userId,
        p_app_id: null,
        p_status: req.targetStatus,
      });

      if (actionResult.ok) {
        notifySuccess(actionResult.message);
        router.refresh();
      } else {
        notifyError("No se pudo actualizar el estado global", {
          description: actionResult.error,
        });
      }

      setPendingGlobalAction(null);
    });
  }

  const getUnassignedApps = React.useCallback(
    (user: CoreUserListItem) => {
      const assignedIds = new Set(user.memberships.map((m) => m.app_id));
      return availableApps.filter((app) => !assignedIds.has(app.id));
    },
    [availableApps]
  );

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        // Columna 1: Usuario
        columnHelper.accessor(
          (row) => row.full_name?.trim() || row.email?.trim() || "",
          {
            id: "user",
            header: "Usuario",
            cell: ({ row }) => {
              const user = row.original;
              const initials = getUserInitials(
                user.full_name,
                user.email,
                user.phone
              );

              return (
                <div className="flex min-w-60 items-center gap-3">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold",
                      user.global_status === "banned"
                        ? "bg-[color-mix(in_srgb,var(--aurora-error)_16%,transparent)] text-[#B83248] dark:text-[#FF8A9B]"
                        : "bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary"
                    )}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <InlineNameEditor
                        userId={user.id}
                        initialName={user.full_name}
                        isEditing={editingUserId === user.id}
                        onEditingChange={(open) =>
                          setEditingUserId(open ? user.id : null)
                        }
                        onSuccess={handleDataMutated}
                      />
                      {user.is_superadmin ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-[color-mix(in_srgb,var(--aurora-primary)_12%,transparent)] px-2 py-0.5 text-[10px] font-semibold text-primary">
                          <AppIcon name="shieldCheck" size="xs" />
                          <span>Superadmin</span>
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="truncate">
                        {user.email?.trim() || "Sin correo"}
                      </span>
                      {user.phone?.trim() ? (
                        <>
                          <span aria-hidden="true" className="text-border">
                            ·
                          </span>
                          <span className="font-mono text-[11px] tabular-nums">
                            {user.phone.trim()}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            },
          }
        ),

        // Columna 2: Membresías
        columnHelper.display({
          id: "memberships",
          header: "Membresías",
          enableSorting: false,
          cell: ({ row }) => {
            const user = row.original;
            const userName = getUserDisplayLabel(user);
            const isOwnAccount = user.id === currentAdminUserId;
            const unassignedApps = getUnassignedApps(user);

            return (
              <div className="flex min-w-52 flex-wrap items-center gap-1.5">
                {user.memberships.map((membership) => (
                  <MembershipQuickPopover
                    key={membership.id || membership.app_id}
                    userId={user.id}
                    userName={userName}
                    membership={membership}
                    isOwnAccount={isOwnAccount}
                    onRequestSuspend={setPendingSuspend}
                    onMutated={handleDataMutated}
                  />
                ))}
                {user.memberships.length === 0 ? (
                  <span className="text-xs text-muted-foreground">
                    Sin membresías
                  </span>
                ) : null}
                {unassignedApps.length > 0 ? (
                  <IconButton
                    icon="plus"
                    size="sm"
                    variant="secondary"
                    label={`Agregar membresía a ${userName}`}
                    tooltip="Agregar membresía"
                    className="size-7 rounded-full"
                    onClick={() =>
                      setAssignTarget({
                        userId: user.id,
                        userName,
                        unassignedApps,
                        isOwnAccount,
                      })
                    }
                  />
                ) : null}
              </div>
            );
          },
        }),

        // Columna 3: Localidad y actividad
        columnHelper.accessor((row) => row.latest_last_seen_at ?? "", {
          id: "context",
          header: "Localidad y actividad",
          cell: ({ row }) => {
            const user = row.original;
            return (
              <div className="min-w-40 space-y-1 text-xs">
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                  <AppIcon
                    name="mapPin"
                    size="xs"
                    className="text-muted-foreground"
                  />
                  <span className="truncate">
                    {user.default_locality_name || "Sin localidad"}
                  </span>
                </p>
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {formatCompactDateTimeAR(user.latest_last_seen_at)}
                </p>
              </div>
            );
          },
        }),

        // Columna 4: Estado
        columnHelper.accessor(
          (row) => resolveUserDisplayStatus(row, referenceNowMs).kind,
          {
            id: "status",
            header: "Estado",
            cell: ({ row }) => {
              const displayStatus = resolveUserDisplayStatus(
                row.original,
                referenceNowMs
              );
              const badge = (
                <StatusBadge
                  tone={displayStatus.tone}
                  label={displayStatus.label}
                />
              );

              if (!displayStatus.tooltip) {
                return badge;
              }

              return (
                <AuroraTooltip content={displayStatus.tooltip} side="top">
                  <span tabIndex={0} className="inline-flex outline-none">
                    {badge}
                  </span>
                </AuroraTooltip>
              );
            },
          }
        ),

        // Columna 5: Acciones
        columnHelper.display({
          id: "actions",
          header: () => <span className="block text-right">Acciones</span>,
          enableSorting: false,
          cell: ({ row }) => {
            const user = row.original;
            const userName = getUserDisplayLabel(user);
            const isOwnAccount = user.id === currentAdminUserId;
            const unassignedApps = getUnassignedApps(user);
            const detailHref = buildDetailHref(user.id);

            return (
              <div className="flex items-center justify-end gap-1">
                <Link
                  href={detailHref}
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-[color-mix(in_srgb,var(--aurora-primary)_10%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Ver ficha</span>
                </Link>

                <IconButton
                  icon="edit"
                  size="sm"
                  variant="ghost"
                  label={`Editar nombre de ${userName}`}
                  tooltip="Editar nombre"
                  onClick={() => setEditingUserId(user.id)}
                />

                <AuroraDropdownMenu>
                  <AuroraDropdownTrigger
                    render={
                      <IconButton
                        icon="moreVertical"
                        size="sm"
                        variant="ghost"
                        label={`Más acciones para ${userName}`}
                        tooltip="Más acciones"
                      />
                    }
                  />
                  <AuroraDropdownContent align="end">
                    <AuroraDropdownItem
                      icon="externalLink"
                      onClick={() => router.push(detailHref)}
                    >
                      Ver ficha completa
                    </AuroraDropdownItem>

                    {unassignedApps.length > 0 ? (
                      <AuroraDropdownItem
                        icon="plus"
                        onClick={() =>
                          setAssignTarget({
                            userId: user.id,
                            userName,
                            unassignedApps,
                            isOwnAccount,
                          })
                        }
                      >
                        Agregar membresía
                      </AuroraDropdownItem>
                    ) : null}

                    <AuroraDropdownSeparator />

                    {user.global_status === "active" ? (
                      <AuroraDropdownItem
                        icon="ban"
                        variant="danger"
                        disabled={isOwnAccount}
                        onClick={() => {
                          if (isOwnAccount) return;
                          setPendingGlobalAction({
                            userId: user.id,
                            userName,
                            targetStatus: "banned",
                          });
                        }}
                      >
                        Banear cuenta
                      </AuroraDropdownItem>
                    ) : (
                      <AuroraDropdownItem
                        icon="checkCircle"
                        onClick={() =>
                          setPendingGlobalAction({
                            userId: user.id,
                            userName,
                            targetStatus: "active",
                          })
                        }
                      >
                        Reactivar cuenta
                      </AuroraDropdownItem>
                    )}
                  </AuroraDropdownContent>
                </AuroraDropdownMenu>
              </div>
            );
          },
        }),
      ]),
    [
      buildDetailHref,
      currentAdminUserId,
      editingUserId,
      getUnassignedApps,
      handleDataMutated,
      referenceNowMs,
      router,
    ]
  );

  const emptyTitle = hasActiveFilters
    ? "No se encontraron usuarios con los filtros activos"
    : activeAppId
      ? "No hay usuarios con membresía en esta aplicación"
      : "Todavía no hay usuarios registrados";

  const emptyDescription = hasActiveFilters
    ? "Probá cambiar la búsqueda o quitar los filtros de estado, plan o multi-aplicación."
    : activeAppId
      ? "Cambiá el selector superior a Todas las aplicaciones para ver el listado completo."
      : "Cuando se creen cuentas en las aplicaciones aparecerán en esta tabla.";

  return (
    <div className="space-y-4">
      <DataTable
        data={result.items}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Listado de usuarios de core.profiles"
        emptyIcon="users"
        emptyTitle={emptyTitle}
        emptyDescription={emptyDescription}
        emptyAction={
          hasActiveFilters ? (
            <AuroraButton
              variant="secondary"
              size="sm"
              leftIcon="close"
              onClick={onClearAllFilters}
            >
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(user) => {
          const userName = getUserDisplayLabel(user);
          const isOwnAccount = user.id === currentAdminUserId;
          const unassignedApps = getUnassignedApps(user);
          const displayStatus = resolveUserDisplayStatus(user, referenceNowMs);
          const initials = getUserInitials(
            user.full_name,
            user.email,
            user.phone
          );
          const detailHref = buildDetailHref(user.id);

          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold",
                      user.global_status === "banned"
                        ? "bg-[color-mix(in_srgb,var(--aurora-error)_16%,transparent)] text-[#B83248] dark:text-[#FF8A9B]"
                        : "bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary"
                    )}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <InlineNameEditor
                      userId={user.id}
                      initialName={user.full_name}
                      isEditing={editingUserId === user.id}
                      onEditingChange={(open) =>
                        setEditingUserId(open ? user.id : null)
                      }
                      onSuccess={handleDataMutated}
                    />
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email?.trim() || "Sin correo"}
                    </p>
                    {user.phone?.trim() ? (
                      <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {user.phone.trim()}
                      </p>
                    ) : null}
                  </div>
                </div>

                <StatusBadge
                  tone={displayStatus.tone}
                  label={displayStatus.label}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {user.memberships.map((membership) => (
                  <MembershipQuickPopover
                    key={membership.id || membership.app_id}
                    userId={user.id}
                    userName={userName}
                    membership={membership}
                    isOwnAccount={isOwnAccount}
                    onRequestSuspend={setPendingSuspend}
                    onMutated={handleDataMutated}
                  />
                ))}
                {user.memberships.length === 0 ? (
                  <span className="text-xs text-muted-foreground">
                    Sin membresías
                  </span>
                ) : null}
                {unassignedApps.length > 0 ? (
                  <IconButton
                    icon="plus"
                    size="sm"
                    variant="secondary"
                    label={`Agregar membresía a ${userName}`}
                    tooltip="Agregar membresía"
                    className="size-7 rounded-full"
                    onClick={() =>
                      setAssignTarget({
                        userId: user.id,
                        userName,
                        unassignedApps,
                        isOwnAccount,
                      })
                    }
                  />
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2.5 text-xs">
                <div className="space-y-0.5 text-muted-foreground">
                  <p className="font-medium text-foreground">
                    {user.default_locality_name || "Sin localidad"}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums">
                    {formatCompactDateTimeAR(user.latest_last_seen_at)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Link
                    href={detailHref}
                    className="inline-flex h-8 items-center rounded-lg border border-border bg-secondary px-3 text-xs font-semibold text-foreground"
                  >
                    Ver ficha
                  </Link>
                  {user.global_status === "active" ? (
                    <IconButton
                      icon="ban"
                      size="sm"
                      variant="danger"
                      disabled={isOwnAccount}
                      label={`Banear cuenta de ${userName}`}
                      onClick={() => {
                        if (isOwnAccount) return;
                        setPendingGlobalAction({
                          userId: user.id,
                          userName,
                          targetStatus: "banned",
                        });
                      }}
                    />
                  ) : (
                    <IconButton
                      icon="checkCircle"
                      size="sm"
                      variant="secondary"
                      label={`Reactivar cuenta de ${userName}`}
                      onClick={() =>
                        setPendingGlobalAction({
                          userId: user.id,
                          userName,
                          targetStatus: "active",
                        })
                      }
                    />
                  )}
                </div>
              </div>
            </div>
          );
        }}
      />

      {result.totalCount > 0 ? (
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          totalItems={result.totalCount}
          itemLabel={result.totalCount === 1 ? "perfil" : "perfiles"}
          onPageChange={onPageChange}
        />
      ) : null}

      {/* Modal para agregar membresía en otra app */}
      <AssignMembershipModal
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
        userId={assignTarget?.userId ?? ""}
        userName={assignTarget?.userName ?? ""}
        unassignedApps={assignTarget?.unassignedApps ?? []}
        isOwnAccount={assignTarget?.isOwnAccount ?? false}
        onRequestSuspend={setPendingSuspend}
        onMutated={handleDataMutated}
      />

      {/* Confirmación destructiva para suspensión de membresía */}
      <ConfirmationDialog
        open={Boolean(pendingSuspend)}
        onOpenChange={(open) => {
          if (!open && !isMutating) {
            setPendingSuspend(null);
          }
        }}
        title={`¿Suspender el acceso de "${pendingSuspend?.userName ?? ""}" en ${pendingSuspend?.appName ?? ""}?`}
        description={
          pendingSuspend?.appId && isTaxiyaApp(pendingSuspend.appId)
            ? `El usuario quedará suspendido en ${pendingSuspend.appName} hasta que reactives su membresía. En versiones anteriores de TaxiYa la suspensión también desactiva taxiya.profiles.`
            : `El usuario quedará suspendido en ${pendingSuspend?.appName ?? ""} hasta que reactives su membresía.`
        }
        confirmLabel="Suspender acceso"
        cancelLabel="Cancelar"
        variant="danger"
        icon="ban"
        loading={isMutating}
        onConfirm={confirmSuspend}
      />

      {/* Confirmación para baneo o reactivación global */}
      <ConfirmationDialog
        open={Boolean(pendingGlobalAction)}
        onOpenChange={(open) => {
          if (!open && !isMutating) {
            setPendingGlobalAction(null);
          }
        }}
        title={
          pendingGlobalAction?.targetStatus === "banned"
            ? `¿Banear globalmente a "${pendingGlobalAction.userName}"?`
            : `¿Reactivar la cuenta de "${pendingGlobalAction?.userName ?? ""}"?`
        }
        description={
          pendingGlobalAction?.targetStatus === "banned"
            ? "La cuenta quedará bloqueada en todas las aplicaciones conectadas hasta que la reactives desde este panel."
            : "La cuenta volverá a estado global activo y conservará el estado individual de cada membresía."
        }
        confirmLabel={
          pendingGlobalAction?.targetStatus === "banned"
            ? "Banear cuenta"
            : "Reactivar cuenta"
        }
        cancelLabel="Cancelar"
        variant={
          pendingGlobalAction?.targetStatus === "banned" ? "danger" : "primary"
        }
        icon={
          pendingGlobalAction?.targetStatus === "banned" ? "ban" : "checkCircle"
        }
        loading={isMutating}
        onConfirm={confirmGlobalStatus}
      />
    </div>
  );
}
