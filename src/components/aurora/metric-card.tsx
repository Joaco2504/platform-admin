"use client";

import type { ReactNode } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { CountUp } from "@/components/aurora/motion/count-up";
import { SpotlightSurface } from "@/components/aurora/motion/spotlight-surface";
import type { AppIconName } from "@/lib/design/icons";

export type MetricCardAccent =
  | "primary"
  | "turquoise"
  | "amber"
  | "info"
  | "success"
  | "error";

const ACCENT_ICON_CLASSES: Record<MetricCardAccent, string> = {
  primary:
    "bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary",
  turquoise:
    "bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]",
  amber:
    "bg-[color-mix(in_srgb,var(--aurora-amber)_16%,transparent)] text-[#9F5504] dark:text-[#FFB454]",
  info: "bg-[color-mix(in_srgb,var(--aurora-info)_14%,transparent)] text-[#1267A8] dark:text-[#38A9F5]",
  success:
    "bg-[color-mix(in_srgb,var(--aurora-success)_14%,transparent)] text-[#0E7A56] dark:text-[#32D6A2]",
  error:
    "bg-[color-mix(in_srgb,var(--aurora-error)_14%,transparent)] text-[#B83248] dark:text-[#FF7185]",
};

export interface MetricCardProps {
  title: string;
  value: number | string;
  animateValue?: boolean;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  description?: string;
  icon?: AppIconName;
  accent?: MetricCardAccent;
  deltaPct?: number | null;
  deltaLabel?: string;
  sparkline?: ReactNode;
  footer?: ReactNode;
  spotlight?: boolean;
  className?: string;
}

export function MetricCard({
  title,
  value,
  animateValue = true,
  decimals,
  prefix = "",
  suffix = "",
  description,
  icon,
  accent = "primary",
  deltaPct,
  deltaLabel,
  sparkline,
  footer,
  spotlight = true,
  className,
}: MetricCardProps) {
  const hasDelta = typeof deltaPct === "number" && Number.isFinite(deltaPct);
  const isPositive = hasDelta && deltaPct > 0;
  const isNegative = hasDelta && deltaPct < 0;

  const formattedDelta = hasDelta
    ? `${isPositive ? "+" : ""}${new Intl.NumberFormat("es-AR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(deltaPct)}%`
    : null;

  const content = (
    <div className="flex h-full flex-col justify-between gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-muted-foreground">{title}</p>
        {icon ? (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg",
              ACCENT_ICON_CLASSES[accent]
            )}
          >
            <AppIcon name={icon} size="sm" />
          </span>
        ) : null}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="font-display text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
            {typeof value === "number" && animateValue ? (
              <CountUp
                to={value}
                decimals={decimals}
                prefix={prefix}
                suffix={suffix}
              />
            ) : (
              <span>
                {prefix}
                {typeof value === "number"
                  ? new Intl.NumberFormat("es-AR", {
                      minimumFractionDigits: decimals ?? 0,
                      maximumFractionDigits: decimals ?? 0,
                    }).format(value)
                  : value}
                {suffix}
              </span>
            )}
          </div>

          {hasDelta || description ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {hasDelta && formattedDelta ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums",
                    isPositive
                      ? "bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]"
                      : isNegative
                        ? "bg-[color-mix(in_srgb,var(--aurora-error)_14%,transparent)] text-[#B83248] dark:text-[#FF7185]"
                        : "bg-secondary text-muted-foreground"
                  )}
                >
                  {isPositive ? (
                    <AppIcon name="trendUp" size="xs" />
                  ) : isNegative ? (
                    <AppIcon name="trendDown" size="xs" />
                  ) : null}
                  <span>{formattedDelta}</span>
                </span>
              ) : null}

              {deltaLabel ? (
                <span className="text-xs text-muted-foreground">
                  {deltaLabel}
                </span>
              ) : null}

              {description ? (
                <p className="text-xs text-muted-foreground">{description}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        {sparkline ? (
          <div className="w-24 shrink-0 self-end">{sparkline}</div>
        ) : null}
      </div>

      {footer ? (
        <div className="border-t border-border/80 pt-2.5 text-xs text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </div>
  );

  if (!spotlight) {
    return (
      <div
        className={cn(
          "rounded-xl border border-border bg-card shadow-[var(--aurora-shadow-xs)]",
          className
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <SpotlightSurface
      className={cn("shadow-[var(--aurora-shadow-xs)]", className)}
    >
      {content}
    </SpotlightSurface>
  );
}
