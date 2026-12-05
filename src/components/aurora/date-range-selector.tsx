"use client";

import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";

export interface DateRangeOption<TValue extends string | number = number> {
  value: TValue;
  label: string;
}

export const DEFAULT_DATE_RANGE_OPTIONS: DateRangeOption<number>[] = [
  { value: 7, label: "7 días" },
  { value: 14, label: "14 días" },
  { value: 30, label: "30 días" },
];

export interface DateRangeSelectorProps<TValue extends string | number = number> {
  value: TValue;
  onChange: (value: TValue) => void;
  options?: DateRangeOption<TValue>[];
  showIcon?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function DateRangeSelector<TValue extends string | number = number>({
  value,
  onChange,
  options,
  showIcon = true,
  ariaLabel = "Seleccionar rango de fechas",
  disabled = false,
  className,
}: DateRangeSelectorProps<TValue>) {
  const resolvedOptions = (options ??
    DEFAULT_DATE_RANGE_OPTIONS) as DateRangeOption<TValue>[];

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-[10px] border border-border bg-secondary/75 p-1",
        disabled && "opacity-60",
        className
      )}
    >
      {showIcon ? (
        <span
          aria-hidden="true"
          className="hidden items-center px-1.5 text-muted-foreground sm:inline-flex"
        >
          <AppIcon name="calendar" size="xs" />
        </span>
      ) : null}

      {resolvedOptions.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={isActive}
            disabled={disabled}
            onClick={() => {
              if (!isActive) {
                onChange(option.value);
              }
            }}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-all duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed",
              isActive
                ? "bg-card text-foreground shadow-[var(--aurora-shadow-xs)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
