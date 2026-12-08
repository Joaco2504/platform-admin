"use client";

import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraTooltip } from "@/components/aurora/tooltip";
import type { AppIconName } from "@/lib/design/icons";

export type IconButtonSize = "sm" | "md" | "lg";
export type IconButtonVariant = "ghost" | "secondary" | "primary" | "danger";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: AppIconName;
  label: string;
  tooltip?: string;
  tooltipSide?: "top" | "bottom" | "left" | "right";
  size?: IconButtonSize;
  variant?: IconButtonVariant;
  loading?: boolean;
  active?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: "size-8 rounded-lg",
  md: "size-9 rounded-[10px]",
  lg: "size-10 rounded-xl",
};

const ICON_SIZE_MAP = {
  sm: "sm",
  md: "md",
  lg: "md",
} as const;

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  ghost:
    "border border-transparent bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground",
  secondary:
    "border border-border bg-secondary text-foreground hover:border-primary/35 hover:bg-[color-mix(in_srgb,var(--aurora-primary)_8%,var(--aurora-surface-secondary))]",
  primary:
    "border border-transparent bg-primary text-primary-foreground shadow-[var(--aurora-shadow-xs)] hover:bg-[color-mix(in_srgb,var(--primary)_88%,black)] dark:hover:bg-[color-mix(in_srgb,var(--primary)_88%,white)]",
  danger:
    "border border-transparent bg-transparent text-[var(--aurora-error)] hover:bg-[color-mix(in_srgb,var(--aurora-error)_12%,transparent)]",
};

export function IconButton({
  icon,
  label,
  tooltip,
  tooltipSide = "bottom",
  size = "md",
  variant = "ghost",
  loading = false,
  active = false,
  disabled = false,
  type = "button",
  className,
  ref,
  ...props
}: IconButtonProps) {
  const isDisabled = disabled || loading;

  const buttonNode = (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-busy={loading || undefined}
      aria-pressed={active || undefined}
      disabled={isDisabled}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center transition-[background-color,border-color,color,box-shadow,filter,transform] duration-[var(--duration-fast)] ease-[var(--ease-aurora)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:scale-[0.96] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        active &&
          variant !== "primary" &&
          "border-primary/35 bg-[color-mix(in_srgb,var(--aurora-primary)_12%,transparent)] text-primary",
        className
      )}
      {...props}
    >
      <AppIcon
        name={loading ? "spinner" : icon}
        size={ICON_SIZE_MAP[size]}
        className={cn(loading && "motion-safe:animate-spin")}
      />
    </button>
  );

  if (tooltip && !isDisabled) {
    return (
      <AuroraTooltip content={tooltip} side={tooltipSide}>
        {buttonNode}
      </AuroraTooltip>
    );
  }

  return buttonNode;
}
