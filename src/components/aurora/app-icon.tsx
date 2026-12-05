import { cn } from "cn";
import { APP_ICONS, type AppIconName } from "@/lib/design/icons";

export type AppIconSize = "xs" | "sm" | "md" | "lg" | "xl";

const ICON_SIZE_CLASSES: Record<AppIconSize, string> = {
  xs: "size-3 text-[12px]",
  sm: "size-3.5 text-[14px]",
  md: "size-4 text-[16px]",
  lg: "size-5 text-[20px]",
  xl: "size-6 text-[24px]",
};

export interface AppIconProps {
  name: AppIconName;
  size?: AppIconSize;
  className?: string;
  label?: string;
}

export function AppIcon({
  name,
  size = "md",
  className,
  label,
}: AppIconProps) {
  const iconClass = APP_ICONS[name];
  const accessibleLabel = label?.trim();

  return (
    <i
      className={cn(
        iconClass,
        "inline-flex shrink-0 items-center justify-center leading-none not-italic align-middle",
        ICON_SIZE_CLASSES[size],
        className
      )}
      aria-hidden={accessibleLabel ? undefined : true}
      role={accessibleLabel ? "img" : undefined}
      aria-label={accessibleLabel || undefined}
    />
  );
}
