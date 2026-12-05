"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, RotateCcw, Search, X } from "lucide-react";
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

  // Debounce de 300 ms para búsqueda en tiempo real sin disparos redundantes.
  React.useEffect(() => {
    const normalized = searchValue.trim();
    if (normalized === currentUrlQ) {
      return;
    }

    const timer = window.setTimeout(() => {
      pushUpdatedParams({ q: normalized || null });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchValue, currentUrlQ, pushUpdatedParams]);

  function handleClearSearch() {
    onSearchValueChange("");
    if (currentUrlQ !== "") {
      pushUpdatedParams({ q: null });
    }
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
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full space-y-1 lg:max-w-sm">
          <Label
            htmlFor="users-search"
            className="text-xs text-muted-foreground"
          >
            Buscar usuario
          </Label>
          <div className="relative">
            {isPending ? (
              <Loader2
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : (
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <Input
              id="users-search"
              value={searchValue}
              onChange={(event) => onSearchValueChange(event.target.value)}
              placeholder="Nombre, correo o teléfono"
              className="pr-8 pl-8"
              autoComplete="off"
            />
            {searchValue.length > 0 ? (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={handleClearSearch}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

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
            onClick={onClearAllFilters}
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>Limpiar filtros</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
