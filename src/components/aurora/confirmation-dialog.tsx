"use client";

import type { ReactNode } from "react";
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import type { AppIconName } from "@/lib/design/icons";

export interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
  icon?: AppIconName;
  loading?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void | Promise<void>;
  children?: ReactNode;
  className?: string;
}

export function ConfirmationDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancelar",
  variant = "danger",
  icon,
  loading = false,
  confirmDisabled = false,
  onConfirm,
  children,
  className,
}: ConfirmationDialogProps) {
  const isDanger = variant === "danger";
  const resolvedIcon: AppIconName = icon ?? (isDanger ? "alertTriangle" : "info");

  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-[#0B1020]/45 backdrop-blur-[2px] transition-opacity duration-[var(--duration-fast)] data-starting-style:opacity-0 data-ending-style:opacity-0 dark:bg-[#050814]/68" />
        <AlertDialogPrimitive.Popup
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-[var(--aurora-shadow-lg)] outline-none transition-[opacity,transform] duration-[var(--duration-normal)] ease-[var(--ease-aurora)] data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0",
            className
          )}
        >
          <div className="flex items-start gap-3.5 px-6 pt-6 pb-5">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl",
                isDanger
                  ? "bg-[color-mix(in_srgb,var(--aurora-error)_14%,transparent)] text-[var(--aurora-error)]"
                  : "bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary"
              )}
            >
              <AppIcon name={resolvedIcon} size="md" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <AlertDialogPrimitive.Title className="font-display text-base font-bold tracking-tight text-foreground">
                {title}
              </AlertDialogPrimitive.Title>
              <AlertDialogPrimitive.Description className="text-sm leading-relaxed text-muted-foreground">
                {description}
              </AlertDialogPrimitive.Description>
            </div>
          </div>

          {children ? <div className="px-6 pb-5">{children}</div> : null}

          <div className="flex flex-col-reverse gap-2 border-t border-border bg-secondary/45 px-6 py-4 sm:flex-row sm:justify-end">
            <AlertDialogPrimitive.Close
              render={
                <AuroraButton variant="secondary" disabled={loading}>
                  {cancelLabel}
                </AuroraButton>
              }
            />
            <AuroraButton
              variant={isDanger ? "danger" : "primary"}
              loading={loading}
              disabled={confirmDisabled}
              onClick={() => void onConfirm()}
            >
              {confirmLabel}
            </AuroraButton>
          </div>
        </AlertDialogPrimitive.Popup>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  );
}
