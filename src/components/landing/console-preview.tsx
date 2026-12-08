"use client";

import * as React from "react";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import type { AppIconName } from "@/lib/design/icons";

type PreviewModuleId = "resumen" | "taxiya" | "karrito" | "push";

interface PreviewModuleSpec {
  id: PreviewModuleId;
  tabLabel: string;
  route: string;
  icon: AppIconName;
  schema: string;
  heading: string;
  summary: string;
  controls: { label: string; detail: string; badge: string }[];
  rpcOrRule: string;
}

const PREVIEW_MODULES: PreviewModuleSpec[] = [
  {
    id: "resumen",
    tabLabel: "Resumen",
    route: "/",
    icon: "dashboard",
    schema: "core",
    heading: "Métricas consolidadas por aplicación",
    summary:
      "Agrupa actividad de última hora, DAU, WAU, MAU, adherencia y retención de 7 días desde los RPC del esquema core.",
    controls: [
      {
        label: "Filtro de alcance global",
        detail: "Todas las aplicaciones o selector por app_id",
        badge: "?app=",
      },
      {
        label: "Rango de serie diaria",
        detail: "Ventana seleccionable de 7, 14 o 30 días en ECharts",
        badge: "?days=",
      },
      {
        label: "Pulso publicitario 30d",
        detail: "Impresiones, clics, CTR, ingresos USD y alertas de vencimiento",
        badge: "core.ads",
      },
    ],
    rpcOrRule: "requireSuperadmin() + RPCs core de uso y desglose por versión",
  },
  {
    id: "taxiya",
    tabLabel: "TaxiYa",
    route: "/taxiya",
    icon: "taxi",
    schema: "taxiya",
    heading: "Legajos, empresas y soporte por localidad",
    summary:
      "Modera conductores y empresas sin intervención en precios: no calcula tarifas, comisiones ni cobros por recorrido.",
    controls: [
      {
        label: "Legajos y documentos firmados",
        detail: "Lectura bajo URLs firmadas de 60 s en bucket privado",
        badge: "taxiya_private",
      },
      {
        label: "Empresas y flotas",
        detail: "Asignación de localidad, color y estado operativo",
        badge: "companies",
      },
      {
        label: "Puntos de referencia y tickets",
        detail: "Moderación con restricciones CHECK validadas por Zod",
        badge: "landmarks",
      },
    ],
    rpcOrRule: "Sincronización automática entre taxiya.profiles y core.app_memberships",
  },
  {
    id: "karrito",
    tabLabel: "Karrito",
    route: "/karrito",
    icon: "shoppingCart",
    schema: "karrito",
    heading: "Planes, listas de compras y consumo IA",
    summary:
      "Supervisa equivalencias de plan con core, categorías con mayor demanda y cuotas mensuales configuradas en app_config.",
    controls: [
      {
        label: "Equivalencia de suscripciones",
        detail: "no_ads en core aplica basic_2usd; premium aplica pro_3usd",
        badge: "app_memberships",
      },
      {
        label: "Rubros en listas de compras",
        detail: "Distribución real desde list_items y learned_items",
        badge: "shopping_lists",
      },
      {
        label: "Límites operativos en config",
        detail: "Lectura y edición de límites compartidos por versión",
        badge: "app_config",
      },
    ],
    rpcOrRule: "Lectura administrativa validada antes de usar service role",
  },
  {
    id: "push",
    tabLabel: "Push FCM",
    route: "/notificaciones",
    icon: "bell",
    schema: "firebase-admin",
    heading: "Envíos segmentados multi-proyecto",
    summary:
      "Calcula audiencia deduplicada por aplicación, localidad y plan antes de despachar por credenciales de servidor.",
    controls: [
      {
        label: "Filtro promocional TaxiYa",
        detail: "Excluye cuentas con notify_promos = false en el envío",
        badge: "preferencias",
      },
      {
        label: "Modo simulación",
        detail: "Audita alcance y guarda historial sin contactar FCM",
        badge: "dry_run",
      },
      {
        label: "Depuración de tokens",
        detail: "Elimina tokens inválidos sin exponer fcm_token al cliente",
        badge: "core.push_logs",
      },
    ],
    rpcOrRule: "Credenciales FIREBASE_<KEY>_* aisladas exclusivamente en servidor",
  },
];

export function ConsolePreview() {
  const [activeId, setActiveId] = React.useState<PreviewModuleId>("resumen");
  const active =
    PREVIEW_MODULES.find((item) => item.id === activeId) ?? PREVIEW_MODULES[0];

  return (
    <div
      className="overflow-hidden rounded-2xl border border-border bg-card text-foreground"
      aria-label="Vista estructural de la consola"
    >
      {/* Barra superior del marco de aplicación */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/45 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <AppIcon name="shieldCheck" size="xs" />
          </span>
          <span className="font-display text-xs font-bold tracking-tight text-foreground">
            Platform Admin
          </span>
          <span aria-hidden="true" className="text-border">
            /
          </span>
          <code className="font-mono text-xs font-medium text-primary">
            {active.route}
          </code>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-[var(--aurora-success)]"
          />
          esquema: {active.schema}
        </span>
      </div>

      {/* Selector de pestañas del módulo */}
      <div
        role="tablist"
        aria-label="Módulos de la consola"
        className="flex flex-wrap gap-1.5 border-b border-border px-4 py-2.5"
      >
        {PREVIEW_MODULES.map((mod) => {
          const selected = mod.id === active.id;
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(mod.id)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9",
                selected
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <AppIcon name={mod.icon} size="xs" />
              <span>{mod.tabLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido estructural del módulo seleccionado */}
      <div className="space-y-4 p-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-base font-bold tracking-tight text-foreground">
            {active.heading}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {active.summary}
          </p>
        </div>

        <ul className="divide-y divide-border border-y border-border">
          {active.controls.map((control) => (
            <li
              key={control.label}
              className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  {control.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {control.detail}
                </p>
              </div>
              <code className="w-fit shrink-0 rounded-md bg-secondary px-2 py-1 font-mono text-[11px] font-medium text-foreground">
                {control.badge}
              </code>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <AppIcon name="lock" size="xs" className="shrink-0 text-primary" />
          <span className="truncate font-mono text-[11px]">
            {active.rpcOrRule}
          </span>
        </div>
      </div>
    </div>
  );
}
