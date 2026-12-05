"use client";

import * as React from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { ApplicationBadge } from "@/components/aurora/application-badge";
import { AuroraButton } from "@/components/aurora/button";
import { ConfirmationDialog } from "@/components/aurora/confirmation-dialog";
import { EmptyState } from "@/components/aurora/empty-state";
import { PlanBadge } from "@/components/aurora/plan-badge";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { InlineNameEditor } from "@/components/users/inline-name-editor";
import {
  setUserStatusAction,
  setUserSubscriptionAction,
} from "@/modules/core/actions/users";
import {
  GLOBAL_USER_STATUS_LABELS,
  MEMBERSHIP_ROLE_LABELS,
  MEMBERSHIP_STATUS_LABELS,
  PLAN_TIER_SHORT_LABELS,
} from "@/modules/core/constants";
import {
  dateInputARToIso,
  formatDateAR,
  formatDateTimeAR,
  getUserInitials,
  toDateInputValueAR,
} from "@/modules/core/formatters";
import type {
  AppSelectorOption,
  CorePlanTier,
  CoreUserListItem,
  MembershipStatus,
  UserMembershipSummary,
} from "@/modules/core/types";
import {
  CORE_TO_KARRITO_PLAN_MAP,
  KARRITO_APP_ID,
} from "@/modules/karrito/constants";
import { TAXIYA_APP_IDS } from "@/modules/taxiya/constants";

function isTaxiyaApp(appId: string): boolean {
  return (TAXIYA_APP_IDS as readonly string[]).includes(appId);
}

interface PendingConfirmAction {
  kind: "ban_global" | "reactivate_global" | "suspend_app";
  appId: string | null;
  appName: string | null;
}

interface MembershipCardProps {
  membership: UserMembershipSummary;
  isOwnAccount: boolean;
  isMutating: boolean;
  onStatusSubmit: (
    appId: string,
    appName: string,
    nextStatus: MembershipStatus
  ) => void;
  onSubscriptionSubmit: (
    appId: string,
    tier: CorePlanTier,
    expiresDateInput: string
  ) => void;
}

