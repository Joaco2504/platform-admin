import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppIconName } from "@/lib/design/icons";

export type StatusBadgeTone =
  | "success"
  | "warning"
  | "error"
  | "info"
  | "neutral";

export type KnownEntityStatus =
  | "active"
  | "maintenance"
  | "disabled"
  | "suspended"
  | "pending_verification"
  | "pending"
  | "paused"
  | "banned"
  | "inactive";

const STATUS_PRESETS: Record<
  KnownEntityStatus,
  { tone: StatusBadgeTone; label: string }
> = {
  active: { tone: "success", label: "Activa" },
  maintenance: { tone: "warning", label: "Mantenimiento" },
  disabled: { tone: "error", label: "Deshabilitada" },
  suspended: { tone: "error", label: "Suspendida" },
  pending_verification: { tone: "warning", label: "Pendiente" },
  pending: { tone: "warning", label: "Pendiente" },
  paused: { tone: "neutral", label: "Pausada" },
  banned: { tone: "error", label: "Baneado" },
  inactive: { tone: "neutral", label: "Inactiva" },
};

const TONE_CLASSES: Record<StatusBadgeTone, string> = {
  success:
    "border-[color-mix(in_srgb,var(--aurora-success)_32%,transparent)] bg-[color-mix(in_srgb,var(--aurora-success)_13%,transparent)] text-[#0E7A56] dark:text-[#32D6A2]",
  warning:
    "border-[color-mix(in_srgb,var(--aurora-warning)_36%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_15%,transparent)] text-[#9E5B08] dark:text-[#FFC06B]",
  error:
    "border-[color-mix(in_srgb,var(--aurora-error)_34%,transparent)] bg-[color-mix(in_srgb,var(--aurora-error)_13%,transparent)] text-[#B83248] dark:text-[#FF8A9B]",
  info: "border-[color-mix(in_srgb,var(--aurora-info)_32%,transparent)] bg-[color-mix(in_srgb,var(--aurora-info)_13%,transparent)] text-[#1267A8] dark:text-[#66C0FF]",
  neutral:
    "border-border bg-secondary text-muted-foreground",
};

const DOT_CLASSES: Record<StatusBadgeTone, string> = {
  success: "bg-[var(--aurora-success)]",
  warning: "bg-[var(--aurora-warning)]",
  error: "bg-[var(--aurora-error)]",
  info: "bg-[var(--aurora-info)]",
  neutral: "bg-muted-foreground",
};

export interface StatusBadgeProps {
  status?: KnownEntityStatus;
  tone?: StatusBadgeTone;
  label?: string;
  icon?: AppIconName;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  tone,
  label,
  icon,
  showDot = true,
  className,
}: StatusBadgeProps) {
  const preset = status ? STATUS_PRESETS[status] : undefined;
  const resolvedTone: StatusBadgeTone = tone ?? preset?.tone ?? "neutral";
  const resolvedLabel = label ?? preset?.label ?? "Sin estado";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONE_CLASSES[resolvedTone],
        className
      )}
    >
      {icon ? (
        <AppIcon name={icon} size="xs" />
      ) : showDot ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", DOT_CLASSES[resolvedTone])}
        />
      ) : null}
      <span>{resolvedLabel}</span>
    </span>
  );
}
