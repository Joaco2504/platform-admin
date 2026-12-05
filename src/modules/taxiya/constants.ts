import type {
  DriverAccountStatus,
  LandmarkCategory,
  LandmarkStatus,
  SupportTicketStatus,
  TaxiyaTab,
  TaxiyaTripsDaysRange,
  TripStatus,
} from "@/modules/taxiya/types";

/**
 * Reglas operativas inamovibles del módulo TaxiYa.
 */
export const TAXIYA_APP_IDS = [
  "taxiya_pasajeros",
  "taxiya_conductores",
] as const;

export const TAXIYA_IMMUTABLE_RULES = {
  calculatesFares: false,
  inAppTripPayments: false,
  tripCommissions: false,
} as const;

export const TAXIYA_TAB_OPTIONS: { value: TaxiyaTab; label: string }[] = [
  { value: "conductores", label: "Conductores" },
  { value: "empresas", label: "Empresas" },
  { value: "puntos", label: "Puntos de referencia" },
  { value: "soporte", label: "Soporte" },
];

export const TAXIYA_TRIPS_DAYS_OPTIONS: {
  value: TaxiyaTripsDaysRange;
  label: string;
}[] = [
  { value: 14, label: "14 días" },
  { value: 30, label: "30 días" },
];

/**
 * Literales verificados en vivo contra `profiles_account_status_check`.
 */
export const DRIVER_ACCOUNT_STATUSES: readonly DriverAccountStatus[] = [
  "pending",
  "active",
  "suspended",
  "revoked",
] as const;

export const DRIVER_STATUS_LABELS: Record<DriverAccountStatus, string> = {
  pending: "Pendiente",
  active: "Activo",
  suspended: "Suspendido",
  revoked: "Revocado",
};

/**
 * Literales verificados en vivo contra `landmarks_status_check`.
 */
export const LANDMARK_STATUSES: readonly LandmarkStatus[] = [
  "pending",
  "approved",
  "rejected",
] as const;

export const LANDMARK_STATUS_LABELS: Record<LandmarkStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobado",
  rejected: "Rechazado",
};

/**
 * Literales verificados en vivo contra `landmarks_category_check`.
 */
export const LANDMARK_CATEGORIES: readonly LandmarkCategory[] = [
  "health",
  "education",
  "commerce",
  "transport",
  "neighborhood",
  "public_space",
  "personal",
] as const;

export const LANDMARK_CATEGORY_LABELS: Record<LandmarkCategory, string> = {
  health: "Salud",
  education: "Educación",
  commerce: "Comercio",
  transport: "Transporte",
  neighborhood: "Barrio",
  public_space: "Espacio público",
  personal: "Personal",
};

/**
 * Literales verificados en vivo contra `support_tickets_status_check`.
 */
export const SUPPORT_TICKET_STATUSES: readonly SupportTicketStatus[] = [
  "open",
  "in_review",
  "resolved",
] as const;

export const SUPPORT_TICKET_STATUS_LABELS: Record<SupportTicketStatus, string> =
  {
    open: "Abierto",
    in_review: "En revisión",
    resolved: "Resuelto",
  };

/**
 * Literales verificados en vivo contra `trips_status_check`.
 */
export const TRIP_STATUS_LABELS: Record<TripStatus, string> = {
  searching: "Buscando",
  accepted: "Aceptado",
  arriving: "En camino",
  in_progress: "En curso",
  completed: "Completado",
  cancelled: "Cancelado",
};

export const CAR_TYPE_LABELS: Record<string, string> = {
  sedan: "Sedán",
  hatchback: "Hatchback",
  suv: "SUV",
  pickup: "Pick-up",
  van: "Utilitario",
  minivan: "Minivan",
  wagon: "Familiar",
};

export const TICKET_CATEGORY_LABELS: Record<string, string> = {
  emergency: "Emergencia",
  safety: "Seguridad",
  security: "Seguridad",
  incident: "Incidente",
  lost_item: "Objeto perdido",
  lost_object: "Objeto perdido",
  driver: "Conductor",
  driver_issue: "Problema con conductor",
  passenger: "Pasajero",
  passenger_issue: "Problema con pasajero",
  trip: "Viaje",
  trip_issue: "Problema con viaje",
  account: "Cuenta",
  verification: "Verificación",
  app: "Aplicación",
  app_bug: "Fallo técnico",
  bug: "Fallo técnico",
  technical: "Soporte técnico",
  complaint: "Reclamo",
  feedback: "Sugerencia",
  general: "General",
  other: "Otro",
};

export function formatCarTypeLabel(carType: string | null | undefined): string {
  if (!carType) return "Sin tipo";
  const key = carType.trim().toLowerCase();
  return CAR_TYPE_LABELS[key] ?? carType;
}

export function formatTicketCategoryLabel(
  category: string | null | undefined
): string {
  if (!category) return "General";
  const key = category.trim().toLowerCase();
  return TICKET_CATEGORY_LABELS[key] ?? category;
}

export function parseTaxiyaTab(value: string | null | undefined): TaxiyaTab {
  if (
    value === "empresas" ||
    value === "puntos" ||
    value === "soporte"
  ) {
    return value;
  }
  return "conductores";
}

export function parseTaxiyaTripsDays(
  value: string | null | undefined
): TaxiyaTripsDaysRange {
  if (value === "14") return 14;
  return 30;
}

export function parseTaxiyaLocalityFilter(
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

/**
 * Regla operativa actual: Andalgalá opera solo con conductores independientes.
 */
export function isIndependentOnlyLocalityName(
  name: string | null | undefined
): boolean {
  if (!name) return false;
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  return normalized.includes("andalgala");
}

/**
 * Decodifica una geometría PostGIS EWKB hexadecimal de tipo Point (SRID 4326)
 * en coordenadas latitud / longitud reales sin depender de RPCs extra.
 */
export function decodeEwkbPoint(
  hex: string | null | undefined
): { lat: number; lng: number } | null {
  if (!hex || typeof hex !== "string") {
    return null;
  }
  const clean = hex.trim();
  if (clean.length < 42 || !/^[0-9a-fA-F]+$/.test(clean) || clean.length % 2 !== 0) {
    return null;
  }

  try {
    const byteLength = clean.length / 2;
    const bytes = new Uint8Array(byteLength);
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }

    const view = new DataView(bytes.buffer);
    const littleEndian = bytes[0] === 1;
    const rawType = view.getUint32(1, littleEndian);
    const hasSrid = (rawType & 0x20000000) !== 0;
    const geomType = rawType & 0x0fffffff;

    if (geomType !== 1) {
      return null;
    }

    const offset = hasSrid ? 9 : 5;
    if (byteLength < offset + 16) {
      return null;
    }

    const lng = view.getFloat64(offset, littleEndian);
    const lat = view.getFloat64(offset + 8, littleEndian);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return null;
    }

    return { lat, lng };
  } catch {
    return null;
  }
}

export function buildGoogleMapsPointUrl(
  coords: { lat: number; lng: number } | null
): string | null {
  if (!coords) return null;
  return `https://www.google.com/maps?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
}
