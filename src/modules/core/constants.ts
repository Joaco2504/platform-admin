import type { AppScope } from "@/modules/core/types";

export interface SidebarNavItem {
  href: string;
  label: string;
  iconName:
    | "layout-dashboard"
    | "app-window"
    | "users"
    | "megaphone"
    | "map-pin"
    | "alert-triangle";
  phaseLabel: string;
}

export const SIDEBAR_NAV_ITEMS: SidebarNavItem[] = [
  {
    href: "/",
    label: "Resumen",
    iconName: "layout-dashboard",
    phaseLabel: "Fase 0",
  },
  {
    href: "/aplicaciones",
    label: "Aplicaciones",
    iconName: "app-window",
    phaseLabel: "Fase 1",
  },
  {
    href: "/usuarios",
    label: "Usuarios",
    iconName: "users",
    phaseLabel: "Fase 2",
  },
  {
    href: "/publicidad",
    label: "Publicidad",
    iconName: "megaphone",
    phaseLabel: "Fase 3",
  },
  {
    href: "/localidades",
    label: "Localidades",
    iconName: "map-pin",
    phaseLabel: "Fase 1",
  },
  {
    href: "/errores-sincronizacion",
    label: "Errores de sincronización",
    iconName: "alert-triangle",
    phaseLabel: "Fase 1",
  },
];

export const APP_SCOPE_OPTIONS: { value: AppScope; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "taxiya", label: "TaxiYa" },
  { value: "karrito", label: "Karrito" },
];

export const INITIAL_LOCALITIES = [
  { slug: "andalgala", name: "Andalgalá", province: "Catamarca" },
  { slug: "belen", name: "Belén", province: "Catamarca" },
] as const;

export function parseAppScope(value: string | null | undefined): AppScope {
  if (value === "taxiya" || value === "karrito") {
    return value;
  }
  return "all";
}
