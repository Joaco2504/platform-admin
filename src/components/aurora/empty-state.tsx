import type { ReactNode } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppIconName } from "@/lib/design/icons";

export interface EmptyStateProps {
  icon?: AppIconName;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon = "inbox",
  title,
  description,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/45 text-center",
        compact ? "gap-2 px-4 py-6" : "gap-3 px-6 py-10",
        className
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-[var(--aurora-shadow-xs)]">
        <AppIcon name={icon} size="lg" />
      </div>
      <div className="max-w-md space-y-1">
        <p className="font-display text-sm font-bold text-foreground">
          {title}
        </p>
        {description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
