import type {
  AppStatus,
  CorePlanTier,
  DashboardDaysRange,
  GlobalUserStatus,
  MembershipStatus,
  SyncErrorSchemaFilter,
  UserGlobalFilter,
  UserMembershipStatusFilter,
  UserTierFilter,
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

export const USERS_PAGE_SIZE = 25;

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

export const PLAN_TIER_SHORT_LABELS: Record<CorePlanTier, string> = {
  free: "Gratuito",
  no_ads: "Sin anuncios",
  premium: "Premium",
};

export const GLOBAL_USER_STATUS_LABELS: Record<GlobalUserStatus, string> = {
  active: "Activo",
  banned: "Baneado",
};

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  active: "Activa",
  suspended: "Suspendida",
  pending_verification: "Pendiente",
};

export const MEMBERSHIP_ROLE_LABELS: Record<string, string> = {
  user: "Usuario",
  admin: "Administrador",
  driver: "Conductor",
  passenger: "Pasajero",
};

export const USER_GLOBAL_FILTER_OPTIONS: {
  value: UserGlobalFilter;
  label: string;
}[] = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activos" },
  { value: "banned", label: "Baneados" },
];

export const USER_MEMBERSHIP_STATUS_FILTER_OPTIONS: {
  value: UserMembershipStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activa" },
  { value: "suspended", label: "Suspendida" },
  { value: "pending_verification", label: "Pendiente" },
];

export const USER_TIER_FILTER_OPTIONS: {
  value: UserTierFilter;
  label: string;
}[] = [
  { value: "all", label: "Todos" },
  { value: "free", label: "Gratuito" },
  { value: "no_ads", label: "Sin anuncios" },
  { value: "premium", label: "Premium" },
];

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

export function parseUserGlobalFilter(
  value: string | null | undefined
): UserGlobalFilter {
  if (value === "active" || value === "banned") {
    return value;
  }
  return "all";
}

export function parseUserMembershipStatusFilter(
  value: string | null | undefined
): UserMembershipStatusFilter {
  if (
    value === "active" ||
    value === "suspended" ||
    value === "pending_verification"
  ) {
    return value;
  }
  return "all";
}

export function parseUserTierFilter(
  value: string | null | undefined
): UserTierFilter {
  if (value === "free" || value === "no_ads" || value === "premium") {
    return value;
  }
  return "all";
}

export function parsePositivePage(value: string | null | undefined): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}
