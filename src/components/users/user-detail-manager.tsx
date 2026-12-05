"use client";

import * as React from "react";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  CreditCard,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  GlobalStatusBadge,
  MembershipStatusBadge,
  PlanTierBadge,
} from "@/components/users/user-status-badges";
import {
  setUserStatusAction,
  setUserSubscriptionAction,
} from "@/modules/core/actions/users";
import {
  MEMBERSHIP_ROLE_LABELS,
  MEMBERSHIP_STATUS_LABELS,
  PLAN_TIER_SHORT_LABELS,
} from "@/modules/core/constants";
import {
  dateInputARToIso,
  formatDateAR,
  formatDateTimeAR,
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
  kind: "ban_global" | "suspend_app";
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

  const initialDateValue = toDateInputValueAR(membership.subscription_expires_at);
  const effectiveDate = selectedTier === "free" ? "" : expiresDate;
  const planChanged =
    selectedTier !== membership.subscription_tier ||
    effectiveDate !== (membership.subscription_tier === "free" ? "" : initialDateValue);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold">
              {membership.app_name}
            </CardTitle>
            <CardDescription className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <code className="font-mono">{membership.app_id}</code>
              <span>Rol: {roleLabel}</span>
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <MembershipStatusBadge status={membership.status} />
            <PlanTierBadge tier={membership.subscription_tier} />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <dl className="grid gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Vencimiento del plan</dt>
            <dd className="mt-0.5 font-medium tabular-nums">
              {membership.subscription_expires_at
                ? formatDateTimeAR(membership.subscription_expires_at)
                : "Sin vencimiento"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Última actividad</dt>
            <dd className="mt-0.5 font-medium tabular-nums">
              {membership.last_seen_at
                ? formatDateTimeAR(membership.last_seen_at)
                : "Sin actividad"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Versión instalada</dt>
            <dd className="mt-0.5 font-mono font-medium">
              {membership.last_app_version
                ? `v${membership.last_app_version}`
                : "Sin versión"}
            </dd>
          </div>
        </dl>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Control de estado por aplicación */}
          <div className="space-y-2.5 rounded-lg border border-border p-3">
            <p className="text-xs font-medium text-foreground">
              Estado en {membership.app_name}
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-40 flex-1 space-y-1">
                <Label
                  htmlFor={`status-${membership.app_id}`}
                  className="text-xs text-muted-foreground"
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
                    size="sm"
                    className="w-full bg-background"
                  >
                    <SelectValue>
                      {MEMBERSHIP_STATUS_LABELS[selectedStatus]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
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

              <Button
                type="button"
                size="sm"
                variant={
                  selectedStatus === "suspended" ? "destructive" : "outline"
                }
                disabled={isMutating || !statusChanged || statusBlockedOnSelf}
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
              </Button>
            </div>
            {isOwnAccount ? (
              <p className="text-xs text-muted-foreground">
                No podés suspender tu propia cuenta de superadministrador.
              </p>
            ) : null}
          </div>

          {/* Control de plan y vencimiento */}
          <div className="space-y-2.5 rounded-lg border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <CreditCard
                  className="size-3.5 text-primary"
                  aria-hidden="true"
                />
                <span>Plan y suscripción</span>
              </p>
              {isKarrito ? (
                <code className="font-mono text-[11px] text-muted-foreground">
                  karrito: {CORE_TO_KARRITO_PLAN_MAP[selectedTier]}
                </code>
              ) : null}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label
                  htmlFor={`tier-${membership.app_id}`}
                  className="text-xs text-muted-foreground"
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
                    size="sm"
                    className="w-full bg-background"
                  >
                    <SelectValue>
                      {PLAN_TIER_SHORT_LABELS[selectedTier]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Gratuito (free)</SelectItem>
                    <SelectItem value="no_ads">
                      {isKarrito
                        ? "Sin anuncios (basic_2usd)"
                        : "Sin anuncios (no_ads)"}
                    </SelectItem>
                    <SelectItem value="premium">
                      {isKarrito
                        ? "Premium (pro_3usd)"
                        : "Premium (premium)"}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor={`expires-${membership.app_id}`}
                  className="text-xs text-muted-foreground"
                >
                  Vencimiento (opcional)
                </Label>
                <Input
                  id={`expires-${membership.app_id}`}
                  type="date"
                  value={selectedTier === "free" ? "" : expiresDate}
                  onChange={(event) => setExpiresDate(event.target.value)}
                  disabled={isMutating || selectedTier === "free"}
                  className="h-7 bg-background text-xs"
                />
              </div>
            </div>

            {isKarrito ? (
              <p className="text-xs text-muted-foreground">
                Equivalencia en Karrito: <code className="font-mono">no_ads</code>{" "}
                aplica <code className="font-mono">basic_2usd</code> y{" "}
                <code className="font-mono">premium</code> aplica{" "}
                <code className="font-mono">pro_3usd</code>.
              </p>
            ) : null}

            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                disabled={isMutating || !planChanged}
                onClick={() =>
                  onSubscriptionSubmit(
                    membership.app_id,
                    selectedTier,
                    selectedTier === "free" ? "" : expiresDate
                  )
                }
              >
                Guardar plan
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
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

  const existingAppIds = React.useMemo(
    () => new Set(profile.memberships.map((m) => m.app_id)),
    [profile.memberships]
  );
  const unassignedApps = React.useMemo(
    () => availableApps.filter((app) => !existingAppIds.has(app.id)),
    [availableApps, existingAppIds]
  );

  const [newAppId, setNewAppId] = React.useState<string>(
    unassignedApps[0]?.id ?? ""
  );
  const [newAppTier, setNewAppTier] = React.useState<CorePlanTier>("free");
  const [newAppExpires, setNewAppExpires] = React.useState<string>("");
  const [newAppStatus, setNewAppStatus] =
    React.useState<MembershipStatus>("active");

  const [pendingConfirm, setPendingConfirm] =
    React.useState<PendingConfirmAction | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const effectiveNewAppId = unassignedApps.some((a) => a.id === newAppId)
    ? newAppId
    : (unassignedApps[0]?.id ?? "");
  const effectiveNewApp = unassignedApps.find(
    (a) => a.id === effectiveNewAppId
  );

  function executeStatusChange(
    appId: string | null,
    nextStatus: "active" | "banned" | "suspended" | "pending_verification"
  ) {
    setFeedback(null);
    startTransition(async () => {
      const result = await setUserStatusAction({
        p_user_id: profile.id,
        p_app_id: appId,
        p_status: nextStatus,
      });
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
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

    executeStatusChange(null, "active");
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
    setFeedback(null);
    const expiresIso =
      tier === "free" ? null : dateInputARToIso(expiresDateInput);

    startTransition(async () => {
      const result = await setUserSubscriptionAction({
        p_user_id: profile.id,
        p_app_id: appId,
        p_tier: tier,
        p_expires_at: expiresIso,
      });
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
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
    if (pendingConfirm.appId) {
      executeStatusChange(pendingConfirm.appId, "suspended");
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado del perfil */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl font-semibold tracking-tight">
                {displayName}
              </CardTitle>
              <GlobalStatusBadge status={profile.global_status} />
              {profile.is_superadmin ? (
                <Badge className="gap-1 bg-primary text-primary-foreground">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Superadministrador
                </Badge>
              ) : null}
            </div>
            <CardDescription className="font-mono text-xs">
              {profile.id}
            </CardDescription>
          </div>

          <div className="flex flex-col items-start gap-1 sm:items-end">
            {profile.global_status === "active" ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isMutating || isOwnAccount}
                onClick={handleGlobalStatusClick}
              >
                <Ban className="size-3.5" aria-hidden="true" />
                <span>Banear cuenta</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isMutating}
                onClick={handleGlobalStatusClick}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reactivar cuenta</span>
              </Button>
            )}
            {isOwnAccount ? (
              <p className="text-xs text-muted-foreground">
                Cuenta propia en sesión; baneo deshabilitado.
              </p>
            ) : null}
          </div>
        </CardHeader>

        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">Correo</dt>
              <dd className="mt-0.5 truncate font-medium">
                {profile.email || "Sin correo"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Teléfono</dt>
              <dd className="mt-0.5 font-mono text-xs font-medium">
                {profile.phone || "Sin teléfono"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                Localidad por defecto
              </dt>
              <dd className="mt-0.5 font-medium">
                {profile.default_locality_name || "Sin localidad"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Fecha de alta</dt>
              <dd className="mt-0.5 tabular-nums font-medium">
                {formatDateAR(profile.created_at)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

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

      {/* Bloque de membresías por aplicación */}
      <section aria-label="Membresías por aplicación" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Membresías por aplicación
          </h2>
          <p className="text-xs text-muted-foreground">
            Estado de acceso y plan sincronizados mediante los RPC de{" "}
            <code className="font-mono">core</code>.
          </p>
        </div>

        {profile.memberships.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-sm text-muted-foreground">
              Este usuario todavía no tiene membresías registradas en{" "}
              <code className="font-mono">core.app_memberships</code>. Podés
              asignarle un plan o estado en una aplicación desde el bloque
              inferior.
            </CardContent>
          </Card>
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

        {/* Asignar plan o estado en aplicación sin membresía previa */}
        {unassignedApps.length > 0 ? (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Plus className="size-4 text-primary" aria-hidden="true" />
                <span>Asignar en otra aplicación</span>
              </CardTitle>
              <CardDescription>
                Definí plan o estado para una aplicación de{" "}
                <code className="font-mono">core.apps</code> donde el usuario
                aún no registra membresía.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="max-w-xs space-y-1">
                <Label
                  htmlFor="assign-app-select"
                  className="text-xs text-muted-foreground"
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
                    size="sm"
                    className="w-full bg-background"
                  >
                    <SelectValue>
                      {effectiveNewApp?.name ?? "Elegir aplicación"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {unassignedApps.map((app) => (
                      <SelectItem key={app.id} value={app.id}>
                        {app.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Asignar por estado */}
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-foreground">
                    Definir estado de membresía
                  </p>
                  <div className="flex flex-wrap items-end gap-2">
                    <div className="min-w-40 flex-1 space-y-1">
                      <Label
                        htmlFor="assign-app-status"
                        className="text-xs text-muted-foreground"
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
                          size="sm"
                          className="w-full bg-background"
                        >
                          <SelectValue>
                            {MEMBERSHIP_STATUS_LABELS[newAppStatus]}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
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
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        newAppStatus === "suspended" ? "destructive" : "outline"
                      }
                      disabled={
                        isMutating ||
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
                    </Button>
                  </div>
                </div>

                {/* Asignar por plan */}
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-foreground">
                    Asignar plan inicial
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor="assign-app-tier"
                        className="text-xs text-muted-foreground"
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
                          size="sm"
                          className="w-full bg-background"
                        >
                          <SelectValue>
                            {PLAN_TIER_SHORT_LABELS[newAppTier]}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="free">Gratuito (free)</SelectItem>
                          <SelectItem value="no_ads">
                            {effectiveNewAppId === KARRITO_APP_ID
                              ? "Sin anuncios (basic_2usd)"
                              : "Sin anuncios (no_ads)"}
                          </SelectItem>
                          <SelectItem value="premium">
                            {effectiveNewAppId === KARRITO_APP_ID
                              ? "Premium (pro_3usd)"
                              : "Premium (premium)"}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor="assign-app-expires"
                        className="text-xs text-muted-foreground"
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
                        className="h-7 bg-background text-xs"
                      />
                    </div>
                  </div>

                  {effectiveNewAppId === KARRITO_APP_ID ? (
                    <p className="text-xs text-muted-foreground">
                      En Karrito, <code className="font-mono">no_ads</code>{" "}
                      aplica <code className="font-mono">basic_2usd</code> y{" "}
                      <code className="font-mono">premium</code> aplica{" "}
                      <code className="font-mono">pro_3usd</code>.
                    </p>
                  ) : null}

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isMutating || !effectiveNewAppId}
                      onClick={() =>
                        handleSubscriptionSubmit(
                          effectiveNewAppId,
                          newAppTier,
                          newAppTier === "free" ? "" : newAppExpires
                        )
                      }
                    >
                      Asignar plan
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </section>

      {/* Confirmaciones destructivas: baneo global y suspensión por aplicación */}
      <AlertDialog
        open={Boolean(pendingConfirm)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setPendingConfirm(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingConfirm?.kind === "ban_global"
                ? `¿Banear la cuenta de "${displayName}"?`
                : `¿Suspender el acceso de "${displayName}" en ${pendingConfirm?.appName ?? ""}?`}
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              {pendingConfirm?.kind === "ban_global" ? (
                <span className="block">
                  La cuenta quedará baneada de forma global en todas las
                  aplicaciones hasta que la reactives desde esta ficha.
                </span>
              ) : (
                <>
                  <span className="block">
                    El usuario quedará suspendido en {pendingConfirm?.appName} y
                    no podrá usar esa aplicación hasta que cambies su estado a
                    activa.
                  </span>
                  {pendingConfirm?.appId &&
                  isTaxiyaApp(pendingConfirm.appId) ? (
                    <span className="block font-medium text-foreground">
                      En versiones anteriores de TaxiYa la suspensión también
                      desactiva taxiya.profiles.
                    </span>
                  ) : null}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isMutating}
              onClick={handleConfirmPending}
            >
              {isMutating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Aplicando
                </>
              ) : pendingConfirm?.kind === "ban_global" ? (
                "Banear cuenta"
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
