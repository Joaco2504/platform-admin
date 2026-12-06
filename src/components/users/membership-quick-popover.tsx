"use client";

import * as React from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { ApplicationBadge } from "@/components/aurora/application-badge";
import { AuroraButton } from "@/components/aurora/button";
import { ErrorState } from "@/components/aurora/error-state";
import { Modal } from "@/components/aurora/modal";
import { PlanBadge } from "@/components/aurora/plan-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  setUserStatusAction,
  setUserSubscriptionAction,
} from "@/modules/core/actions/users";
import {
  MEMBERSHIP_STATUS_LABELS,
  PLAN_TIER_SHORT_LABELS,
} from "@/modules/core/constants";
import {
  dateInputARToIso,
  formatCompactDateTimeAR,
  toDateInputValueAR,
} from "@/modules/core/formatters";
import type {
  AppSelectorOption,
  CorePlanTier,
  MembershipStatus,
  UserMembershipSummary,
} from "@/modules/core/types";
import {
  CORE_TO_KARRITO_PLAN_MAP,
  KARRITO_APP_ID,
} from "@/modules/karrito/constants";

export interface SuspendRequest {
  userId: string;
  userName: string;
  appId: string;
  appName: string;
}

interface MembershipQuickPopoverProps {
  userId: string;
  userName: string;
  membership: UserMembershipSummary;
  isOwnAccount: boolean;
  onRequestSuspend: (request: SuspendRequest) => void;
  onMutated?: () => void;
}

