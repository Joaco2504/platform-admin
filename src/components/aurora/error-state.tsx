import type { ReactNode } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";

export interface ErrorStateProps {
  title?: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function ErrorState({
  title = "No se pudieron cargar los datos",
  description,
  action,
  compact = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border border-[color-mix(in_srgb,var(--aurora-error)_35%,var(--border))] bg-[color-mix(in_srgb,var(--aurora-error)_8%,var(--card))]",
        compact ? "p-3.5" : "p-5",
        className
      )}
    >
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-error)_14%,transparent)] text-[var(--aurora-error)]">
        <AppIcon name="xCircle" size="md" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-display text-sm font-bold text-foreground">
          {title}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
        {action ? <div className="pt-2">{action}</div> : null}
      </div>
    </div>
  );
}
