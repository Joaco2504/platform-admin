"use client";

import type { HTMLAttributes } from "react";
import { cn } from "cn";

export interface SpotlightSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  spotlightSize?: number;
  intensity?: "subtle" | "medium";
  disabled?: boolean;
}

export function SpotlightSurface({
  children,
  className,
  spotlightSize,
  intensity,
  disabled = false,
  ...props
}: SpotlightSurfaceProps) {
  void spotlightSize;
  void intensity;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-card transition-colors duration-200",
        !disabled && "hover:border-foreground/20",
        className
      )}
      {...props}
    >
      <div className="relative h-full">{children}</div>
    </div>
  );
}