function MembershipPopoverBody({
  userId,
  userName,
  membership,
  isOwnAccount,
  onClose,
  onRequestSuspend,
  onMutated,
}: MembershipQuickPopoverProps & { onClose: () => void }) {
  const [tier, setTier] = React.useState<CorePlanTier>(
    membership.subscription_tier
  );
  const [expiresDate, setExpiresDate] = React.useState<string>(
    toDateInputValueAR(membership.subscription_expires_at)
  );
  const [status, setStatus] = React.useState<MembershipStatus>(
    membership.status
  );
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const isKarrito = membership.app_id === KARRITO_APP_ID;
  const initialDate = toDateInputValueAR(membership.subscription_expires_at);
  const effectiveDate = tier === "free" ? "" : expiresDate;
  const planDirty =
    tier !== membership.subscription_tier ||
    effectiveDate !==
      (membership.subscription_tier === "free" ? "" : initialDate);
  const statusDirty = status !== membership.status;
  const statusBlockedOnSelf = isOwnAccount && status !== "active";

  function handleSavePlan() {
    setErrorMsg(null);
    const expiresIso = tier === "free" ? null : dateInputARToIso(expiresDate);

    startTransition(async () => {
      const result = await setUserSubscriptionAction({
        p_user_id: userId,
        p_app_id: membership.app_id,
        p_tier: tier,
        p_expires_at: expiresIso,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        notifyError("No se pudo actualizar el plan", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onClose();
      onMutated?.();
    });
  }

  function handleSaveStatus() {
    if (status === "suspended") {
      if (isOwnAccount) return;
      onClose();
      onRequestSuspend({
        userId,
        userName,
        appId: membership.app_id,
        appName: membership.app_name,
      });
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const result = await setUserStatusAction({
        p_user_id: userId,
        p_app_id: membership.app_id,
        p_status: status,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        notifyError("No se pudo actualizar el estado", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onClose();
      onMutated?.();
    });
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-foreground">
            {membership.app_name}
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">
            {membership.app_id}
          </p>
        </div>
        <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
          {formatCompactDateTimeAR(membership.last_seen_at)}
        </span>
      </div>

      {errorMsg ? (
        <ErrorState compact title="Error al guardar" description={errorMsg} />
      ) : null}

      {/* Plan y vencimiento */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor={`quick-tier-${userId}-${membership.app_id}`}
            className="text-xs font-semibold text-foreground"
          >
            Plan
          </Label>
          {isKarrito ? (
            <code className="font-mono text-[11px] text-muted-foreground">
              {CORE_TO_KARRITO_PLAN_MAP[tier]}
            </code>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Select
            value={tier}
            onValueChange={(value) => {
              if (
                value === "free" ||
                value === "no_ads" ||
                value === "premium"
              ) {
                setTier(value);
                if (value === "free") {
                  setExpiresDate("");
                }
              }
            }}
            disabled={isPending}
          >
            <SelectTrigger
              id={`quick-tier-${userId}-${membership.app_id}`}
              size="sm"
              className="w-full rounded-lg bg-background"
            >
              <SelectValue>{PLAN_TIER_SHORT_LABELS[tier]}</SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="free">Gratuito</SelectItem>
              <SelectItem value="no_ads">
                {isKarrito ? "Sin anuncios (basic_2usd)" : "Sin anuncios"}
              </SelectItem>
              <SelectItem value="premium">
                {isKarrito ? "Premium (pro_3usd)" : "Premium"}
              </SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="date"
            aria-label="Fecha de vencimiento"
            value={tier === "free" ? "" : expiresDate}
            onChange={(event) => setExpiresDate(event.target.value)}
            disabled={isPending || tier === "free"}
            className="h-7 rounded-lg bg-background font-mono text-xs"
          />
        </div>

        {isKarrito ? (
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            En Karrito: <code className="font-mono">no_ads</code> equivale a{" "}
            <code className="font-mono">basic_2usd</code> y{" "}
            <code className="font-mono">premium</code> a{" "}
            <code className="font-mono">pro_3usd</code>.
          </p>
        ) : null}

        <AuroraButton
          type="button"
          variant="primary"
          size="sm"
          fullWidth
          loading={isPending}
          disabled={!planDirty}
          onClick={handleSavePlan}
        >
          Guardar plan
        </AuroraButton>
      </div>

      <Separator />

      {/* Estado de membresía */}
      <div className="space-y-2">
        <Label
          htmlFor={`quick-status-${userId}-${membership.app_id}`}
          className="text-xs font-semibold text-foreground"
        >
          Estado de membresía
        </Label>
        <div className="flex items-center gap-2">
          <Select
            value={status}
            onValueChange={(value) => {
              if (
                value === "active" ||
                value === "suspended" ||
                value === "pending_verification"
              ) {
                setStatus(value);
              }
            }}
            disabled={isPending}
          >
            <SelectTrigger
              id={`quick-status-${userId}-${membership.app_id}`}
              size="sm"
              className="flex-1 rounded-lg bg-background"
            >
              <SelectValue>{MEMBERSHIP_STATUS_LABELS[status]}</SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="active">Activa</SelectItem>
              <SelectItem value="suspended" disabled={isOwnAccount}>
                Suspendida
              </SelectItem>
              <SelectItem value="pending_verification" disabled={isOwnAccount}>
                Pendiente
              </SelectItem>
            </SelectContent>
          </Select>

          <AuroraButton
            type="button"
            size="sm"
            variant={status === "suspended" ? "danger" : "secondary"}
            loading={isPending}
            disabled={!statusDirty || statusBlockedOnSelf}
            onClick={handleSaveStatus}
          >
            {status === "suspended" ? "Suspender acceso" : "Guardar estado"}
          </AuroraButton>
        </div>

        {isOwnAccount ? (
          <p className="text-[11px] text-muted-foreground">
            Cuenta propia en sesión; suspensión deshabilitada.
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function MembershipQuickPopover(props: MembershipQuickPopoverProps) {
  const [open, setOpen] = React.useState(false);
  const { membership } = props;

  const isSuspended = membership.status === "suspended";
  const isPendingVerification = membership.status === "pending_verification";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "inline-flex cursor-pointer items-center gap-1 rounded-full border p-0.5 pr-1.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isSuspended
                ? "border-[color-mix(in_srgb,var(--aurora-error)_45%,transparent)] bg-[color-mix(in_srgb,var(--aurora-error)_10%,var(--card))] hover:border-[var(--aurora-error)]"
                : isPendingVerification
                  ? "border-[color-mix(in_srgb,var(--aurora-warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_10%,var(--card))] hover:border-[var(--aurora-warning)]"
                  : "border-border bg-card hover:border-primary/45 hover:bg-secondary/45"
            )}
            title={`Editar membresía en ${membership.app_name}`}
          />
        }
      >
        <ApplicationBadge
          appId={membership.app_id}
          name={membership.app_name}
          className="border-transparent bg-transparent px-1.5 py-0"
        />
        <PlanBadge
          tier={membership.subscription_tier}
          className="px-2 py-0 text-[11px]"
        />
        {isSuspended ? (
          <AppIcon
            name="ban"
            size="xs"
            label="Membresía suspendida"
            className="text-[var(--aurora-error)]"
          />
        ) : isPendingVerification ? (
          <AppIcon
            name="clock"
            size="xs"
            label="Verificación pendiente"
            className="text-[var(--aurora-warning)]"
          />
        ) : null}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-80 rounded-2xl border border-border bg-popover p-4 shadow-[var(--aurora-shadow-lg)]"
      >
        {open ? (
          <MembershipPopoverBody
            key={`${membership.id || membership.app_id}-${membership.updated_at}`}
            {...props}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export interface AssignMembershipModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userName: string;
  unassignedApps: AppSelectorOption[];
  isOwnAccount: boolean;
  onRequestSuspend: (request: SuspendRequest) => void;
  onMutated?: () => void;
}

function AssignMembershipModalBody({
  userId,
  userName,
  unassignedApps,
  isOwnAccount,
  onClose,
  onRequestSuspend,
  onMutated,
}: Omit<AssignMembershipModalProps, "open" | "onOpenChange"> & {
  onClose: () => void;
}) {
  const [appId, setAppId] = React.useState(unassignedApps[0]?.id ?? "");
  const [tier, setTier] = React.useState<CorePlanTier>("free");
  const [expiresDate, setExpiresDate] = React.useState("");
  const [status, setStatus] = React.useState<MembershipStatus>("active");
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const selectedApp =
    unassignedApps.find((app) => app.id === appId) ?? unassignedApps[0];
  const effectiveAppId = selectedApp?.id ?? "";
  const isKarrito = effectiveAppId === KARRITO_APP_ID;

  function handleAssignPlan() {
    if (!effectiveAppId) return;
    setErrorMsg(null);
    const expiresIso = tier === "free" ? null : dateInputARToIso(expiresDate);

    startTransition(async () => {
      const result = await setUserSubscriptionAction({
        p_user_id: userId,
        p_app_id: effectiveAppId,
        p_tier: tier,
        p_expires_at: expiresIso,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        notifyError("No se pudo asignar el plan", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onClose();
      onMutated?.();
    });
  }

  function handleAssignStatus() {
    if (!selectedApp) return;
    if (status === "suspended") {
      if (isOwnAccount) return;
      onClose();
      onRequestSuspend({
        userId,
        userName,
        appId: selectedApp.id,
        appName: selectedApp.name,
      });
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const result = await setUserStatusAction({
        p_user_id: userId,
        p_app_id: selectedApp.id,
        p_status: status,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        notifyError("No se pudo aplicar el estado", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onClose();
      onMutated?.();
    });
  }

  return (
    <div className="space-y-4">
      {errorMsg ? (
        <ErrorState compact title="Error al guardar" description={errorMsg} />
      ) : null}

      <div className="space-y-1.5">
        <Label
          htmlFor={`assign-app-modal-${userId}`}
          className="text-xs font-semibold text-foreground"
        >
          Aplicación
        </Label>
        <Select
          value={effectiveAppId}
          onValueChange={(value) => {
            if (value) setAppId(value);
          }}
          disabled={isPending}
        >
          <SelectTrigger
            id={`assign-app-modal-${userId}`}
            className="h-9 w-full rounded-[10px] bg-background"
          >
            <SelectValue>{selectedApp?.name ?? "Elegir aplicación"}</SelectValue>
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

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <Label
            htmlFor={`assign-tier-modal-${userId}`}
            className="text-xs font-semibold text-foreground"
          >
            Plan inicial
          </Label>
          {isKarrito ? (
            <code className="font-mono text-[11px] text-muted-foreground">
              {CORE_TO_KARRITO_PLAN_MAP[tier]}
            </code>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Select
            value={tier}
            onValueChange={(value) => {
              if (
                value === "free" ||
                value === "no_ads" ||
                value === "premium"
              ) {
                setTier(value);
                if (value === "free") setExpiresDate("");
              }
            }}
            disabled={isPending}
          >
            <SelectTrigger
              id={`assign-tier-modal-${userId}`}
              className="h-9 w-full rounded-[10px] bg-background"
            >
              <SelectValue>{PLAN_TIER_SHORT_LABELS[tier]}</SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="free">Gratuito</SelectItem>
              <SelectItem value="no_ads">
                {isKarrito ? "Sin anuncios (basic_2usd)" : "Sin anuncios"}
              </SelectItem>
              <SelectItem value="premium">
                {isKarrito ? "Premium (pro_3usd)" : "Premium"}
              </SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="date"
            aria-label="Fecha de vencimiento"
            value={tier === "free" ? "" : expiresDate}
            onChange={(event) => setExpiresDate(event.target.value)}
            disabled={isPending || tier === "free"}
            className="h-9 rounded-[10px] bg-background font-mono text-xs"
          />
        </div>

        {isKarrito ? (
          <p className="text-xs text-muted-foreground">
            En Karrito: <code className="font-mono">no_ads</code> aplica{" "}
            <code className="font-mono">basic_2usd</code> y{" "}
            <code className="font-mono">premium</code> aplica{" "}
            <code className="font-mono">pro_3usd</code>.
          </p>
        ) : null}

        <AuroraButton
          type="button"
          variant="primary"
          size="md"
          fullWidth
          loading={isPending}
          disabled={!effectiveAppId}
          onClick={handleAssignPlan}
        >
          Asignar plan
        </AuroraButton>
      </div>

      <Separator />

      <div className="space-y-2.5">
        <Label
          htmlFor={`assign-status-modal-${userId}`}
          className="text-xs font-semibold text-foreground"
        >
          O definir solo estado
        </Label>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={status}
            onValueChange={(value) => {
              if (
                value === "active" ||
                value === "suspended" ||
                value === "pending_verification"
              ) {
                setStatus(value);
              }
            }}
            disabled={isPending}
          >
            <SelectTrigger
              id={`assign-status-modal-${userId}`}
              className="h-9 flex-1 rounded-[10px] bg-background"
            >
              <SelectValue>{MEMBERSHIP_STATUS_LABELS[status]}</SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="active">Activa</SelectItem>
              <SelectItem value="suspended" disabled={isOwnAccount}>
                Suspendida
              </SelectItem>
              <SelectItem value="pending_verification" disabled={isOwnAccount}>
                Pendiente
              </SelectItem>
            </SelectContent>
          </Select>

          <AuroraButton
            type="button"
            size="md"
            variant={status === "suspended" ? "danger" : "secondary"}
            loading={isPending}
            disabled={!effectiveAppId || (isOwnAccount && status !== "active")}
            onClick={handleAssignStatus}
          >
            {status === "suspended" ? "Suspender acceso" : "Aplicar estado"}
          </AuroraButton>
        </div>
      </div>
    </div>
  );
}

export function AssignMembershipModal({
  open,
  onOpenChange,
  userId,
  userName,
  unassignedApps,
  isOwnAccount,
  onRequestSuspend,
  onMutated,
}: AssignMembershipModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Agregar membresía"
      description={`Asigná una aplicación de core.apps a ${userName}.`}
      size="sm"
    >
      {open && unassignedApps.length > 0 ? (
        <AssignMembershipModalBody
          key={`${userId}-${unassignedApps.map((a) => a.id).join(",")}`}
          userId={userId}
          userName={userName}
          unassignedApps={unassignedApps}
          isOwnAccount={isOwnAccount}
          onClose={() => onOpenChange(false)}
          onRequestSuspend={onRequestSuspend}
          onMutated={onMutated}
        />
      ) : null}
    </Modal>
  );
}
