"use client";

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppIconName } from "@/lib/design/icons";

export type AuroraButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "danger";

export type AuroraButtonSize = "sm" | "md" | "lg";
export type AuroraButtonState = "idle" | "loading" | "success";

export interface AuroraButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AuroraButtonVariant;
  size?: AuroraButtonSize;
  loading?: boolean;
  state?: AuroraButtonState;
  loadingText?: string;
  successText?: string;
  leftIcon?: AppIconName;
  rightIcon?: AppIconName;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<AuroraButtonVariant, string> = {
  primary:
    "border border-transparent bg-[#6657F5] text-white shadow-[0_2px_10px_-2px_rgba(102,87,245,0.45)] hover:brightness-110 dark:bg-[#8B7CFF] dark:text-white dark:shadow-[0_2px_12px_-2px_rgba(139,124,255,0.4)]",
  secondary:
    "border border-border bg-secondary text-foreground shadow-[var(--aurora-shadow-xs)] hover:border-primary/35 hover:bg-[color-mix(in_srgb,var(--aurora-primary)_8%,var(--aurora-surface-secondary))]",
  tertiary:
    "border border-transparent bg-transparent text-foreground hover:bg-secondary/85",
  danger:
    "border border-transparent bg-[#E65C70] text-white shadow-[0_2px_10px_-2px_rgba(230,92,112,0.38)] hover:brightness-105 dark:bg-[#FF7185] dark:text-[#0B1020]",
};

const SUCCESS_CLASSES =
  "border border-transparent bg-[#20B987] text-white shadow-[0_2px_10px_-2px_rgba(32,185,135,0.35)] dark:bg-[#32D6A2] dark:text-[#0B1020]";

const SIZE_CLASSES: Record<AuroraButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-3 text-xs",
  md: "h-9 gap-2 rounded-[10px] px-4 text-sm",
  lg: "h-11 gap-2 rounded-xl px-5 text-sm",
};

export function AuroraButton({
  variant = "primary",
  size = "md",
  loading = false,
  state,
  loadingText,
  successText,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled = false,
  type = "button",
  className,
  children,
  ref,
  ...props
}: AuroraButtonProps) {
  const effectiveState: AuroraButtonState = loading
    ? "loading"
    : (state ?? "idle");
  const isLoading = effectiveState === "loading";
  const isSuccess = effectiveState === "success";
  const isDisabled = disabled || isLoading;
  const iconSize = size === "sm" ? "xs" : "sm";

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      data-state={effectiveState}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center font-sans font-semibold whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow,filter,transform] duration-[var(--duration-fast)] ease-[var(--ease-aurora)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        SIZE_CLASSES[size],
        isSuccess ? SUCCESS_CLASSES : VARIANT_CLASSES[variant],
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {isLoading ? (
        <span className="inline-flex items-center justify-center gap-2">
          <AppIcon
            name="spinner"
            size={iconSize}
            className="motion-safe:animate-spin"
          />
          <span>{loadingText ?? children}</span>
        </span>
      ) : isSuccess ? (
        <span className="inline-flex items-center justify-center gap-2">
          <AppIcon name="checkCircle" size={iconSize} />
          <span>{successText ?? children}</span>
        </span>
      ) : (
        <>
          {leftIcon ? <AppIcon name={leftIcon} size={iconSize} /> : null}
          {children ? <span>{children}</span> : null}
          {rightIcon ? <AppIcon name={rightIcon} size={iconSize} /> : null}
        </>
      )}
    </button>
  );
}
