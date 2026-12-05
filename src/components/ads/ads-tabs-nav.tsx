"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppIconName } from "@/lib/design/icons";
import { ADS_TAB_OPTIONS } from "@/modules/core/ads-constants";
import type { AdsTab } from "@/modules/core/ads-types";
import { formatIntegerAR } from "@/modules/core/formatters";

const TAB_ICONS: Record<AdsTab, AppIconName> = {
  campanas: "megaphone",
  anunciantes: "users",
  paquetes: "package",
};

export interface AdsTabsNavProps {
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
  const [isPending, startTransition] = React.useTransition();

  function selectTab(nextTab: AdsTab) {
    if (nextTab === currentTab) {
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    if (nextTab !== "campanas") {
      params.delete("expiring");
    }
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  return (
    <div
      role="tablist"
      aria-label="Secciones de publicidad"
      className="inline-flex w-full flex-wrap items-center gap-1 rounded-xl border border-border bg-secondary/75 p-1 sm:w-auto"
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
            disabled={isPending}
            onClick={() => selectTab(tab.value)}
            className={cn(
              "inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-all duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-initial",
              isActive
                ? "bg-card text-foreground shadow-[var(--aurora-shadow-xs)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <AppIcon
              name={TAB_ICONS[tab.value]}
              size="sm"
              className={isActive ? "text-primary" : "text-muted-foreground"}
            />
            <span>{tab.label}</span>
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums",
                isActive
                  ? "bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary"
                  : "bg-background/70 text-muted-foreground"
              )}
            >
              {formatIntegerAR(count)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
