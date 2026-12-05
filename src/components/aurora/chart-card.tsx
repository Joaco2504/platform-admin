import type { ReactNode } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { EmptyState } from "@/components/aurora/empty-state";
import type { AppIconName } from "@/lib/design/icons";

export type ChartCardIconAccent = "primary" | "turquoise" | "amber" | "info";

const ICON_ACCENT_CLASSES: Record<ChartCardIconAccent, string> = {
  primary:
    "bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary",
  turquoise:
    "bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]",
  amber:
    "bg-[color-mix(in_srgb,var(--aurora-amber)_16%,transparent)] text-[#9F5504] dark:text-[#FFB454]",
  info: "bg-[color-mix(in_srgb,var(--aurora-info)_14%,transparent)] text-[#1267A8] dark:text-[#38A9F5]",
};

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  icon?: AppIconName;
  iconAccent?: ChartCardIconAccent;
  headerAction?: ReactNode;
  loading?: boolean;
  empty?: boolean;
  emptyIcon?: AppIconName;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  footer?: ReactNode;
  className?: string;
  contentClassName?: string;
  children?: ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  icon,
  iconAccent = "primary",
  headerAction,
  loading = false,
  empty = false,
  emptyIcon = "activity",
  emptyTitle = "No hay datos para el rango seleccionado",
  emptyDescription = "Cambiá el período o el filtro de aplicación para consultar otros registros.",
  emptyAction,
  footer,
  className,
  contentClassName,
  children,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]",
        className
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          {icon ? (
            <span
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                ICON_ACCENT_CLASSES[iconAccent]
              )}
            >
              <AppIcon name={icon} size="sm" />
            </span>
          ) : null}
          <div className="min-w-0 space-y-0.5">
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">
              {title}
            </h2>
            {subtitle ? (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {headerAction ? (
          <div className="flex shrink-0 items-center gap-2">{headerAction}</div>
        ) : null}
      </header>

      <div className={cn("flex-1 p-5", contentClassName)}>
        {loading ? (
          <div
            role="status"
            aria-label="Cargando gráfico"
            className="flex h-64 w-full flex-col justify-between rounded-xl bg-secondary/55 p-4 motion-safe:animate-pulse"
          >
            <div className="h-3 w-32 rounded bg-border/70" />
            <div className="flex flex-1 items-end gap-3 pt-6 pb-2">
              <div className="h-[34%] flex-1 rounded-t-md bg-border/60" />
              <div className="h-[60%] flex-1 rounded-t-md bg-border/60" />
              <div className="h-[48%] flex-1 rounded-t-md bg-border/60" />
              <div className="h-[78%] flex-1 rounded-t-md bg-border/60" />
              <div className="h-[64%] flex-1 rounded-t-md bg-border/60" />
              <div className="h-[84%] flex-1 rounded-t-md bg-border/60" />
            </div>
            <div className="flex justify-between">
              <div className="h-2.5 w-12 rounded bg-border/60" />
              <div className="h-2.5 w-12 rounded bg-border/60" />
              <div className="h-2.5 w-12 rounded bg-border/60" />
            </div>
          </div>
        ) : empty ? (
          <EmptyState
            compact
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        ) : (
          children
        )}
      </div>

      {footer ? (
        <footer className="border-t border-border/80 bg-secondary/35 px-5 py-3 text-xs text-muted-foreground">
          {footer}
        </footer>
      ) : null}
    </section>
  );
}
