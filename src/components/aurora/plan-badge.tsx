import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { CorePlanTier } from "@/modules/core/types";

const PLAN_CONFIG: Record<
  CorePlanTier,
  {
    label: string;
    classes: string;
    icon?: "crown" | "spark";
  }
> = {
  free: {
    label: "Gratuito",
    classes: "border-border bg-secondary text-muted-foreground",
  },
  no_ads: {
    label: "Sin anuncios",
    classes:
      "border-[color-mix(in_srgb,var(--aurora-turquoise)_34%,transparent)] bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]",
    icon: "spark",
  },
  premium: {
    label: "Premium",
    classes:
      "border-[color-mix(in_srgb,var(--aurora-amber)_38%,transparent)] bg-[color-mix(in_srgb,var(--aurora-amber)_16%,transparent)] text-[#9F5504] dark:text-[#FFB454]",
    icon: "crown",
  },
};

export interface PlanBadgeProps {
  tier: CorePlanTier | string;
  subtitle?: string;
  className?: string;
}

export function PlanBadge({ tier, subtitle, className }: PlanBadgeProps) {
  const normalized: CorePlanTier =
    tier === "no_ads" || tier === "premium" ? tier : "free";
  const config = PLAN_CONFIG[normalized];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        config.classes,
        className
      )}
    >
      {config.icon ? <AppIcon name={config.icon} size="xs" /> : null}
      <span>{config.label}</span>
      {subtitle ? (
        <span className="font-mono text-[10px] opacity-80">({subtitle})</span>
      ) : null}
    </span>
  );
}
