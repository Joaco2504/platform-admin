"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AppSelectorOption } from "@/modules/core/types";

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
  const currentLabel = matchedApp ? matchedApp.name : "Todas las aplicaciones";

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
    <div className="flex items-center gap-2">
      <label
        htmlFor="app-scope-select"
        className="hidden text-xs font-medium text-muted-foreground sm:inline"
      >
        Aplicación
      </label>
      <Select value={currentValue} onValueChange={handleScopeChange}>
        <SelectTrigger
          id="app-scope-select"
          size="sm"
          className="w-48 bg-background sm:w-56"
          aria-label="Seleccionar aplicación"
        >
          <SelectValue>{currentLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value="all">Todas las aplicaciones</SelectItem>
          {apps.map((app) => (
            <SelectItem key={app.id} value={app.id}>
              <span className="truncate">{app.name}</span>
              {app.status !== "active" ? (
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {app.status === "maintenance"
                    ? "Mantenimiento"
                    : "Deshabilitada"}
                </span>
              ) : null}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
