"use client";

import * as React from "react";
import Link from "next/link";
import { signOutAction } from "@/app/login/actions";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { ErrorState } from "@/components/aurora/error-state";
import { IconButton } from "@/components/aurora/icon-button";
import { AuroraTooltip } from "@/components/aurora/tooltip";
import { AdminDrawer } from "@/components/layout/admin-drawer";
import { AppScopeSelector } from "@/components/layout/app-scope-selector";
import { ThemeToggle } from "@/components/theme-toggle";
import type { AppSelectorOption } from "@/modules/core/types";

function computeInitials(
  fullName: string | null,
  email: string | null
): string {
  const source = fullName?.trim() || email?.split("@")[0]?.trim() || "SA";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export interface AdminShellProps {
  userEmail: string | null;
  userName?: string | null;
  apps: AppSelectorOption[];
  appsLoadError: string | null;
  recentSyncErrorsCount?: number | null;
  children: React.ReactNode;
}

export function AdminShell({
  userEmail,
  userName = null,
  apps,
  appsLoadError,
  recentSyncErrorsCount = null,
  children,
}: AdminShellProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const hamburgerRef = React.useRef<HTMLButtonElement | null>(null);

  const displayName = userName || userEmail || "Cuenta administrativa";
  const initials = computeInitials(userName, userEmail);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-foreground">
      <AdminDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        apps={apps}
        recentSyncErrorsCount={recentSyncErrorsCount}
        returnFocusRef={hamburgerRef}
      />

      {/* Barra superior global (sin sidebar fija en ningún breakpoint) */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="flex h-15 w-full items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          {/* Izquierda: hamburger + marca compacta + selector de aplicación */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <IconButton
              ref={hamburgerRef}
              icon="menu"
              variant="secondary"
              size="md"
              label="Abrir menú"
              tooltip="Abrir menú"
              active={drawerOpen}
              aria-expanded={drawerOpen}
              aria-haspopup="dialog"
              onClick={() => setDrawerOpen(true)}
            />

            <Link
              href="/"
              className="hidden items-center gap-2.5 rounded-xl px-1.5 py-1 transition-colors hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#6657F5] text-white shadow-[0_3px_10px_-3px_rgba(102,87,245,0.5)] dark:bg-[#8B7CFF]">
                <AppIcon name="shieldCheck" size="sm" />
              </span>
              <span className="font-display text-sm font-extrabold tracking-tight text-foreground">
                Platform Admin
              </span>
            </Link>

            <span
              aria-hidden="true"
              className="hidden h-5 w-px shrink-0 bg-border md:block"
            />

            <React.Suspense
              fallback={
                <div className="h-9 w-40 rounded-[10px] bg-secondary sm:w-56 motion-safe:animate-pulse" />
              }
            >
              <AppScopeSelector apps={apps} />
            </React.Suspense>
          </div>

          {/* Derecha: cuenta superadmin + tema + cerrar sesión */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <AuroraTooltip
              content={
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">{displayName}</p>
                  {userName && userEmail ? (
                    <p className="text-[11px] text-muted-foreground">
                      {userEmail}
                    </p>
                  ) : null}
                  <p className="text-[11px] text-primary">Superadmin</p>
                </div>
              }
              side="bottom"
              align="end"
            >
              <div
                tabIndex={0}
                aria-label={`Cuenta ${displayName}, rol Superadmin`}
                className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-secondary/55 px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2.5"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-primary)_16%,transparent)] font-display text-xs font-bold text-primary">
                  {initials}
                </span>
                <div className="hidden min-w-0 lg:block">
                  <p className="max-w-44 truncate text-xs font-semibold leading-tight text-foreground">
                    {displayName}
                  </p>
                  <p className="text-[11px] leading-tight font-medium text-primary">
                    Superadmin
                  </p>
                </div>
              </div>
            </AuroraTooltip>

            <ThemeToggle />

            <form action={signOutAction} className="flex items-center">
              <AuroraButton
                type="submit"
                variant="secondary"
                size="sm"
                leftIcon="logout"
                className="hidden h-9 sm:inline-flex"
              >
                Cerrar sesión
              </AuroraButton>
              <IconButton
                type="submit"
                icon="logout"
                variant="secondary"
                size="md"
                label="Cerrar sesión"
                tooltip="Cerrar sesión"
                className="sm:hidden"
              />
            </form>
          </div>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {appsLoadError ? (
          <div className="mx-auto mb-5 w-full max-w-6xl">
            <ErrorState
              compact
              title="No se pudo cargar el selector de aplicaciones"
              description={appsLoadError}
            />
          </div>
        ) : null}
        {children}
      </main>
    </div>
  );
}
