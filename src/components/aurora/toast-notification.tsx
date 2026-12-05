"use client";

import type { ReactNode } from "react";
import { useTheme } from "next-themes";
import { Toaster, toast } from "sonner";
import { AppIcon } from "@/components/aurora/app-icon";

export interface ToastActionOptions {
  label: string;
  onClick: () => void;
}

export interface NotifyOptions {
  description?: ReactNode;
  duration?: number;
  id?: string | number;
  action?: ToastActionOptions;
}

function mapOptions(options?: NotifyOptions) {
  if (!options) {
    return undefined;
  }

  return {
    description: options.description,
    duration: options.duration,
    id: options.id,
    action: options.action
      ? {
          label: options.action.label,
          onClick: () => options.action?.onClick(),
        }
      : undefined,
  };
}

export function notifySuccess(title: string, options?: NotifyOptions) {
  return toast.success(title, mapOptions(options));
}

export function notifyError(title: string, options?: NotifyOptions) {
  return toast.error(title, mapOptions(options));
}

export function notifyWarning(title: string, options?: NotifyOptions) {
  return toast.warning(title, mapOptions(options));
}

export function notifyInfo(title: string, options?: NotifyOptions) {
  return toast.info(title, mapOptions(options));
}

export function dismissNotification(id?: string | number) {
  toast.dismiss(id);
}

export function AuroraToaster() {
  const { resolvedTheme } = useTheme();
  const toasterTheme = resolvedTheme === "dark" ? "dark" : "light";

  return (
    <Toaster
      theme={toasterTheme}
      position="bottom-right"
      closeButton
      visibleToasts={4}
      duration={4200}
      icons={{
        success: (
          <AppIcon
            name="checkCircle"
            size="md"
            className="text-[var(--aurora-success)]"
          />
        ),
        warning: (
          <AppIcon
            name="alertTriangle"
            size="md"
            className="text-[var(--aurora-warning)]"
          />
        ),
        error: (
          <AppIcon
            name="xCircle"
            size="md"
            className="text-[var(--aurora-error)]"
          />
        ),
        info: (
          <AppIcon
            name="info"
            size="md"
            className="text-[var(--aurora-info)]"
          />
        ),
        loading: (
          <AppIcon
            name="spinner"
            size="md"
            className="text-primary motion-safe:animate-spin"
          />
        ),
        close: <AppIcon name="close" size="xs" />,
      }}
      toastOptions={{
        closeButtonAriaLabel: "Cerrar notificación",
        classNames: {
          toast:
            "group font-sans !rounded-xl !border !border-border !bg-card !text-foreground !shadow-[var(--aurora-shadow-md)] !px-3.5 !py-3",
          title: "!text-sm !font-semibold !text-foreground",
          description: "!text-xs !text-muted-foreground",
          actionButton:
            "!rounded-lg !bg-primary !text-primary-foreground !font-semibold !text-xs !px-2.5 !py-1.5",
          cancelButton:
            "!rounded-lg !bg-secondary !text-foreground !font-medium !text-xs !px-2.5 !py-1.5",
          closeButton:
            "!border-border !bg-card !text-muted-foreground hover:!bg-secondary hover:!text-foreground",
          success:
            "!border-[color-mix(in_srgb,var(--aurora-success)_42%,var(--border))]",
          warning:
            "!border-[color-mix(in_srgb,var(--aurora-warning)_45%,var(--border))]",
          error:
            "!border-[color-mix(in_srgb,var(--aurora-error)_45%,var(--border))]",
          info: "!border-[color-mix(in_srgb,var(--aurora-info)_42%,var(--border))]",
        },
      }}
    />
  );
}
