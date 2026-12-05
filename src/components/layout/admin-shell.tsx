"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  AppWindow,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "cn";
import { signOutAction } from "@/app/login/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppScopeSelector } from "@/components/layout/app-scope-selector";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  SIDEBAR_NAV_ITEMS,
  type SidebarNavItem,
} from "@/modules/core/constants";
import type { AppSelectorOption } from "@/modules/core/types";

const NAV_ICONS: Record<
  SidebarNavItem["iconName"],
  React.ComponentType<{ className?: string }>
> = {
  "layout-dashboard": LayoutDashboard,
  "app-window": AppWindow,
  users: Users,
  megaphone: Megaphone,
  "map-pin": MapPin,
  "alert-triangle": AlertTriangle,
};

interface SidebarNavListProps {
  onNavigate?: () => void;
}

function SidebarNavList({ onNavigate }: SidebarNavListProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const appParam = searchParams.get("app");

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
      {SIDEBAR_NAV_ITEMS.map((item) => {
        const Icon = NAV_ICONS[item.iconName];
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={buildHref(item.href)}
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
              isActive
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              />
              <span className="truncate">{item.label}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

interface AdminShellProps {
  userEmail: string | null;
  apps: AppSelectorOption[];
  appsLoadError: string | null;
  children: React.ReactNode;
}

export function AdminShell({
  userEmail,
  apps,
  appsLoadError,
  children,
}: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Barra lateral fija en escritorio */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight">
              Platform Admin
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Panel maestro
            </p>
          </div>
        </div>

        <React.Suspense
          fallback={
            <div className="p-3 text-xs text-muted-foreground">
              Cargando menú...
            </div>
          }
        >
          <SidebarNavList />
        </React.Suspense>

        <div className="border-t border-sidebar-border p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Esquema core</p>
          <p className="mt-0.5 tabular-nums">
            {apps.length}{" "}
            {apps.length === 1
              ? "aplicación registrada"
              : "aplicaciones registradas"}
          </p>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="md:hidden"
                    aria-label="Abrir menú"
                  />
                }
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="border-b border-border px-4 py-3">
                  <SheetTitle className="flex items-center gap-2 text-sm font-semibold">
                    <ShieldCheck
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>Platform Admin</span>
                  </SheetTitle>
                </SheetHeader>
                <React.Suspense fallback={null}>
                  <SidebarNavList onNavigate={() => setMobileOpen(false)} />
                </React.Suspense>
              </SheetContent>
            </Sheet>

            <React.Suspense
              fallback={<div className="h-8 w-48 rounded-lg bg-muted" />}
            >
              <AppScopeSelector apps={apps} />
            </React.Suspense>
          </div>

          <div className="flex items-center gap-2">
            {userEmail ? (
              <span className="hidden max-w-48 truncate text-xs text-muted-foreground lg:inline">
                {userEmail}
              </span>
            ) : null}

            <Separator orientation="vertical" className="hidden h-5 lg:block" />

            <ThemeToggle />

            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Cerrar sesión</span>
              </Button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {appsLoadError ? (
            <div className="mx-auto mb-4 w-full max-w-6xl">
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>No se pudo cargar el selector de aplicaciones</AlertTitle>
                <AlertDescription>{appsLoadError}</AlertDescription>
              </Alert>
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
