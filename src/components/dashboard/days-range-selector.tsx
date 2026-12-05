"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { DASHBOARD_DAYS_OPTIONS } from "@/modules/core/constants";
import type { DashboardDaysRange } from "@/modules/core/types";

interface DaysRangeSelectorProps {
  currentDays: DashboardDaysRange;
}

export function DaysRangeSelector({ currentDays }: DaysRangeSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function selectDays(days: DashboardDaysRange) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("days", String(days));
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div
      role="group"
      aria-label="Rango de días"
      className="inline-flex items-center rounded-lg border border-border bg-card p-0.5"
    >
      {DASHBOARD_DAYS_OPTIONS.map((option) => {
        const isActive = option.value === currentDays;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => selectDays(option.value)}
            aria-pressed={isActive}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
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
