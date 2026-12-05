"use client";

import type { InputHTMLAttributes } from "react";
import { useEffect, useRef } from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  onDebouncedChange?: (value: string) => void;
  debounceMs?: number;
  isLoading?: boolean;
  clearLabel?: string;
  containerClassName?: string;
}

export function SearchInput({
  value,
  onChange,
  onDebouncedChange,
  debounceMs = 300,
  isLoading = false,
  clearLabel = "Limpiar búsqueda",
  placeholder = "Buscar...",
  disabled = false,
  className,
  containerClassName,
  ...props
}: SearchInputProps) {
  const didMountRef = useRef(false);
  const callbackRef = useRef(onDebouncedChange);

  useEffect(() => {
    callbackRef.current = onDebouncedChange;
  }, [onDebouncedChange]);

  useEffect(() => {
    if (!callbackRef.current) {
      return;
    }

    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    const timer = setTimeout(() => {
      callbackRef.current?.(value);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [debounceMs, value]);

  return (
    <div className={cn("relative flex items-center", containerClassName)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 inline-flex items-center text-muted-foreground"
      >
        <AppIcon
          name={isLoading ? "spinner" : "search"}
          size="sm"
          className={cn(isLoading && "text-primary motion-safe:animate-spin")}
        />
      </span>

      <input
        type="search"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          "h-9 w-full rounded-[10px] border border-border bg-card pr-8 pl-9 text-sm text-foreground placeholder:text-muted-foreground shadow-[var(--aurora-shadow-xs)] transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-search-cancel-button]:hidden",
          className
        )}
        {...props}
      />

      {value.length > 0 && !disabled ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            onChange("");
            callbackRef.current?.("");
          }}
          className="absolute right-2 inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AppIcon name="close" size="xs" />
        </button>
      ) : null}
    </div>
  );
}
