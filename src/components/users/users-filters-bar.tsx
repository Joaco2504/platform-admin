"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AuroraButton } from "@/components/aurora/button";
import { FilterSelect } from "@/components/aurora/filter-select";
import { SearchInput } from "@/components/aurora/search-input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  USER_GLOBAL_FILTER_OPTIONS,
  USER_MEMBERSHIP_STATUS_FILTER_OPTIONS,
  USER_TIER_FILTER_OPTIONS,
} from "@/modules/core/constants";
import type {
  UserGlobalFilter,
  UserMembershipStatusFilter,
  UserTierFilter,
} from "@/modules/core/types";

interface UsersFiltersBarProps {
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  global: UserGlobalFilter;
  status: UserMembershipStatusFilter;
  tier: UserTierFilter;
  cross: boolean;
  hasActiveFilters: boolean;
  onClearAllFilters: () => void;
}

export function UsersFiltersBar({
  searchValue,
  onSearchValueChange,
  global,
  status,
  tier,
  cross,
  hasActiveFilters,
  onClearAllFilters,
}: UsersFiltersBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = React.useTransition();

  const currentUrlQ = (searchParams.get("q") ?? "").trim();

  const pushUpdatedParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("page");

      for (const [key, value] of Object.entries(updates)) {
        if (!value || value === "all") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }

      const query = params.toString();
      const targetUrl = query ? `${pathname}?${query}` : pathname;
      startTransition(() => {
        router.replace(targetUrl, { scroll: false });
      });
    },
    [pathname, router, searchParams]
  );

  const handleDebouncedSearch = React.useCallback(
    (nextValue: string) => {
      const normalized = nextValue.trim();
      if (normalized === currentUrlQ) {
        return;
      }
      pushUpdatedParams({ q: normalized || null });
    },
    [currentUrlQ, pushUpdatedParams]
  );

  return (
    <section
      aria-label="Buscador y filtros de usuarios"
      className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)] sm:p-5"
    >
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-end xl:justify-between">
        <div className="w-full space-y-1.5 xl:max-w-sm">
          <Label
            htmlFor="users-search"
            className="text-xs font-semibold text-muted-foreground"
          >
            Buscar usuario
          </Label>
          <SearchInput
            id="users-search"
            value={searchValue}
            onChange={onSearchValueChange}
            onDebouncedChange={handleDebouncedSearch}
            debounceMs={300}
            isLoading={isPending}
            placeholder="Nombre, correo o teléfono"
            autoComplete="off"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:flex xl:flex-wrap xl:items-end">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-muted-foreground">
              Estado global
            </span>
            <FilterSelect
              ariaLabel="Filtrar por estado global"
              value={global}
              options={USER_GLOBAL_FILTER_OPTIONS}
              icon="shield"
              onValueChange={(value) => pushUpdatedParams({ global: value })}
              className="w-full xl:w-auto"
              triggerClassName="w-full min-w-0 xl:w-36"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-muted-foreground">
              Estado de membresía
            </span>
            <FilterSelect
              ariaLabel="Filtrar por estado de membresía"
              value={status}
              options={USER_MEMBERSHIP_STATUS_FILTER_OPTIONS}
              icon="filter"
              onValueChange={(value) => pushUpdatedParams({ status: value })}
              className="w-full xl:w-auto"
              triggerClassName="w-full min-w-0 xl:w-40"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-muted-foreground">
              Plan
            </span>
            <FilterSelect
              ariaLabel="Filtrar por plan"
              value={tier}
              options={USER_TIER_FILTER_OPTIONS}
              icon="crown"
              onValueChange={(value) => pushUpdatedParams({ tier: value })}
              className="w-full xl:w-auto"
              triggerClassName="w-full min-w-0 xl:w-40"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3.5">
        <div className="flex items-center gap-2.5">
          <Switch
            id="filter-cross-app"
            checked={cross}
            onCheckedChange={(checked) =>
              pushUpdatedParams({ cross: checked ? "1" : null })
            }
          />
          <Label
            htmlFor="filter-cross-app"
            className="cursor-pointer text-xs font-medium text-foreground"
          >
            Solo usuarios en 2 o más aplicaciones
          </Label>
        </div>

        {hasActiveFilters ? (
          <AuroraButton
            type="button"
            variant="tertiary"
            size="sm"
            leftIcon="close"
            onClick={onClearAllFilters}
          >
            Limpiar filtros
          </AuroraButton>
        ) : null}
      </div>
    </section>
  );
}
