"use client";

import type { ReactElement, ReactNode } from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { cn } from "cn";

export interface AuroraTooltipProviderProps {
  children: ReactNode;
  delay?: number;
}

export function AuroraTooltipProvider({
  children,
  delay = 220,
}: AuroraTooltipProviderProps) {
  return (
    <TooltipPrimitive.Provider delay={delay}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

export interface AuroraTooltipProps {
  content: ReactNode;
  children: ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  disabled?: boolean;
  className?: string;
}

export function AuroraTooltip({
  content,
  children,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  disabled = false,
  className,
}: AuroraTooltipProps) {
  if (disabled || content === null || content === undefined || content === "") {
    return children;
  }

  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={children} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner
          side={side}
          align={align}
          sideOffset={sideOffset}
          className="z-[70] outline-none"
        >
          <TooltipPrimitive.Popup
            className={cn(
              "max-w-xs rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-[var(--aurora-shadow-md)] transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0",
              className
            )}
          >
            {content}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
