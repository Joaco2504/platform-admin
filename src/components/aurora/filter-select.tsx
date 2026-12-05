"use client";

import { useId } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { IconButton } from "@/components/aurora/icon-button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppIconName } from "@/lib/design/icons";

export interface FilterSelectOption {
  value: string;
  label: string;
  icon?: AppIconName;
  badge?: string;
  disabled?: boolean;
}

export interface FilterSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: FilterSelectOption[];
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  icon?: AppIconName;
  resetValue?: string;
  showReset?: boolean;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
}

export function FilterSelect({
  value,
  onValueChange,
  options,
  label,
  ariaLabel,
  placeholder = "Seleccionar opción",
  icon,
  resetValue = "all",
  showReset = false,
  disabled = false,
  className,
  triggerClassName,
}: FilterSelectProps) {
  const selectId = useId();
  const currentOption = options.find((option) => option.value === value);
  const canReset = showReset && !disabled && value !== resetValue;

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      {label ? (
        <label
          htmlFor={selectId}
          className="text-xs font-medium text-muted-foreground whitespace-nowrap"
        >
          {label}
        </label>
      ) : null}

      <Select
        value={value}
        disabled={disabled}
        onValueChange={(nextValue) => {
          if (typeof nextValue === "string") {
            onValueChange(nextValue);
          }
        }}
      >
        <SelectTrigger
          id={selectId}
          aria-label={ariaLabel ?? label ?? placeholder}
          className={cn(
            "h-9 min-w-40 rounded-[10px] border-border bg-card text-sm text-foreground shadow-[var(--aurora-shadow-xs)] hover:border-primary/35",
            triggerClassName
          )}
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            {currentOption?.icon || icon ? (
              <AppIcon
                name={currentOption?.icon ?? icon ?? "filter"}
                size="sm"
                className="text-muted-foreground"
              />
            ) : null}
            <SelectValue placeholder={placeholder}>
              {currentOption?.label ?? placeholder}
            </SelectValue>
          </span>
        </SelectTrigger>

        <SelectContent
          align="start"
          className="rounded-xl border border-border bg-popover p-1 shadow-[var(--aurora-shadow-md)]"
        >
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className="rounded-lg text-sm"
            >
              <span className="flex w-full items-center gap-2">
                {option.icon ? (
                  <AppIcon
                    name={option.icon}
                    size="xs"
                    className="text-muted-foreground"
                  />
                ) : null}
                <span className="truncate">{option.label}</span>
                {option.badge ? (
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">
                    {option.badge}
                  </span>
                ) : null}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {canReset ? (
        <IconButton
          icon="close"
          size="sm"
          variant="ghost"
          label="Restablecer filtro"
          tooltip="Restablecer filtro"
          onClick={() => onValueChange(resetValue)}
        />
      ) : null}
    </div>
  );
}
