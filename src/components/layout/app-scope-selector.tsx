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
import { APP_SCOPE_OPTIONS, parseAppScope } from "@/modules/core/constants";
import type { AppScope } from "@/modules/core/types";

export function AppScopeSelector() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentScope = parseAppScope(searchParams.get("app"));
  const currentOption =
    APP_SCOPE_OPTIONS.find((item) => item.value === currentScope) ??
    APP_SCOPE_OPTIONS[0];

  function handleScopeChange(nextValue: string | null) {
    const scope = parseAppScope(nextValue) as AppScope;
    const params = new URLSearchParams(searchParams.toString());

    if (scope === "all") {
      params.delete("app");
    } else {
      params.set("app", scope);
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
      <Select value={currentScope} onValueChange={handleScopeChange}>
        <SelectTrigger
          id="app-scope-select"
          size="sm"
          className="w-36 bg-background"
          aria-label="Seleccionar aplicación"
        >
          <SelectValue>{currentOption.label}</SelectValue>
        </SelectTrigger>
        <SelectContent align="start">
          {APP_SCOPE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