function MembershipCard({
  membership,
  isOwnAccount,
  isMutating,
  onStatusSubmit,
  onSubscriptionSubmit,
}: MembershipCardProps) {
  const [selectedStatus, setSelectedStatus] = React.useState<MembershipStatus>(
    membership.status
  );
  const [selectedTier, setSelectedTier] = React.useState<CorePlanTier>(
    membership.subscription_tier
  );
  const [expiresDate, setExpiresDate] = React.useState<string>(
    toDateInputValueAR(membership.subscription_expires_at)
  );

  const isKarrito = membership.app_id === KARRITO_APP_ID;
  const roleLabel = membership.role
    ? (MEMBERSHIP_ROLE_LABELS[membership.role] ?? membership.role)
    : "Sin rol";

  const statusChanged = selectedStatus !== membership.status;
  const statusBlockedOnSelf = isOwnAccount && selectedStatus !== "active";

  const initialDateValue = toDateInputValueAR(
    membership.subscription_expires_at
  );
  const effectiveDate = selectedTier === "free" ? "" : expiresDate;
  const planChanged =
    selectedTier !== membership.subscription_tier ||
    effectiveDate !==
      (membership.subscription_tier === "free" ? "" : initialDateValue);

  const membershipTone =
    membership.status === "suspended"
      ? "error"
      : membership.status === "pending_verification"
        ? "warning"
        : "success";

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]">
      {/* Encabezado de la membresía */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ApplicationBadge
              appId={membership.app_id}
              name={membership.app_name}
            />
            <PlanBadge
              tier={membership.subscription_tier}
              subtitle={
                isKarrito
                  ? CORE_TO_KARRITO_PLAN_MAP[membership.subscription_tier]
                  : undefined
              }
            />
            <StatusBadge
              tone={membershipTone}
              label={MEMBERSHIP_STATUS_LABELS[membership.status]}
            />
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <code className="font-mono">{membership.app_id}</code>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span>Rol: {roleLabel}</span>
          </p>
        </div>

        <dl className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          <div>
            <dt className="text-muted-foreground">Versión</dt>
            <dd className="font-mono font-semibold text-foreground tabular-nums">
              {membership.last_app_version
                ? membership.last_app_version
                : "Sin versión"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Última actividad</dt>
            <dd className="font-mono font-semibold text-foreground tabular-nums">
              {membership.last_seen_at
                ? formatDateTimeAR(membership.last_seen_at)
                : "Sin actividad"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Vencimiento del plan</dt>
            <dd className="font-mono font-semibold text-foreground tabular-nums">
              {membership.subscription_expires_at
                ? formatDateTimeAR(membership.subscription_expires_at)
                : "Sin vencimiento"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Controles de estado y suscripción */}
      <div className="grid divide-y divide-border/80 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Estado de acceso */}
        <div className="space-y-3 p-5">
          <p className="flex items-center gap-2 font-display text-sm font-bold text-foreground">
            <AppIcon name="shield" size="sm" className="text-primary" />
            <span>Estado en {membership.app_name}</span>
          </p>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="min-w-44 flex-1 space-y-1.5">
              <Label
                htmlFor={`status-${membership.app_id}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Estado de membresía
              </Label>
              <Select
                value={selectedStatus}
                onValueChange={(value) => {
                  if (
                    value === "active" ||
                    value === "suspended" ||
                    value === "pending_verification"
                  ) {
                    setSelectedStatus(value);
                  }
                }}
                disabled={isMutating}
              >
                <SelectTrigger
                  id={`status-${membership.app_id}`}
                  className="h-9 w-full rounded-[10px] bg-background"
                >
                  <SelectValue>
                    {MEMBERSHIP_STATUS_LABELS[selectedStatus]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="active">Activa</SelectItem>
                  <SelectItem value="suspended" disabled={isOwnAccount}>
                    Suspendida
                  </SelectItem>
                  <SelectItem
                    value="pending_verification"
                    disabled={isOwnAccount}
                  >
                    Pendiente
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <AuroraButton
              type="button"
              size="md"
              variant={selectedStatus === "suspended" ? "danger" : "secondary"}
              loading={isMutating}
              disabled={!statusChanged || statusBlockedOnSelf}
              onClick={() =>
                onStatusSubmit(
                  membership.app_id,
                  membership.app_name,
                  selectedStatus
                )
              }
            >
              {selectedStatus === "suspended"
                ? "Suspender acceso"
                : "Guardar estado"}
            </AuroraButton>
          </div>

          {isOwnAccount ? (
            <p className="text-xs text-muted-foreground">
              No podés suspender tu propia cuenta de superadministrador.
            </p>
          ) : null}
        </div>

        {/* Plan y suscripción */}
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-display text-sm font-bold text-foreground">
              <AppIcon
                name="crown"
                size="sm"
                className="text-[var(--aurora-amber)]"
              />
              <span>Plan y vencimiento</span>
            </p>
            {isKarrito ? (
              <code className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                karrito: {CORE_TO_KARRITO_PLAN_MAP[selectedTier]}
              </code>
            ) : null}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor={`tier-${membership.app_id}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Plan
              </Label>
              <Select
                value={selectedTier}
                onValueChange={(value) => {
                  if (
                    value === "free" ||
                    value === "no_ads" ||
                    value === "premium"
                  ) {
                    setSelectedTier(value);
                    if (value === "free") {
                      setExpiresDate("");
                    }
                  }
                }}
                disabled={isMutating}
              >
                <SelectTrigger
                  id={`tier-${membership.app_id}`}
                  className="h-9 w-full rounded-[10px] bg-background"
                >
                  <SelectValue>
                    {PLAN_TIER_SHORT_LABELS[selectedTier]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="free">Gratuito (free)</SelectItem>
                  <SelectItem value="no_ads">
                    {isKarrito
                      ? "Sin anuncios (basic_2usd)"
                      : "Sin anuncios (no_ads)"}
                  </SelectItem>
                  <SelectItem value="premium">
                    {isKarrito ? "Premium (pro_3usd)" : "Premium (premium)"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor={`expires-${membership.app_id}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Vencimiento (opcional)
              </Label>
              <Input
                id={`expires-${membership.app_id}`}
                type="date"
                value={selectedTier === "free" ? "" : expiresDate}
                onChange={(event) => setExpiresDate(event.target.value)}
                disabled={isMutating || selectedTier === "free"}
                className="h-9 rounded-[10px] bg-background font-mono text-xs"
              />
            </div>
          </div>

          {isKarrito ? (
            <p className="text-xs text-muted-foreground">
              Equivalencia en Karrito:{" "}
              <code className="font-mono">no_ads</code> aplica{" "}
              <code className="font-mono">basic_2usd</code> y{" "}
              <code className="font-mono">premium</code> aplica{" "}
              <code className="font-mono">pro_3usd</code>.
            </p>
          ) : null}

          <div className="flex justify-end">
            <AuroraButton
              type="button"
              variant="primary"
              size="md"
              loading={isMutating}
              disabled={!planChanged}
              onClick={() =>
                onSubscriptionSubmit(
                  membership.app_id,
                  selectedTier,
                  selectedTier === "free" ? "" : expiresDate
                )
              }
            >
              Guardar plan
            </AuroraButton>
          </div>
        </div>
      </div>
    </article>
  );
}

interface UserDetailManagerProps {
  profile: CoreUserListItem;
  availableApps: AppSelectorOption[];
  currentAdminUserId: string;
}

export function UserDetailManager({
  profile,
  availableApps,
  currentAdminUserId,
}: UserDetailManagerProps) {
  const isOwnAccount = profile.id === currentAdminUserId;
  const displayName =
    profile.full_name?.trim() ||
    profile.email?.trim() ||
    profile.phone?.trim() ||
    profile.id;
  const initials = getUserInitials(
    profile.full_name,
    profile.email,
    profile.phone
  );

  const existingAppIds = React.useMemo(
    () => new Set(profile.memberships.map((m) => m.app_id)),
    [profile.memberships]
  );
  const unassignedApps = React.useMemo(
    () => availableApps.filter((app) => !existingAppIds.has(app.id)),
    [availableApps, existingAppIds]
  );

  const [isEditingName, setIsEditingName] = React.useState(false);
  const [newAppId, setNewAppId] = React.useState<string>(
    unassignedApps[0]?.id ?? ""
  );
  const [newAppTier, setNewAppTier] = React.useState<CorePlanTier>("free");
  const [newAppExpires, setNewAppExpires] = React.useState<string>("");
  const [newAppStatus, setNewAppStatus] =
    React.useState<MembershipStatus>("active");

  const [pendingConfirm, setPendingConfirm] =
    React.useState<PendingConfirmAction | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const effectiveNewAppId = unassignedApps.some((a) => a.id === newAppId)
    ? newAppId
    : (unassignedApps[0]?.id ?? "");
  const effectiveNewApp = unassignedApps.find(
    (a) => a.id === effectiveNewAppId
  );
  const isNewAppKarrito = effectiveNewAppId === KARRITO_APP_ID;

  function executeStatusChange(
    appId: string | null,
    nextStatus: "active" | "banned" | "suspended" | "pending_verification"
  ) {
    startTransition(async () => {
      const result = await setUserStatusAction({
        p_user_id: profile.id,
        p_app_id: appId,
        p_status: nextStatus,
      });

      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo actualizar el estado", {
          description: result.error,
        });
      }

      setPendingConfirm(null);
    });
  }

  function handleGlobalStatusClick() {
    if (profile.global_status === "active") {
      if (isOwnAccount) {
        return;
      }
      setPendingConfirm({
        kind: "ban_global",
        appId: null,
        appName: null,
      });
      return;
    }

    setPendingConfirm({
      kind: "reactivate_global",
      appId: null,
      appName: null,
    });
  }

  function handleAppStatusSubmit(
    appId: string,
    appName: string,
    nextStatus: MembershipStatus
  ) {
    if (nextStatus === "suspended") {
      if (isOwnAccount) {
        return;
      }
      setPendingConfirm({
        kind: "suspend_app",
        appId,
        appName,
      });
      return;
    }

    executeStatusChange(appId, nextStatus);
  }

  function handleSubscriptionSubmit(
    appId: string,
    tier: CorePlanTier,
    expiresDateInput: string
  ) {
    const expiresIso =
      tier === "free" ? null : dateInputARToIso(expiresDateInput);

    startTransition(async () => {
      const result = await setUserSubscriptionAction({
        p_user_id: profile.id,
        p_app_id: appId,
        p_tier: tier,
        p_expires_at: expiresIso,
      });

      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo actualizar el plan", {
          description: result.error,
        });
      }
    });
  }

  function handleConfirmPending() {
    if (!pendingConfirm) {
      return;
    }
    if (pendingConfirm.kind === "ban_global") {
      executeStatusChange(null, "banned");
      return;
    }
    if (pendingConfirm.kind === "reactivate_global") {
      executeStatusChange(null, "active");
      return;
    }
    if (pendingConfirm.appId) {
      executeStatusChange(pendingConfirm.appId, "suspended");
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado del perfil */}
      <section
        aria-label="Resumen del perfil"
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-sm)]"
      >
        <div
          className="flex flex-col gap-4 border-b border-border/80 px-6 py-5 sm:flex-row sm:items-start sm:justify-between"
          style={{
            backgroundImage:
              "linear-gradient(90deg, color-mix(in srgb, var(--aurora-primary) 7%, var(--card)), var(--card))",
          }}
        >
          <div className="flex min-w-0 items-start gap-4">
            <div
              aria-hidden="true"
              className={cn(
                "flex size-13 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-extrabold",
                profile.global_status === "banned"
                  ? "bg-[color-mix(in_srgb,var(--aurora-error)_16%,transparent)] text-[#B83248] dark:text-[#FF8A9B]"
                  : "bg-[color-mix(in_srgb,var(--aurora-primary)_16%,transparent)] text-primary"
              )}
            >
              {initials}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <InlineNameEditor
                  userId={profile.id}
                  initialName={profile.full_name}
                  isEditing={isEditingName}
                  onEditingChange={setIsEditingName}
                  showTriggerButton={false}
                  nameClassName="font-display text-xl font-extrabold tracking-tight"
                  inputClassName="h-9 w-56 text-sm sm:w-72"
                />

                <StatusBadge
                  tone={profile.global_status === "banned" ? "error" : "success"}
                  label={GLOBAL_USER_STATUS_LABELS[profile.global_status]}
                />

                {profile.is_superadmin ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-primary">
                    <AppIcon name="shieldCheck" size="xs" />
                    <span>Superadmin</span>
                  </span>
                ) : null}
              </div>

              <p className="font-mono text-xs text-muted-foreground">
                {profile.id}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              {!isEditingName ? (
                <AuroraButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon="edit"
                  onClick={() => setIsEditingName(true)}
                >
                  Editar nombre
                </AuroraButton>
              ) : null}

              {profile.global_status === "active" ? (
                <AuroraButton
                  type="button"
                  variant="danger"
                  size="sm"
                  leftIcon="ban"
                  disabled={isMutating || isOwnAccount}
                  onClick={handleGlobalStatusClick}
                >
                  Banear cuenta
                </AuroraButton>
              ) : (
                <AuroraButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon="checkCircle"
                  disabled={isMutating}
                  onClick={handleGlobalStatusClick}
                >
                  Reactivar cuenta
                </AuroraButton>
              )}
            </div>

            {isOwnAccount ? (
              <p className="text-xs text-muted-foreground">
                Cuenta propia en sesión; baneo deshabilitado.
              </p>
            ) : null}
          </div>
        </div>

        {/* Metadatos del perfil */}
        <dl className="grid grid-cols-1 divide-y divide-border/80 text-sm sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="px-6 py-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <AppIcon name="mail" size="xs" />
              <span>Correo</span>
            </dt>
            <dd className="mt-1 truncate font-medium text-foreground">
              {profile.email || "Sin correo"}
            </dd>
          </div>
          <div className="px-6 py-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <AppIcon name="app" size="xs" />
              <span>Teléfono</span>
            </dt>
            <dd className="mt-1 font-mono text-xs font-semibold text-foreground tabular-nums">
              {profile.phone || "Sin teléfono"}
            </dd>
          </div>
          <div className="px-6 py-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <AppIcon name="mapPin" size="xs" />
              <span>Localidad</span>
            </dt>
            <dd className="mt-1 font-medium text-foreground">
              {profile.default_locality_name || "Sin localidad"}
            </dd>
          </div>
          <div className="px-6 py-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <AppIcon name="calendar" size="xs" />
              <span>Fecha de alta</span>
            </dt>
            <dd className="mt-1 font-mono text-xs font-semibold text-foreground tabular-nums">
              {formatDateAR(profile.created_at)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Membresías por aplicación */}
      <section aria-label="Membresías por aplicación" className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
            Membresías por aplicación
          </h2>
          <p className="text-xs text-muted-foreground">
            Estado de acceso y suscripción sincronizados mediante los RPC del
            esquema <code className="font-mono">core</code>.
          </p>
        </div>

        {profile.memberships.length === 0 ? (
          <EmptyState
            compact
            icon="apps"
            title="Sin membresías registradas"
            description="Este usuario todavía no figura en core.app_memberships. Asignale una aplicación desde el bloque inferior."
          />
        ) : (
          <div className="space-y-4">
            {profile.memberships.map((membership) => (
              <MembershipCard
                key={`${membership.id || membership.app_id}-${membership.updated_at}`}
                membership={membership}
                isOwnAccount={isOwnAccount}
                isMutating={isMutating}
                onStatusSubmit={handleAppStatusSubmit}
                onSubscriptionSubmit={handleSubscriptionSubmit}
              />
            ))}
          </div>
        )}

        {/* Asignar en otra aplicación */}
        {unassignedApps.length > 0 ? (
          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]">
            <div className="border-b border-border/80 px-5 py-4">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <AppIcon name="plus" size="sm" className="text-primary" />
                <span>Asignar en otra aplicación</span>
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Definí plan o estado en una aplicación de{" "}
                <code className="font-mono">core.apps</code> donde el usuario
                todavía no tiene membresía.
              </p>
            </div>

            <div className="space-y-5 p-5">
              <div className="max-w-xs space-y-1.5">
                <Label
                  htmlFor="assign-app-select"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Aplicación
                </Label>
                <Select
                  value={effectiveNewAppId}
                  onValueChange={(value) => {
                    if (value) {
                      setNewAppId(value);
                    }
                  }}
                  disabled={isMutating}
                >
                  <SelectTrigger
                    id="assign-app-select"
                    className="h-9 w-full rounded-[10px] bg-background"
                  >
                    <SelectValue>
                      {effectiveNewApp?.name ?? "Elegir aplicación"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {unassignedApps.map((app) => (
                      <SelectItem key={app.id} value={app.id}>
                        {app.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Asignar por estado */}
                <div className="space-y-3">
                  <p className="font-display text-sm font-bold text-foreground">
                    Definir estado de membresía
                  </p>
                  <div className="flex flex-wrap items-end gap-2.5">
                    <div className="min-w-44 flex-1 space-y-1.5">
                      <Label
                        htmlFor="assign-app-status"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Estado
                      </Label>
                      <Select
                        value={newAppStatus}
                        onValueChange={(value) => {
                          if (
                            value === "active" ||
                            value === "suspended" ||
                            value === "pending_verification"
                          ) {
                            setNewAppStatus(value);
                          }
                        }}
                        disabled={isMutating}
                      >
                        <SelectTrigger
                          id="assign-app-status"
                          className="h-9 w-full rounded-[10px] bg-background"
                        >
                          <SelectValue>
                            {MEMBERSHIP_STATUS_LABELS[newAppStatus]}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="active">Activa</SelectItem>
                          <SelectItem value="suspended" disabled={isOwnAccount}>
                            Suspendida
                          </SelectItem>
                          <SelectItem
                            value="pending_verification"
                            disabled={isOwnAccount}
                          >
                            Pendiente
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <AuroraButton
                      type="button"
                      size="md"
                      variant={
                        newAppStatus === "suspended" ? "danger" : "secondary"
                      }
                      loading={isMutating}
                      disabled={
                        !effectiveNewAppId ||
                        (isOwnAccount && newAppStatus !== "active")
                      }
                      onClick={() => {
                        if (!effectiveNewApp) return;
                        handleAppStatusSubmit(
                          effectiveNewApp.id,
                          effectiveNewApp.name,
                          newAppStatus
                        );
                      }}
                    >
                      {newAppStatus === "suspended"
                        ? "Suspender acceso"
                        : "Aplicar estado"}
                    </AuroraButton>
                  </div>
                </div>

                {/* Asignar por plan */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-foreground">
                      Asignar plan inicial
                    </p>
                    {isNewAppKarrito ? (
                      <code className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                        karrito: {CORE_TO_KARRITO_PLAN_MAP[newAppTier]}
                      </code>
                    ) : null}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="assign-app-tier"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Plan
                      </Label>
                      <Select
                        value={newAppTier}
                        onValueChange={(value) => {
                          if (
                            value === "free" ||
                            value === "no_ads" ||
                            value === "premium"
                          ) {
                            setNewAppTier(value);
                            if (value === "free") {
                              setNewAppExpires("");
                            }
                          }
                        }}
                        disabled={isMutating}
                      >
                        <SelectTrigger
                          id="assign-app-tier"
                          className="h-9 w-full rounded-[10px] bg-background"
                        >
                          <SelectValue>
                            {PLAN_TIER_SHORT_LABELS[newAppTier]}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          <SelectItem value="free">Gratuito (free)</SelectItem>
                          <SelectItem value="no_ads">
                            {isNewAppKarrito
                              ? "Sin anuncios (basic_2usd)"
                              : "Sin anuncios (no_ads)"}
                          </SelectItem>
                          <SelectItem value="premium">
                            {isNewAppKarrito
                              ? "Premium (pro_3usd)"
                              : "Premium (premium)"}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="assign-app-expires"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        Vencimiento (opcional)
                      </Label>
                      <Input
                        id="assign-app-expires"
                        type="date"
                        value={newAppTier === "free" ? "" : newAppExpires}
                        onChange={(event) =>
                          setNewAppExpires(event.target.value)
                        }
                        disabled={isMutating || newAppTier === "free"}
                        className="h-9 rounded-[10px] bg-background font-mono text-xs"
                      />
                    </div>
                  </div>

                  {isNewAppKarrito ? (
                    <p className="text-xs text-muted-foreground">
                      Equivalencia en Karrito:{" "}
                      <code className="font-mono">no_ads</code> aplica{" "}
                      <code className="font-mono">basic_2usd</code> y{" "}
                      <code className="font-mono">premium</code> aplica{" "}
                      <code className="font-mono">pro_3usd</code>.
                    </p>
                  ) : null}

                  <div className="flex justify-end">
                    <AuroraButton
                      type="button"
                      variant="primary"
                      size="md"
                      loading={isMutating}
                      disabled={!effectiveNewAppId}
                      onClick={() => {
                        if (!effectiveNewAppId) return;
                        handleSubscriptionSubmit(
                          effectiveNewAppId,
                          newAppTier,
                          newAppTier === "free" ? "" : newAppExpires
                        );
                      }}
                    >
                      Asignar plan
                    </AuroraButton>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </section>

      {/* Confirmación destructiva / global */}
      <ConfirmationDialog
        open={Boolean(pendingConfirm)}
        onOpenChange={(open) => {
          if (!open && !isMutating) {
            setPendingConfirm(null);
          }
        }}
        title={
          pendingConfirm?.kind === "ban_global"
            ? `¿Banear globalmente a "${displayName}"?`
            : pendingConfirm?.kind === "reactivate_global"
              ? `¿Reactivar la cuenta de "${displayName}"?`
              : `¿Suspender el acceso de "${displayName}" en ${pendingConfirm?.appName ?? ""}?`
        }
        description={
          pendingConfirm?.kind === "ban_global"
            ? "La cuenta quedará bloqueada en todas las aplicaciones del estudio hasta que vuelvas a reactivarla."
            : pendingConfirm?.kind === "reactivate_global"
              ? "La cuenta volverá a estado global activo y mantendrá el estado actual de cada aplicación."
              : pendingConfirm?.appId && isTaxiyaApp(pendingConfirm.appId)
                ? `El usuario quedará suspendido en ${pendingConfirm.appName} hasta que reactives su membresía. En versiones anteriores de TaxiYa la suspensión también desactiva taxiya.profiles.`
                : `El usuario quedará suspendido en ${pendingConfirm?.appName ?? ""} hasta que reactives su membresía.`
        }
        confirmLabel={
          pendingConfirm?.kind === "ban_global"
            ? "Banear cuenta"
            : pendingConfirm?.kind === "reactivate_global"
              ? "Reactivar cuenta"
              : "Suspender acceso"
        }
        cancelLabel="Cancelar"
        variant={
          pendingConfirm?.kind === "reactivate_global" ? "primary" : "danger"
        }
        icon={
          pendingConfirm?.kind === "reactivate_global" ? "checkCircle" : "ban"
        }
        loading={isMutating}
        onConfirm={handleConfirmPending}
      />
    </div>
  );
}
