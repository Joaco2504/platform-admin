import type {
  AppStatus,
  DashboardDaysRange,
  SyncErrorSchemaFilter,
} from "@/modules/core/types";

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
}

export const SIDEBAR_NAV_ITEMS: SidebarNavItem[] = [
  {
    href: "/",
    label: "Resumen",
    iconName: "layout-dashboard",
  },
  {
    href: "/aplicaciones",
    label: "Aplicaciones",
    iconName: "app-window",
  },
  {
    href: "/usuarios",
    label: "Usuarios",
    iconName: "users",
  },
  {
    href: "/publicidad",
    label: "Publicidad",
    iconName: "megaphone",
  },
  {
    href: "/localidades",
    label: "Localidades",
    iconName: "map-pin",
  },
  {
    href: "/errores-sincronizacion",
    label: "Errores de sincronización",
    iconName: "alert-triangle",
  },
];

export const DASHBOARD_DAYS_OPTIONS: {
  value: DashboardDaysRange;
  label: string;
}[] = [
  { value: 7, label: "7 días" },
  { value: 14, label: "14 días" },
  { value: 30, label: "30 días" },
];

export const APP_STATUS_LABELS: Record<AppStatus, string> = {
  active: "Activa",
  maintenance: "Mantenimiento",
  disabled: "Deshabilitada",
};

export const PLAN_TIER_LABELS: Record<string, string> = {
  free: "Gratuito (free)",
  no_ads: "Sin anuncios (no_ads)",
  premium: "Premium (premium)",
};

export const SYNC_ERROR_SCHEMA_OPTIONS: {
  value: SyncErrorSchemaFilter;
  label: string;
}[] = [
  { value: "all", label: "Todos" },
  { value: "auth", label: "auth" },
  { value: "karrito", label: "karrito" },
  { value: "taxiya", label: "taxiya" },
  { value: "core", label: "core" },
];

export function parseDashboardDays(
  value: string | null | undefined
): DashboardDaysRange {
  if (value === "7") return 7;
  if (value === "14") return 14;
  return 30;
}

export function parseAppFilter(
  value: string | null | undefined,
  validIds?: string[]
): string | null {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === "all") {
    return null;
  }
  if (validIds && validIds.length > 0 && !validIds.includes(trimmed)) {
    return null;
  }
  return trimmed;
}

export function parseSyncErrorSchemaFilter(
  value: string | null | undefined
): SyncErrorSchemaFilter {
  if (
    value === "auth" ||
    value === "karrito" ||
    value === "taxiya" ||
    value === "core"
  ) {
    return value;
  }
  return "all";
}
