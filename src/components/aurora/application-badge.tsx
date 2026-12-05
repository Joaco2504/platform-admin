import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppStatus } from "@/modules/core/types";

const APP_ACCENT_STYLES: Record<string, string> = {
  taxiya_pasajeros:
    "border-[color-mix(in_srgb,var(--aurora-primary)_30%,transparent)] bg-[color-mix(in_srgb,var(--aurora-primary)_11%,transparent)] text-[#4B3CD9] dark:text-[#B9AEFF]",
  taxiya_conductores:
    "border-[color-mix(in_srgb,var(--aurora-info)_32%,transparent)] bg-[color-mix(in_srgb,var(--aurora-info)_12%,transparent)] text-[#1267A8] dark:text-[#66C0FF]",
  karrito:
    "border-[color-mix(in_srgb,var(--aurora-turquoise)_32%,transparent)] bg-[color-mix(in_srgb,var(--aurora-turquoise)_12%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]",
};

const DEFAULT_APP_STYLE =
  "border-border bg-secondary text-foreground";

const STATUS_DOT: Record<AppStatus, string> = {
  active: "bg-[var(--aurora-success)]",
  maintenance: "bg-[var(--aurora-warning)]",
  disabled: "bg-[var(--aurora-error)]",
};

export interface ApplicationBadgeProps {
  appId: string;
  name?: string;
  status?: AppStatus;
  className?: string;
}

export function ApplicationBadge({
  appId,
  name,
  status,
  className,
}: ApplicationBadgeProps) {
  const accent = APP_ACCENT_STYLES[appId] ?? DEFAULT_APP_STYLE;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        accent,
        className
      )}
    >
      <AppIcon name="app" size="xs" />
      <span className="max-w-40 truncate">{name ?? appId}</span>
      {status ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[status])}
        />
      ) : null}
    </span>
  );
}
