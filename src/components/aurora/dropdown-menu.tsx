"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppIconName } from "@/lib/design/icons";

export const AuroraDropdownMenu = DropdownMenu;
export const AuroraDropdownTrigger = DropdownMenuTrigger;
export const AuroraDropdownGroup = DropdownMenuGroup;

export function AuroraDropdownContent({
  className,
  align = "end",
  sideOffset = 6,
  ...props
}: ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenuContent
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "min-w-44 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-[var(--aurora-shadow-md)] ring-0",
        className
      )}
      {...props}
    />
  );
}

export function AuroraDropdownLabel({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuLabel>) {
  return (
    <DropdownMenuLabel
      className={cn(
        "px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export interface AuroraDropdownItemProps
  extends Omit<ComponentProps<typeof DropdownMenuItem>, "variant"> {
  icon?: AppIconName;
  variant?: "default" | "danger";
  children: ReactNode;
}

export function AuroraDropdownItem({
  icon,
  variant = "default",
  className,
  children,
  ...props
}: AuroraDropdownItemProps) {
  return (
    <DropdownMenuItem
      variant={variant === "danger" ? "destructive" : "default"}
      className={cn(
        "cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
        variant === "danger" &&
          "text-[var(--aurora-error)] focus:bg-[color-mix(in_srgb,var(--aurora-error)_12%,transparent)] focus:text-[var(--aurora-error)]",
        className
      )}
      {...props}
    >
      {icon ? (
        <AppIcon
          name={icon}
          size="sm"
          className={cn(
            variant === "danger"
              ? "text-[var(--aurora-error)]"
              : "text-muted-foreground"
          )}
        />
      ) : null}
      <span className="truncate">{children}</span>
    </DropdownMenuItem>
  );
}

export function AuroraDropdownSeparator({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuSeparator>) {
  return (
    <DropdownMenuSeparator
      className={cn("-mx-1.5 my-1.5 bg-border", className)}
      {...props}
    />
  );
}
