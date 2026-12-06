"use client";

import * as React from "react";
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
  UsersListMode,
  UserTierFilter,
} from "@/modules/core/types";

interface UsersFiltersBarProps {
  mode: UsersListMode;
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  onDebouncedSearch?: (value: string) => void;
  isPending?: boolean;
  global: UserGlobalFilter;
  onGlobalChange: (value: UserGlobalFilter) => void;
  status: UserMembershipStatusFilter;
  onStatusChange: (value: UserMembershipStatusFilter) => void;
  tier: UserTierFilter;
  onTierChange: (value: UserTierFilter) => void;
  cross: boolean;
  onCrossChange: (checked: boolean) => void;
  hasActiveFilters: boolean;
  onClearAllFilters: () => void;
}

export function UsersFiltersBar({
  mode,
  searchValue,
  onSearchValueChange,
  onDebouncedSearch,
  isPending = false,
  global,
  onGlobalChange,
  status,
  onStatusChange,
  tier,
  onTierChange,
  cross,
  onCrossChange,
  hasActiveFilters,
  onClearAllFilters,
}: UsersFiltersBarProps) {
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
            onDebouncedChange={
              mode === "server" ? onDebouncedSearch : undefined
            }
            debounceMs={200}
            isLoading={mode === "server" && isPending}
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
              onValueChange={(value) => {
                if (value === "active" || value === "banned" || value === "all") {
                  onGlobalChange(value);
                }
              }}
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
              onValueChange={(value) => {
                if (
                  value === "all" ||
                  value === "active" ||
                  value === "suspended" ||
                  value === "pending_verification"
                ) {
                  onStatusChange(value);
                }
              }}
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
              onValueChange={(value) => {
                if (
                  value === "all" ||
                  value === "free" ||
                  value === "no_ads" ||
                  value === "premium"
                ) {
                  onTierChange(value);
                }
              }}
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
            onCheckedChange={onCrossChange}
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
