"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppIconName } from "@/lib/design/icons";
import { formatIntegerAR } from "@/modules/core/formatters";
import { TAXIYA_TAB_OPTIONS } from "@/modules/taxiya/constants";
import type { TaxiyaTab } from "@/modules/taxiya/types";

const TAB_ICONS: Record<TaxiyaTab, AppIconName> = {
  conductores: "car",
  empresas: "building",
  puntos: "mapPin",
  soporte: "headset",
};

export interface TaxiyaTabsNavProps {
  currentTab: TaxiyaTab;
  badges: {
    conductoresPending: number;
    conductoresTotal: number;
    empresasTotal: number;
    puntosPending: number;
    puntosTotal: number;
    soporteOpen: number;
    soporteEmergency: number;
  };
}

export function TaxiyaTabsNav({ currentTab, badges }: TaxiyaTabsNavProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  function selectTab(nextTab: TaxiyaTab) {
    if (nextTab === currentTab) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", nextTab);
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    });
  }

  function getBadgeInfo(tab: TaxiyaTab): {
    count: number;
    tone: "default" | "warning" | "error";
    title: string;
  } {
    if (tab === "conductores") {
      return badges.conductoresPending > 0
        ? {
            count: badges.conductoresPending,
            tone: "warning",
            title: "Legajos pendientes",
          }
        : {
            count: badges.conductoresTotal,
            tone: "default",
            title: "Total de conductores",
          };
    }
    if (tab === "empresas") {
      return {
        count: badges.empresasTotal,
        tone: "default",
        title: "Empresas registradas",
      };
    }
    if (tab === "puntos") {
      return badges.puntosPending > 0
        ? {
            count: badges.puntosPending,
            tone: "warning",
            title: "Puntos públicos pendientes",
          }
        : {
            count: badges.puntosTotal,
            tone: "default",
            title: "Total de puntos de referencia",
          };
    }
    if (badges.soporteEmergency > 0) {
      return {
        count: badges.soporteOpen,
        tone: "error",
        title: `${badges.soporteEmergency} emergencia(s) abierta(s)`,
      };
    }
    return badges.soporteOpen > 0
      ? {
          count: badges.soporteOpen,
          tone: "warning",
          title: "Tickets abiertos",
        }
      : {
          count: 0,
          tone: "default",
          title: "Sin tickets abiertos",
        };
  }

  return (
    <div
      role="tablist"
      aria-label="Secciones operativas de TaxiYa"
      className="inline-flex w-full flex-wrap items-center gap-1 rounded-xl border border-border bg-secondary/75 p-1 lg:w-auto"
    >
      {TAXIYA_TAB_OPTIONS.map((tab) => {
        const isActive = tab.value === currentTab;
        const badge = getBadgeInfo(tab.value);
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={isPending}
            onClick={() => selectTab(tab.value)}
            className={cn(
              "inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap transition-all duration-[var(--duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex-initial",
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
              title={badge.title}
              className={cn(
                "rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums",
                badge.tone === "error"
                  ? "bg-[color-mix(in_srgb,var(--aurora-error)_16%,transparent)] text-[#B83248] dark:text-[#FF8A9B]"
                  : badge.tone === "warning"
                    ? "bg-[color-mix(in_srgb,var(--aurora-warning)_18%,transparent)] text-[#9E5B08] dark:text-[#FFC06B]"
                    : isActive
                      ? "bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary"
                      : "bg-background/70 text-muted-foreground"
              )}
            >
              {formatIntegerAR(badge.count)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
