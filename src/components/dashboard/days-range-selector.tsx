"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DateRangeSelector } from "@/components/aurora/date-range-selector";
import { DASHBOARD_DAYS_OPTIONS } from "@/modules/core/constants";
import type { DashboardDaysRange } from "@/modules/core/types";

interface DaysRangeSelectorProps {
  currentDays: DashboardDaysRange;
}

export function DaysRangeSelector({ currentDays }: DaysRangeSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  function selectDays(days: DashboardDaysRange) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("days", String(days));
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  return (
    <DateRangeSelector
      value={currentDays}
      options={DASHBOARD_DAYS_OPTIONS}
      disabled={isPending}
      ariaLabel="Rango de días"
      onChange={selectDays}
    />
  );
}
