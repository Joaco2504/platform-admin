"use client";

import * as React from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppIconName } from "@/lib/design/icons";

type ModuleCategory = "todos" | "core" | "operativos" | "comunicacion";

interface ModuleRow {
  route: string;
  name: string;
  category: Exclude<ModuleCategory, "todos">;
  icon: AppIconName;
  scope: string;
  backing: string;
}

const FILTER_OPTIONS: { id: ModuleCategory; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "core", label: "Núcleo" },
  { id: "operativos", label: "Operación por producto" },
  { id: "comunicacion", label: "Publicidad y push" },
];

const MODULE_ROWS: ModuleRow[] = [
  {
    route: "/",
    name: "Resumen",
    category: "core",
    icon: "dashboard",
    scope:
      "Indicadores de última hora, DAU, WAU, MAU, adherencia, retención a 7 días y desglose por versión, localidad y plan.",
    backing: "core.record_activity + ECharts",
  },
  {
    route: "/aplicaciones",
    name: "Aplicaciones",
    category: "core",
    icon: "apps",
    scope:
      "Alta y edición de aplicaciones, versión mínima, estado activo o mantenimiento y lectura del objeto config JSON.",
    backing: "core.apps",
  },
  {
    route: "/usuarios",
    name: "Usuarios y membresías",
    category: "core",
    icon: "users",
    scope:
      "Búsqueda híbrida, cambio de plan y vencimiento, suspensión por aplicación y bloqueo global con protección anti-autobloqueo.",
    backing: "core.profiles + core.app_memberships",
  },
  {
    route: "/taxiya",
    name: "TaxiYa",
    category: "operativos",
    icon: "taxi",
    scope:
      "Conductores con firma temporal de documentos, empresas, puntos de referencia y tickets de soporte sin tarifas ni cobros.",
    backing: "esquema taxiya + taxiya_private",
  },
  {
    route: "/karrito",
    name: "Karrito",
    category: "operativos",
    icon: "shoppingCart",
    scope:
      "Seguimiento de listas de compras, rubros aprendidos, consumo IA y equivalencia de planes con core.",
    backing: "esquema karrito",
  },
  {
    route: "/publicidad",
    name: "Publicidad",
    category: "comunicacion",
    icon: "megaphone",
    scope:
      "Gestión de anunciantes, paquetes, campañas con banners y métricas diarias de impresiones, clics y CTR.",
    backing: "core.get_active_banner + core.track_ad_event",
  },
  {
    route: "/notificaciones",
    name: "Notificaciones push",
    category: "comunicacion",
    icon: "bell",
    scope:
      "Segmentación por aplicación, localidad y plan, cálculo de audiencia en vivo, modo simulación y limpieza de tokens inválidos.",
    backing: "firebase-admin + core.push_logs",
  },
  {
    route: "/localidades",
    name: "Localidades y sincronización",
    category: "core",
    icon: "localities",
    scope:
      "Catálogo territorial unificado y bandeja auditable de errores reportados desde los clientes móviles.",
    backing: "core.localities + core.sync_errors",
  },
];

export function ModulesLedger() {
  const [category, setCategory] = React.useState<ModuleCategory>("todos");

  const visibleRows = React.useMemo(
    () =>
      category === "todos"
        ? MODULE_ROWS
        : MODULE_ROWS.filter((row) => row.category === category),
    [category]
  );

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Filtrar módulos del panel"
        className="flex flex-wrap gap-2"
      >
        {FILTER_OPTIONS.map((option) => {
          const isSelected = option.id === category;
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setCategory(option.id)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-foreground/25 hover:bg-secondary/60"
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden border-y border-border">
        <ul className="divide-y divide-border">
          {visibleRows.map((row) => (
            <li
              key={row.route}
              className="grid gap-3 py-5 transition-colors hover:bg-secondary/35 md:grid-cols-[12rem_14rem_minmax(0,1fr)_16rem] md:items-baseline md:gap-6 md:px-3"
            >
              <code className="font-mono text-xs font-semibold text-primary">
                {row.route}
              </code>

              <div className="flex items-center gap-2.5 font-display text-base font-bold text-foreground">
                <AppIcon
                  name={row.icon}
                  size="sm"
                  className="shrink-0 text-muted-foreground"
                />
                <span>{row.name}</span>
              </div>

              <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">
                {row.scope}
              </p>

              <p className="font-mono text-xs text-muted-foreground md:text-right">
                {row.backing}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
