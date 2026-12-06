"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { UsersFiltersBar } from "@/components/users/users-filters-bar";
import { UsersMetricsStrip } from "@/components/users/users-metrics-strip";
import { UsersTable } from "@/components/users/users-table";
import {
  parsePositivePage,
  parseUserGlobalFilter,
  parseUserMembershipStatusFilter,
  parseUserTierFilter,
} from "@/modules/core/constants";
import type {
  AppSelectorOption,
  UserGlobalFilter,
  UserMembershipStatusFilter,
  UsersListFilters,
  UsersListResult,
  UserTierFilter,
} from "@/modules/core/types";
import { filterAndPaginateUsers } from "@/modules/core/users-filter";

interface ClientFilterState {
  q: string;
  global: UserGlobalFilter;
  status: UserMembershipStatusFilter;
  tier: UserTierFilter;
  cross: boolean;
  page: number;
}

function buildUsersHref(
  pathname: string,
  appId: string | null,
  state: ClientFilterState
): string {
  const params = new URLSearchParams();
  if (appId) {
    params.set("app", appId);
  }
  const normalizedQ = state.q.trim();
  if (normalizedQ) {
    params.set("q", normalizedQ);
  }
  if (state.global !== "all") {
    params.set("global", state.global);
  }
  if (state.status !== "all") {
    params.set("status", state.status);
  }
  if (state.tier !== "all") {
    params.set("tier", state.tier);
  }
  if (state.cross) {
    params.set("cross", "1");
  }
  if (state.page > 1) {
    params.set("page", String(state.page));
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

interface UsersWorkspaceProps {
  result: UsersListResult;
  filters: UsersListFilters;
  availableApps: AppSelectorOption[];
  currentAdminUserId: string;
  referenceNowMs: number;
}

export function UsersWorkspace({
  result,
  filters,
  availableApps,
  currentAdminUserId,
  referenceNowMs,
}: UsersWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isServerPending, startServerTransition] = React.useTransition();

  const isClientMode =
    result.mode === "client" && Array.isArray(result.allItems);

  // Estado local instantáneo para modo híbrido cliente (<= 1000 perfiles).
  const [clientState, setClientState] = React.useState<ClientFilterState>({
    q: filters.q,
    global: filters.global,
    status: filters.status,
    tier: filters.tier,
    cross: filters.cross,
    page: filters.page,
  });

  // Buffer de búsqueda para modo servidor (> 1000 perfiles).
  const [serverSearchValue, setServerSearchValue] = React.useState(filters.q);

  const syncUrlShallow = React.useCallback(
    (nextState: ClientFilterState) => {
      if (typeof window === "undefined") {
        return;
      }
      const targetUrl = buildUsersHref(pathname, filters.appId, nextState);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (targetUrl !== currentUrl) {
        window.history.replaceState(window.history.state, "", targetUrl);
      }
    },
    [filters.appId, pathname]
  );

  // Sincroniza estado cliente cuando el usuario usa los botones Atrás/Adelante del navegador.
  React.useEffect(() => {
    if (!isClientMode) {
      return;
    }

    function handlePopState() {
      const params = new URLSearchParams(window.location.search);
      setClientState({
        q: params.get("q")?.trim() ?? "",
        global: parseUserGlobalFilter(params.get("global") ?? undefined),
        status: parseUserMembershipStatusFilter(
          params.get("status") ?? undefined
        ),
        tier: parseUserTierFilter(params.get("tier") ?? undefined),
        cross: params.get("cross") === "1",
        page: parsePositivePage(params.get("page") ?? undefined),
      });
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isClientMode]);

  const applyClientState = React.useCallback(
    (next: ClientFilterState) => {
      setClientState(next);
      syncUrlShallow(next);
    },
    [syncUrlShallow]
  );

  // Actualización URL para modo servidor (> 1000 perfiles).
  const pushServerParams = React.useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const params = new URLSearchParams(searchParams.toString());
      if (resetPage) {
        params.delete("page");
      }

      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "all") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }

      const query = params.toString();
      const targetUrl = query ? `${pathname}?${query}` : pathname;
      startServerTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    },
    [pathname, router, searchParams]
  );

  const currentUrlQ = (searchParams.get("q") ?? "").trim();

  const handleServerDebouncedSearch = React.useCallback(
    (nextValue: string) => {
      const normalized = nextValue.trim();
      if (normalized === currentUrlQ) {
        return;
      }
      pushServerParams({ q: normalized || null });
    },
    [currentUrlQ, pushServerParams]
  );

  const handleSearchChange = React.useCallback(
    (nextValue: string) => {
      if (isClientMode) {
        applyClientState({
          ...clientState,
          q: nextValue,
          page: 1,
        });
      } else {
        setServerSearchValue(nextValue);
      }
    },
    [applyClientState, clientState, isClientMode]
  );

  const handleGlobalChange = React.useCallback(
    (value: UserGlobalFilter) => {
      if (isClientMode) {
        applyClientState({
          ...clientState,
          global: value,
          page: 1,
        });
      } else {
        pushServerParams({ global: value });
      }
    },
    [applyClientState, clientState, isClientMode, pushServerParams]
  );

  const handleStatusChange = React.useCallback(
    (value: UserMembershipStatusFilter) => {
      if (isClientMode) {
        applyClientState({
          ...clientState,
          status: value,
          page: 1,
        });
      } else {
        pushServerParams({ status: value });
      }
    },
    [applyClientState, clientState, isClientMode, pushServerParams]
  );

  const handleTierChange = React.useCallback(
    (value: UserTierFilter) => {
      if (isClientMode) {
        applyClientState({
          ...clientState,
          tier: value,
          page: 1,
        });
      } else {
        pushServerParams({ tier: value });
      }
    },
    [applyClientState, clientState, isClientMode, pushServerParams]
  );

  const handleCrossChange = React.useCallback(
    (checked: boolean) => {
      if (isClientMode) {
        applyClientState({
          ...clientState,
          cross: checked,
          page: 1,
        });
      } else {
        pushServerParams({ cross: checked ? "1" : null });
      }
    },
    [applyClientState, clientState, isClientMode, pushServerParams]
  );

  const handlePageChange = React.useCallback(
    (nextPage: number) => {
      if (isClientMode) {
        applyClientState({
          ...clientState,
          page: Math.max(1, nextPage),
        });
      } else {
        const params = new URLSearchParams(searchParams.toString());
        if (nextPage <= 1) {
          params.delete("page");
        } else {
          params.set("page", String(nextPage));
        }
        const query = params.toString();
        router.push(query ? `${pathname}?${query}` : pathname);
      }
    },
    [applyClientState, clientState, isClientMode, pathname, router, searchParams]
  );

  const handleClearAllFilters = React.useCallback(() => {
    if (isClientMode) {
      applyClientState({
        q: "",
        global: "all",
        status: "all",
        tier: "all",
        cross: false,
        page: 1,
      });
      return;
    }

    setServerSearchValue("");
    const params = new URLSearchParams();
    const currentApp = searchParams.get("app");
    if (currentApp && currentApp !== "all") {
      params.set("app", currentApp);
    }
    const query = params.toString();
    startServerTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }, [applyClientState, isClientMode, pathname, router, searchParams]);

  const activeFilters: UsersListFilters = React.useMemo(
    () =>
      isClientMode
        ? {
            appId: filters.appId,
            q: clientState.q,
            global: clientState.global,
            status: clientState.status,
            tier: clientState.tier,
            cross: clientState.cross,
            page: clientState.page,
          }
        : filters,
    [clientState, filters, isClientMode]
  );

  const effectiveResult: UsersListResult = React.useMemo(() => {
    if (!isClientMode || !result.allItems) {
      return result;
    }

    const computed = filterAndPaginateUsers(result.allItems, activeFilters);
    return {
      mode: "client",
      allItems: result.allItems,
      ...computed,
    };
  }, [activeFilters, isClientMode, result]);

  const hasActiveFilters =
    Boolean(activeFilters.q.trim()) ||
    activeFilters.global !== "all" ||
    activeFilters.status !== "all" ||
    activeFilters.tier !== "all" ||
    activeFilters.cross;

  return (
    <div className="flex flex-col gap-6">
      <UsersMetricsStrip
        totalCount={effectiveResult.totalCount}
        bannedCount={effectiveResult.bannedCount}
        crossAppCount={effectiveResult.crossAppCount}
      />

      <div className="space-y-5">
        <UsersFiltersBar
          mode={result.mode}
          searchValue={isClientMode ? clientState.q : serverSearchValue}
          onSearchValueChange={handleSearchChange}
          onDebouncedSearch={
            isClientMode ? undefined : handleServerDebouncedSearch
          }
          isPending={isClientMode ? false : isServerPending}
          global={activeFilters.global}
          onGlobalChange={handleGlobalChange}
          status={activeFilters.status}
          onStatusChange={handleStatusChange}
          tier={activeFilters.tier}
          onTierChange={handleTierChange}
          cross={activeFilters.cross}
          onCrossChange={handleCrossChange}
          hasActiveFilters={hasActiveFilters}
          onClearAllFilters={handleClearAllFilters}
        />

        <UsersTable
          result={effectiveResult}
          availableApps={availableApps}
          currentAdminUserId={currentAdminUserId}
          hasActiveFilters={hasActiveFilters}
          activeAppId={filters.appId}
          referenceNowMs={referenceNowMs}
          onPageChange={handlePageChange}
          onClearAllFilters={handleClearAllFilters}
        />
      </div>
    </div>
  );
}
