"use client";

import type { CSSProperties, HTMLAttributes, PointerEvent } from "react";
import { useRef } from "react";
import { cn } from "cn";
import { usePrefersReducedMotion } from "@/components/aurora/motion/use-reduced-motion";

export interface SpotlightSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  spotlightSize?: number;
  intensity?: "subtle" | "medium";
  disabled?: boolean;
}

export function SpotlightSurface({
  children,
  className,
  style,
  spotlightSize = 280,
  intensity = "subtle",
  disabled = false,
  onPointerMove,
  ...props
}: SpotlightSurfaceProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const active = !disabled && !prefersReducedMotion;

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    onPointerMove?.(event);

    if (!active || event.pointerType === "touch") {
      return;
    }

    const node = surfaceRef.current;
    if (!node) {
      return;
    }

    const rect = node.getBoundingClientRect();
    node.style.setProperty("--spotlight-x", `${event.clientX - rect.left}px`);
    node.style.setProperty("--spotlight-y", `${event.clientY - rect.top}px`);
  }

  const surfaceStyle = {
    ...style,
    "--spotlight-size": `${spotlightSize}px`,
  } as CSSProperties;

  const alphaPercent = intensity === "medium" ? "15%" : "10%";

  return (
    <div
      ref={surfaceRef}
      onPointerMove={handlePointerMove}
      style={surfaceStyle}
      className={cn(
        "group/spotlight relative overflow-hidden rounded-xl border border-border bg-card transition-colors duration-200",
        active && "hover:border-primary/35",
        className
      )}
      {...props}
    >
      {active ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/spotlight:opacity-100"
          style={{
            background: `radial-gradient(var(--spotlight-size, 280px) circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), color-mix(in srgb, var(--aurora-primary) ${alphaPercent}, transparent), transparent 72%)`,
          }}
        />
      ) : null}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
