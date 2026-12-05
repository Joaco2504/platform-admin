import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";

export type LoadingStateVariant = "spinner" | "skeleton" | "cards" | "table";

export interface LoadingStateProps {
  variant?: LoadingStateVariant;
  label?: string;
  rows?: number;
  className?: string;
}

export function LoadingState({
  variant = "skeleton",
  label = "Cargando datos",
  rows = 5,
  className,
}: LoadingStateProps) {
  if (variant === "spinner") {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn(
          "flex w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-card px-4 py-8 text-sm text-muted-foreground",
          className
        )}
      >
        <AppIcon
          name="spinner"
          size="md"
          className="text-primary motion-safe:animate-spin"
        />
        <span>{label}</span>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn(
          "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
          className
        )}
      >
        {Array.from({ length: Math.max(1, rows) }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-border bg-card p-5 motion-safe:animate-pulse"
          >
            <div className="h-3.5 w-24 rounded bg-secondary" />
            <div className="mt-4 h-7 w-20 rounded bg-secondary" />
            <div className="mt-3 h-3 w-32 rounded bg-secondary/80" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn(
          "w-full overflow-hidden rounded-xl border border-border bg-card",
          className
        )}
      >
        <div className="border-b border-border bg-secondary/60 px-4 py-3">
          <div className="h-3.5 w-40 rounded bg-border/70 motion-safe:animate-pulse" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: Math.max(1, rows) }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 px-4 py-3.5 motion-safe:animate-pulse"
            >
              <div className="h-4 flex-1 rounded bg-secondary" />
              <div className="h-4 w-24 rounded bg-secondary" />
              <div className="hidden h-4 w-28 rounded bg-secondary sm:block" />
              <div className="h-4 w-16 rounded bg-secondary" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        "space-y-3 rounded-xl border border-border bg-card p-5 motion-safe:animate-pulse",
        className
      )}
    >
      <div className="h-4 w-44 rounded bg-secondary" />
      <div className="h-3 w-full rounded bg-secondary/80" />
      <div className="h-3 w-5/6 rounded bg-secondary/80" />
      <div className="h-3 w-2/3 rounded bg-secondary/80" />
    </div>
  );
}
