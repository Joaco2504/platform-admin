"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  q: string;
  global: UserGlobalFilter;
  status: UserMembershipStatusFilter;
  tier: UserTierFilter;
  cross: boolean;
  hasActiveFilters: boolean;
}

export function UsersFiltersBar({
  q,
  global,
  status,
  tier,
  cross,
  hasActiveFilters,
}: UsersFiltersBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = React.useState(q);

  function pushUpdatedParams(updates: Record<string, string | null>) {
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
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    pushUpdatedParams({ q: searchValue.trim() || null });
  }

  function handleClearAll() {
    setSearchValue("");
    const params = new URLSearchParams();
    const currentApp = searchParams.get("app");
    if (currentApp && currentApp !== "all") {
      params.set("app", currentApp);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  const globalLabel =
    USER_GLOBAL_FILTER_OPTIONS.find((item) => item.value === global)?.label ??
    "Todos";
  const statusLabel =
    USER_MEMBERSHIP_STATUS_FILTER_OPTIONS.find((item) => item.value === status)
      ?.label ?? "Todos";
  const tierLabel =
    USER_TIER_FILTER_OPTIONS.find((item) => item.value === tier)?.label ??
    "Todos";

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end"
        >
          <div className="w-full sm:max-w-sm space-y-1">
            <Label htmlFor="users-search" className="text-xs text-muted-foreground">
              Buscar usuario
            </Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="users-search"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Nombre, correo o teléfono"
                className="pl-8"
              />
            </div>
          </div>

          <Button type="submit" size="sm">
            Buscar
          </Button>
        </form>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label
              htmlFor="filter-global-status"
              className="text-xs text-muted-foreground"
            >
              Estado global
            </Label>
            <Select
              value={global}
              onValueChange={(value) =>
                pushUpdatedParams({ global: value ?? "all" })
              }
            >
              <SelectTrigger
                id="filter-global-status"
                size="sm"
                className="w-32 bg-background"
              >
                <SelectValue>{globalLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {USER_GLOBAL_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label
              htmlFor="filter-membership-status"
              className="text-xs text-muted-foreground"
            >
              Membresía
            </Label>
            <Select
              value={status}
              onValueChange={(value) =>
                pushUpdatedParams({ status: value ?? "all" })
              }
            >
              <SelectTrigger
                id="filter-membership-status"
                size="sm"
                className="w-36 bg-background"
              >
                <SelectValue>{statusLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {USER_MEMBERSHIP_STATUS_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label
              htmlFor="filter-plan-tier"
              className="text-xs text-muted-foreground"
            >
              Plan
            </Label>
            <Select
              value={tier}
              onValueChange={(value) =>
                pushUpdatedParams({ tier: value ?? "all" })
              }
            >
              <SelectTrigger
                id="filter-plan-tier"
                size="sm"
                className="w-36 bg-background"
              >
                <SelectValue>{tierLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {USER_TIER_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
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
            className="cursor-pointer text-xs font-normal text-foreground"
          >
            Solo usuarios en 2 o más aplicaciones
          </Label>
        </div>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={handleClearAll}
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>Limpiar filtros</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
