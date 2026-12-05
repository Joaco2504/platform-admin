"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { UsersFiltersBar } from "@/components/users/users-filters-bar";
import { UsersTable } from "@/components/users/users-table";
import type {
  AppSelectorOption,
  UsersListFilters,
  UsersListResult,
} from "@/modules/core/types";

interface UsersWorkspaceProps {
  result: UsersListResult;
  filters: UsersListFilters;
  availableApps: AppSelectorOption[];
  currentAdminUserId: string;
  hasActiveFilters: boolean;
  referenceNowMs: number;
}

export function UsersWorkspace({
  result,
  filters,
  availableApps,
  currentAdminUserId,
  hasActiveFilters,
  referenceNowMs,
}: UsersWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = React.useState(filters.q);

  const handleClearAllFilters = React.useCallback(() => {
    setSearchValue("");
    const params = new URLSearchParams();
    const currentApp = searchParams.get("app");
    if (currentApp && currentApp !== "all") {
      params.set("app", currentApp);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }, [pathname, router, searchParams]);

  return (
    <div className="space-y-5">
      <UsersFiltersBar
        searchValue={searchValue}
        onSearchValueChange={setSearchValue}
        global={filters.global}
        status={filters.status}
        tier={filters.tier}
        cross={filters.cross}
        hasActiveFilters={hasActiveFilters}
        onClearAllFilters={handleClearAllFilters}
      />

      <UsersTable
        result={result}
        availableApps={availableApps}
        currentAdminUserId={currentAdminUserId}
        hasActiveFilters={hasActiveFilters}
        activeAppId={filters.appId}
        referenceNowMs={referenceNowMs}
        onClearAllFilters={handleClearAllFilters}
      />
    </div>
  );
}
