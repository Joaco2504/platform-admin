"use client";

import * as React from "react";
import { AlertCircle, Loader2, Plus } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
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

function statusDotClass(status: MembershipStatus): string {
  if (status === "suspended") return "bg-destructive";
  if (status === "pending_verification") return "bg-primary";
  return "bg-secondary";
}

interface MembershipQuickPopoverProps {
  userId: string;
  userName: string;
  membership: UserMembershipSummary;
  isOwnAccount: boolean;
  onSuccess: (message: string) => void;
  onRequestSuspend: (request: SuspendRequest) => void;
}

function MembershipPopoverBody({
  userId,
  userName,
  membership,
  isOwnAccount,
  onClose,
  onSuccess,
  onRequestSuspend,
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
    effectiveDate !== (membership.subscription_tier === "free" ? "" : initialDate);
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
        return;
      }

      onSuccess(result.message);
      onClose();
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
        return;
      }

      onSuccess(result.message);
      onClose();
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {membership.app_name}
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">
            {membership.app_id}
          </p>
        </div>
        <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
          {formatCompactDateTimeAR(membership.last_seen_at)}
        </span>
      </div>

      {errorMsg ? (
        <div className="flex items-start gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 p-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* Plan y vencimiento */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor={`quick-tier-${userId}-${membership.app_id}`}
            className="text-xs font-medium"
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
              if (value === "free" || value === "no_ads" || value === "premium") {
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
              className="w-full bg-background"
            >
              <SelectValue>{PLAN_TIER_SHORT_LABELS[tier]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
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
            className="h-7 bg-background text-xs"
          />
        </div>

        {isKarrito ? (
          <p className="text-[11px] text-muted-foreground">
            En Karrito: <code className="font-mono">no_ads</code> equivale a{" "}
            <code className="font-mono">basic_2usd</code> y{" "}
            <code className="font-mono">premium</code> a{" "}
            <code className="font-mono">pro_3usd</code>.
          </p>
        ) : null}

        <Button
          type="button"
          size="xs"
          className="w-full"
          disabled={isPending || !planDirty}
          onClick={handleSavePlan}
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          <span>Guardar plan</span>
        </Button>
      </div>

      <Separator />

      {/* Estado de membresía */}
      <div className="space-y-2">
        <Label
          htmlFor={`quick-status-${userId}-${membership.app_id}`}
          className="text-xs font-medium"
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
              className="flex-1 bg-background"
            >
              <SelectValue>{MEMBERSHIP_STATUS_LABELS[status]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Activa</SelectItem>
              <SelectItem value="suspended" disabled={isOwnAccount}>
                Suspendida
              </SelectItem>
              <SelectItem value="pending_verification" disabled={isOwnAccount}>
                Pendiente
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            size="xs"
            variant={status === "suspended" ? "destructive" : "outline"}
            disabled={isPending || !statusDirty || statusBlockedOnSelf}
            onClick={handleSaveStatus}
          >
            {status === "suspended" ? "Suspender acceso" : "Guardar estado"}
          </Button>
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
  const isPremium = membership.subscription_tier === "premium";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              isSuspended
                ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15"
                : isPremium
                  ? "border-primary/40 bg-primary/10 text-foreground hover:bg-primary/15"
                  : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-muted/60"
            )}
            title={`Editar membresía en ${membership.app_name}`}
          />
        }
      >
        <span
          className={cn("size-1.5 shrink-0 rounded-full", statusDotClass(membership.status))}
          aria-hidden="true"
        />
        <span className="font-medium">{membership.app_name}</span>
        <span className="text-muted-foreground">
          {PLAN_TIER_SHORT_LABELS[membership.subscription_tier]}
        </span>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-80 p-3.5">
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

interface AssignAppQuickPopoverProps {
  userId: string;
  userName: string;
  unassignedApps: AppSelectorOption[];
  isOwnAccount: boolean;
  onSuccess: (message: string) => void;
  onRequestSuspend: (request: SuspendRequest) => void;
}

function AssignAppPopoverBody({
  userId,
  userName,
  unassignedApps,
  isOwnAccount,
  onClose,
  onSuccess,
  onRequestSuspend,
}: AssignAppQuickPopoverProps & { onClose: () => void }) {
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
        return;
      }

      onSuccess(result.message);
      onClose();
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
        return;
      }

      onSuccess(result.message);
      onClose();
    });
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-foreground">
          Asignar aplicación
        </p>
        <p className="text-xs text-muted-foreground">
          Creá membresía para {userName} en otra aplicación.
        </p>
      </div>

      {errorMsg ? (
        <div className="flex items-start gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 p-2 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <div className="space-y-1">
        <Label htmlFor={`assign-app-${userId}`} className="text-xs">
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
            id={`assign-app-${userId}`}
            size="sm"
            className="w-full bg-background"
          >
            <SelectValue>{selectedApp?.name ?? "Elegir"}</SelectValue>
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

      <div className="space-y-2">
        <Label htmlFor={`assign-tier-${userId}`} className="text-xs">
          Plan inicial
        </Label>
        <div className="grid grid-cols-2 gap-2">
          <Select
            value={tier}
            onValueChange={(value) => {
              if (value === "free" || value === "no_ads" || value === "premium") {
                setTier(value);
                if (value === "free") setExpiresDate("");
              }
            }}
            disabled={isPending}
          >
            <SelectTrigger
              id={`assign-tier-${userId}`}
              size="sm"
              className="w-full bg-background"
            >
              <SelectValue>{PLAN_TIER_SHORT_LABELS[tier]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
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
            className="h-7 bg-background text-xs"
          />
        </div>

        {isKarrito ? (
          <p className="text-[11px] text-muted-foreground">
            En Karrito: <code className="font-mono">no_ads</code> aplica{" "}
            <code className="font-mono">basic_2usd</code> y{" "}
            <code className="font-mono">premium</code> aplica{" "}
            <code className="font-mono">pro_3usd</code>.
          </p>
        ) : null}

        <Button
          type="button"
          size="xs"
          className="w-full"
          disabled={isPending || !effectiveAppId}
          onClick={handleAssignPlan}
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          <span>Asignar plan</span>
        </Button>
      </div>

      <Separator />

      <div className="space-y-2">
        <Label htmlFor={`assign-status-${userId}`} className="text-xs">
          O definir solo estado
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
              id={`assign-status-${userId}`}
              size="sm"
              className="flex-1 bg-background"
            >
              <SelectValue>{MEMBERSHIP_STATUS_LABELS[status]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Activa</SelectItem>
              <SelectItem value="suspended" disabled={isOwnAccount}>
                Suspendida
              </SelectItem>
              <SelectItem value="pending_verification" disabled={isOwnAccount}>
                Pendiente
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            size="xs"
            variant={status === "suspended" ? "destructive" : "outline"}
            disabled={
              isPending ||
              !effectiveAppId ||
              (isOwnAccount && status !== "active")
            }
            onClick={handleAssignStatus}
          >
            {status === "suspended" ? "Suspender acceso" : "Aplicar estado"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AssignAppQuickPopover(props: AssignAppQuickPopoverProps) {
  const [open, setOpen] = React.useState(false);

  if (props.unassignedApps.length === 0) {
    return null;
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            aria-label={`Asignar aplicación a ${props.userName}`}
            title="Asignar aplicación"
          />
        }
      >
        <Plus className="size-3" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-80 p-3.5">
        {open ? (
          <AssignAppPopoverBody
            key={props.unassignedApps.map((a) => a.id).join(",")}
            {...props}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
