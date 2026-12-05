"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { ADS_TAB_OPTIONS } from "@/modules/core/ads-constants";
import type { AdsTab } from "@/modules/core/ads-types";

interface AdsTabsNavProps {
  currentTab: AdsTab;
  counts: {
    campanas: number;
    anunciantes: number;
    paquetes: number;
  };
}

export function AdsTabsNav({ currentTab, counts }: AdsTabsNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function selectTab(nextTab: AdsTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    if (nextTab !== "campanas") {
      params.delete("expiring");
    }
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <div
      role="tablist"
      aria-label="Secciones de publicidad"
      className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card p-1"
    >
      {ADS_TAB_OPTIONS.map((tab) => {
        const isActive = tab.value === currentTab;
        const count = counts[tab.value];
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => selectTab(tab.value)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums",
                isActive
                  ? "bg-primary-foreground/15 text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
