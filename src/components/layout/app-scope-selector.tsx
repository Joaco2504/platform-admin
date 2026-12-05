"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { APP_STATUS_LABELS } from "@/modules/core/constants";
import type { AppSelectorOption, AppStatus } from "@/modules/core/types";

const STATUS_DOT_CLASSES: Record<AppStatus, string> = {
  active: "bg-[var(--aurora-success)]",
  maintenance: "bg-[var(--aurora-warning)]",
  disabled: "bg-[var(--aurora-error)]",
};

interface AppScopeSelectorProps {
  apps: AppSelectorOption[];
}

export function AppScopeSelector({ apps }: AppScopeSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawApp = searchParams.get("app")?.trim() ?? "";
  const matchedApp = apps.find((app) => app.id === rawApp);
  const currentValue = matchedApp ? matchedApp.id : "all";
  const isSpecificApp = Boolean(matchedApp);

  function handleScopeChange(nextValue: string | null) {
    const normalized = nextValue?.trim() || "all";
    const params = new URLSearchParams(searchParams.toString());

    if (normalized === "all") {
      params.delete("app");
    } else {
      params.set("app", normalized);
    }

    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <div className="flex min-w-0 items-center">
      <Select value={currentValue} onValueChange={handleScopeChange}>
        <SelectTrigger
          id="app-scope-select"
          aria-label="Filtrar por aplicación"
          className={cn(
            "h-9 w-40 max-w-full rounded-[10px] border px-2.5 text-sm shadow-[var(--aurora-shadow-xs)] transition-colors sm:w-56 sm:px-3",
            isSpecificApp
              ? "border-primary/40 bg-[color-mix(in_srgb,var(--aurora-primary)_10%,var(--card))] text-foreground hover:border-primary/60"
              : "border-border bg-secondary/75 text-foreground hover:border-primary/30"
          )}
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <AppIcon
              name={isSpecificApp ? "app" : "layers"}
              size="sm"
              className={cn(
                isSpecificApp ? "text-primary" : "text-muted-foreground"
              )}
            />
            <SelectValue className="truncate font-medium">
              {matchedApp ? matchedApp.name : "Todas las aplicaciones"}
            </SelectValue>
            {matchedApp ? (
              <span
                aria-hidden="true"
                title={APP_STATUS_LABELS[matchedApp.status]}
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  STATUS_DOT_CLASSES[matchedApp.status]
                )}
              />
            ) : null}
          </span>
        </SelectTrigger>

        <SelectContent
          align="start"
          className="min-w-60 rounded-xl border border-border bg-popover p-1.5 shadow-[var(--aurora-shadow-md)]"
        >
          <SelectItem value="all" className="rounded-lg py-2 text-sm">
            <span className="flex w-full items-center gap-2">
              <AppIcon
                name="layers"
                size="sm"
                className="text-muted-foreground"
              />
              <span className="font-medium">Todas las aplicaciones</span>
            </span>
          </SelectItem>

          {apps.map((app) => (
            <SelectItem
              key={app.id}
              value={app.id}
              className="rounded-lg py-2 text-sm"
            >
              <span className="flex w-full items-center gap-2">
                <AppIcon name="app" size="sm" className="text-primary" />
                <span className="truncate font-medium">{app.name}</span>
                <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      STATUS_DOT_CLASSES[app.status]
                    )}
                  />
                  <span>{APP_STATUS_LABELS[app.status]}</span>
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
