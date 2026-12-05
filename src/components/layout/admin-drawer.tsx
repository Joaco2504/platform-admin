"use client";

import type { RefObject } from "react";
import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { Drawer } from "@/components/aurora/drawer";
import type { AppIconName } from "@/lib/design/icons";
import type { AppSelectorOption } from "@/modules/core/types";

interface DrawerNavItem {
  href: string;
  label: string;
  icon: AppIconName;
  showSyncBadge?: boolean;
}

const DRAWER_NAV_ITEMS: DrawerNavItem[] = [
  { href: "/", label: "Resumen", icon: "dashboard" },
  { href: "/aplicaciones", label: "Aplicaciones", icon: "apps" },
  { href: "/usuarios", label: "Usuarios", icon: "users" },
  { href: "/publicidad", label: "Publicidad", icon: "ads" },
  { href: "/notificaciones", label: "Notificaciones", icon: "bell" },
  { href: "/localidades", label: "Localidades", icon: "localities" },
  {
    href: "/errores-sincronizacion",
    label: "Errores de sincronización",
    icon: "syncErrors",
    showSyncBadge: true,
  },
];

const DRAWER_MODULE_ITEMS: DrawerNavItem[] = [
  { href: "/taxiya", label: "TaxiYa", icon: "taxi" },
  { href: "/karrito", label: "Karrito", icon: "shoppingCart" },
];

interface DrawerNavListProps {
  recentSyncErrorsCount: number | null;
  onNavigate: () => void;
}

function DrawerNavList({
  recentSyncErrorsCount,
  onNavigate,
}: DrawerNavListProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const appParam = searchParams.get("app")?.trim();

  function buildHref(baseHref: string): string {
    if (!appParam || appParam === "all") {
      return baseHref;
    }
    return `${baseHref}?app=${encodeURIComponent(appParam)}`;
  }

  return (
    <nav
      aria-label="Navegación principal"
      className="flex flex-1 flex-col gap-1 p-3"
    >
      <div className="flex flex-col gap-1">
        {DRAWER_NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const hasSyncBadge =
            item.showSyncBadge &&
            typeof recentSyncErrorsCount === "number" &&
            recentSyncErrorsCount > 0;

          return (
            <Link
              key={item.href}
              href={buildHref(item.href)}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] font-semibold text-primary"
                  : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <span className="flex min-w-0 items-center gap-3">
                <AppIcon
                  name={item.icon}
                  size="md"
                  className={cn(
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground group-hover:text-foreground"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {hasSyncBadge ? (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--aurora-error)_16%,transparent)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#B83248] tabular-nums dark:text-[#FF8A9B]">
                  {recentSyncErrorsCount > 99 ? "99+" : recentSyncErrorsCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      <div className="mt-3 border-t border-border/80 pt-3">
        <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Módulos
        </p>
        <div className="flex flex-col gap-1">
          {DRAWER_MODULE_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] font-semibold text-primary"
                    : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <AppIcon
                    name={item.icon}
                    size="md"
                    className={cn(
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-foreground"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export interface AdminDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apps: AppSelectorOption[];
  recentSyncErrorsCount: number | null;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}

export function AdminDrawer({
  open,
  onOpenChange,
  apps,
  recentSyncErrorsCount,
  returnFocusRef,
}: AdminDrawerProps) {
  const activeAppsCount = apps.filter((app) => app.status === "active").length;
  const totalAppsCount = apps.length;
  const hasRecentErrors =
    typeof recentSyncErrorsCount === "number" && recentSyncErrorsCount > 0;

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      ariaLabel="Menú de navegación principal"
      returnFocusRef={returnFocusRef}
      headerContent={
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#6657F5] text-white shadow-[0_4px_12px_-3px_rgba(102,87,245,0.5)] dark:bg-[#8B7CFF]">
            <AppIcon name="shieldCheck" size="md" />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-extrabold tracking-tight text-foreground">
              Platform Admin
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Panel maestro
            </p>
          </div>
        </div>
      }
      footer={
        <div className="space-y-3">
          {/* Indicador real de estado del sistema */}
          <div className="space-y-1.5 rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium text-foreground">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    activeAppsCount > 0
                      ? "bg-[var(--aurora-success)]"
                      : "bg-[var(--aurora-warning)]"
                  )}
                />
                <span>Aplicaciones activas</span>
              </span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {activeAppsCount}/{totalAppsCount}
              </span>
            </div>

            {typeof recentSyncErrorsCount === "number" ? (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      hasRecentErrors
                        ? "bg-[var(--aurora-error)]"
                        : "bg-[var(--aurora-success)]"
                    )}
                  />
                  <span>Sincronización (24 h)</span>
                </span>
                <span
                  className={cn(
                    "font-mono font-semibold tabular-nums",
                    hasRecentErrors
                      ? "text-[#B83248] dark:text-[#FF8A9B]"
                      : "text-[#0E7A56] dark:text-[#32D6A2]"
                  )}
                >
                  {hasRecentErrors
                    ? `${recentSyncErrorsCount} ${recentSyncErrorsCount === 1 ? "error" : "errores"}`
                    : "Sin errores"}
                </span>
              </div>
            ) : null}
          </div>

          {/* Atribución obligatoria de licencia gratuita Flaticon */}
          <div className="flex items-center justify-between px-1 text-[11px] text-muted-foreground">
            <a
              href="https://www.flaticon.com/uicons"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground hover:underline underline-offset-3"
            >
              <span>Íconos por Flaticon</span>
              <AppIcon name="externalLink" size="xs" />
            </a>
          </div>
        </div>
      }
    >
      <React.Suspense
        fallback={
          <div className="space-y-2 p-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-10 rounded-xl bg-secondary/75 motion-safe:animate-pulse"
              />
            ))}
          </div>
        }
      >
        <DrawerNavList
          recentSyncErrorsCount={recentSyncErrorsCount}
          onNavigate={() => onOpenChange(false)}
        />
      </React.Suspense>
    </Drawer>
  );
}
