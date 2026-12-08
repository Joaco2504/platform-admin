import "server-only";
import type { SuperadminSession } from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import { toDateInputValueAR } from "@/modules/core/formatters";
import type { QueryResult } from "@/modules/core/types";
import { decodeEwkbPoint } from "@/modules/taxiya/constants";
import type {
  DriverAccountStatus,
  LandmarkCategory,
  LandmarkStatus,
  PermitValidityState,
  SupportTicketStatus,
  TaxiyaCompany,
  TaxiyaDriverRecord,
  TaxiyaLandmarkRecord,
  TaxiyaLocality,
  TaxiyaPageData,
  TaxiyaSupportTicketRecord,
  TaxiyaTripSummary,
  TaxiyaTripsDailyPoint,
  TaxiyaTripsDaysRange,
  TripStatus,
} from "@/modules/taxiya/types";

const MISSING_ADMIN_ENV_ERROR =
  "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local. Completá las variables del entorno y reiniciá el servidor.";

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toDriverStatus(value: unknown): DriverAccountStatus {
  if (
    value === "pending" ||
    value === "active" ||
    value === "suspended" ||
    value === "revoked"
  ) {
    return value;
  }
  return "pending";
}

function toLandmarkStatus(value: unknown): LandmarkStatus {
  if (value === "approved" || value === "rejected") {
    return value;
  }
  return "pending";
}

function toLandmarkCategory(value: unknown): LandmarkCategory {
  if (
    value === "health" ||
    value === "education" ||
    value === "commerce" ||
    value === "transport" ||
    value === "neighborhood" ||
    value === "public_space" ||
    value === "personal"
  ) {
    return value;
  }
  return "commerce";
}

function toTicketStatus(value: unknown): SupportTicketStatus {
  if (value === "in_review" || value === "resolved") {
    return value;
  }
  return "open";
}

function toTripStatus(value: unknown): TripStatus {
  if (
    value === "searching" ||
    value === "accepted" ||
    value === "arriving" ||
    value === "in_progress" ||
    value === "completed" ||
    value === "cancelled"
  ) {
    return value;
  }
  return "searching";
}

function parseDateOnlyUtcMs(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  return Date.UTC(year, month - 1, day);
}

function computePermitValidity(
  expiryDate: string,
  todayDateAR: string
): { daysLeft: number; state: PermitValidityState } {
  const todayMs = parseDateOnlyUtcMs(todayDateAR);
  const expiryMs = parseDateOnlyUtcMs(expiryDate);
  if (todayMs === null || expiryMs === null) {
    return { daysLeft: 0, state: "expiring_soon" };
  }
  const daysLeft = Math.round((expiryMs - todayMs) / (24 * 60 * 60 * 1000));
  if (daysLeft < 0) {
    return { daysLeft, state: "expired" };
  }
  if (daysLeft <= 30) {
    return { daysLeft, state: "expiring_soon" };
  }
  return { daysLeft, state: "valid" };
}

function buildDateWindow(todayDateAR: string, days: number): string[] {
  const todayMs = parseDateOnlyUtcMs(todayDateAR) ?? Date.now();
  const result: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dt = new Date(todayMs - offset * 24 * 60 * 60 * 1000);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    result.push(`${y}-${m}-${d}`);
  }
  return result;
}

export async function getTaxiyaLocalitiesList(
  session: SuperadminSession
): Promise<QueryResult<TaxiyaLocality[]>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "taxiya");
    const { data, error } = await admin
      .from("localities")
      .select("id, name, province, radius_km, is_active, created_at")
      .order("name", { ascending: true });

    if (error) {
      return { ok: false, error: error.message, code: error.code };
    }

    const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
    return {
      ok: true,
      data: rows.map((row) => ({
        id: String(row.id ?? ""),
        name: String(row.name ?? ""),
        province: String(row.province ?? ""),
        radius_km: toNumber(row.radius_km, 15),
        is_active: Boolean(row.is_active),
        created_at: String(row.created_at ?? ""),
      })),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las localidades de TaxiYa.",
    };
  }
}

export async function getTaxiyaPageData(
  session: SuperadminSession,
  params: {
    localityId: string | null;
    tripsDays: TaxiyaTripsDaysRange;
  }
): Promise<QueryResult<TaxiyaPageData>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "taxiya");
    const nowIso = new Date().toISOString();
    const todayAR = toDateInputValueAR(nowIso);
    const minTripIso = new Date(
      Date.now() - (params.tripsDays + 1) * 24 * 60 * 60 * 1000
    ).toISOString();

    const [
      localitiesRes,
      companiesRes,
      profilesRes,
      driverDetailsRes,
      landmarksRes,
      ticketsRes,
      recentTripsRes,
    ] = await Promise.all([
      admin
        .from("localities")
        .select("id, name, province, radius_km, is_active, created_at")
        .order("name", { ascending: true }),
      admin
        .from("taxi_companies")
        .select(
          "id, locality_id, name, badge_color, logo_url, is_active, created_at"
        )
        .order("name", { ascending: true }),
      admin
        .from("profiles")
        .select(
          "id, role, locality_id, full_name, phone, email, account_status, subscription_tier, created_at, updated_at"
        ),
      admin
        .from("driver_details")
        .select(
          "user_id, company_id, dni, selfie_url, license_front_url, license_back_url, municipal_permit_url, permit_expiry_date, car_photo_url, car_brand, car_model, car_color, car_type, plate_number, municipal_mobile_num, show_plate_public, show_permit_public, is_online, last_location_at, rating_avg, total_trips, updated_at"
        )
        .order("updated_at", { ascending: false }),
      admin
        .from("landmarks")
        .select(
          "id, locality_id, created_by, name, category, location, is_public, status, created_at"
        )
        .order("created_at", { ascending: false }),
      admin
        .from("support_tickets")
        .select(
          "id, user_id, locality_id, trip_id, category, description, is_emergency, status, created_at"
        )
        .order("created_at", { ascending: false }),
      admin
        .from("trips")
        .select(
          "id, locality_id, status, origin_address, dest_address, is_round_trip, wait_minutes, cancel_reason, created_at, accepted_at, started_at, completed_at"
        )
        .gte("created_at", minTripIso)
        .order("created_at", { ascending: false }),
    ]);

    if (localitiesRes.error) {
      return {
        ok: false,
        error: `Error al leer taxiya.localities: ${localitiesRes.error.message}`,
        code: localitiesRes.error.code,
      };
    }
    if (companiesRes.error) {
      return {
        ok: false,
        error: `Error al leer taxiya.taxi_companies: ${companiesRes.error.message}`,
        code: companiesRes.error.code,
      };
    }
    if (profilesRes.error) {
      return {
        ok: false,
        error: `Error al leer taxiya.profiles: ${profilesRes.error.message}`,
        code: profilesRes.error.code,
      };
    }
    if (driverDetailsRes.error) {
      return {
        ok: false,
        error: `Error al leer taxiya.driver_details: ${driverDetailsRes.error.message}`,
        code: driverDetailsRes.error.code,
      };
    }
    if (landmarksRes.error) {
      return {
        ok: false,
        error: `Error al leer taxiya.landmarks: ${landmarksRes.error.message}`,
        code: landmarksRes.error.code,
      };
    }
    if (ticketsRes.error) {
      return {
        ok: false,
        error: `Error al leer taxiya.support_tickets: ${ticketsRes.error.message}`,
        code: ticketsRes.error.code,
      };
    }
    if (recentTripsRes.error) {
      return {
        ok: false,
        error: `Error al leer taxiya.trips: ${recentTripsRes.error.message}`,
        code: recentTripsRes.error.code,
      };
    }

    const localities: TaxiyaLocality[] = (
      Array.isArray(localitiesRes.data)
        ? (localitiesRes.data as Record<string, unknown>[])
        : []
    ).map((row) => ({
      id: String(row.id ?? ""),
      name: String(row.name ?? ""),
      province: String(row.province ?? ""),
      radius_km: toNumber(row.radius_km, 15),
      is_active: Boolean(row.is_active),
      created_at: String(row.created_at ?? ""),
    }));

    const localityNameMap = new Map<string, string>(
      localities.map((loc) => [loc.id, loc.name])
    );

    const rawProfiles = Array.isArray(profilesRes.data)
      ? (profilesRes.data as Record<string, unknown>[])
      : [];
    const profileMap = new Map<string, Record<string, unknown>>();
    for (const prof of rawProfiles) {
      const id = String(prof.id ?? "");
      if (id) profileMap.set(id, prof);
    }

    const rawDriverDetails = Array.isArray(driverDetailsRes.data)
      ? (driverDetailsRes.data as Record<string, unknown>[])
      : [];

    // Conteo global de choferes por empresa
    const driversCountByCompany = new Map<string, number>();
    for (const row of rawDriverDetails) {
      const companyId =
        typeof row.company_id === "string" && row.company_id.trim()
          ? row.company_id.trim()
          : null;
      if (companyId) {
        driversCountByCompany.set(
          companyId,
          (driversCountByCompany.get(companyId) ?? 0) + 1
        );
      }
    }

    const allCompanies: TaxiyaCompany[] = (
      Array.isArray(companiesRes.data)
        ? (companiesRes.data as Record<string, unknown>[])
        : []
    ).map((row) => {
      const id = String(row.id ?? "");
      const locId = String(row.locality_id ?? "");
      return {
        id,
        locality_id: locId,
        locality_name: localityNameMap.get(locId) ?? "Sin localidad",
        name: String(row.name ?? ""),
        badge_color: String(row.badge_color ?? "#0F6E6E"),
        logo_url:
          typeof row.logo_url === "string" && row.logo_url.trim()
            ? row.logo_url.trim()
            : null,
        is_active: Boolean(row.is_active),
        created_at: String(row.created_at ?? ""),
        drivers_count: driversCountByCompany.get(id) ?? 0,
      };
    });

    const companyMap = new Map<string, TaxiyaCompany>(
      allCompanies.map((c) => [c.id, c])
    );

    // Filtrar empresas por localidad si hay filtro activo
    const companies = params.localityId
      ? allCompanies.filter((c) => c.locality_id === params.localityId)
      : allCompanies;

    // Armar registros de conductores
    const allDrivers: TaxiyaDriverRecord[] = rawDriverDetails.map((row) => {
      const userId = String(row.user_id ?? "");
      const profile = profileMap.get(userId);
      const localityId =
        typeof profile?.locality_id === "string" && profile.locality_id.trim()
          ? profile.locality_id.trim()
          : null;
      const companyId =
        typeof row.company_id === "string" && row.company_id.trim()
          ? row.company_id.trim()
          : null;
      const company = companyId ? companyMap.get(companyId) : null;
      const permitExpiryDate = String(row.permit_expiry_date ?? "");
      const { daysLeft, state } = computePermitValidity(
        permitExpiryDate,
        todayAR
      );

      return {
        user_id: userId,
        full_name: String(profile?.full_name ?? "Conductor sin nombre"),
        phone: String(profile?.phone ?? ""),
        email:
          typeof profile?.email === "string" && profile.email.trim()
            ? profile.email.trim()
            : null,
        locality_id: localityId,
        locality_name: localityId
          ? (localityNameMap.get(localityId) ?? "Sin localidad")
          : "Sin localidad",
        account_status: toDriverStatus(profile?.account_status),
        subscription_tier: String(profile?.subscription_tier ?? "free"),
        profile_created_at: String(profile?.created_at ?? ""),
        company_id: companyId,
        company_name: company?.name ?? null,
        company_badge_color: company?.badge_color ?? null,
        dni: String(row.dni ?? ""),
        permit_expiry_date: permitExpiryDate,
        permit_days_left: daysLeft,
        permit_state: state,
        car_brand: String(row.car_brand ?? ""),
        car_model: String(row.car_model ?? ""),
        car_color: String(row.car_color ?? ""),
        car_type: String(row.car_type ?? "sedan"),
        plate_number: String(row.plate_number ?? ""),
        municipal_mobile_num:
          typeof row.municipal_mobile_num === "string" &&
          row.municipal_mobile_num.trim()
            ? row.municipal_mobile_num.trim()
            : null,
        show_plate_public: Boolean(row.show_plate_public),
        show_permit_public: Boolean(row.show_permit_public),
        is_online: Boolean(row.is_online),
        last_location_at:
          typeof row.last_location_at === "string"
            ? row.last_location_at
            : null,
        rating_avg: toNumber(row.rating_avg, 5),
        total_trips: toNumber(row.total_trips, 0),
        has_selfie: Boolean(
          typeof row.selfie_url === "string" && row.selfie_url.trim()
        ),
        has_license_front: Boolean(
          typeof row.license_front_url === "string" &&
            row.license_front_url.trim()
        ),
        has_license_back: Boolean(
          typeof row.license_back_url === "string" &&
            row.license_back_url.trim()
        ),
        has_municipal_permit: Boolean(
          typeof row.municipal_permit_url === "string" &&
            row.municipal_permit_url.trim()
        ),
        has_car_photo: Boolean(
          typeof row.car_photo_url === "string" && row.car_photo_url.trim()
        ),
        updated_at: String(row.updated_at ?? ""),
      };
    });

    const drivers = params.localityId
      ? allDrivers.filter((d) => d.locality_id === params.localityId)
      : allDrivers;

    // Ordenar conductores: pendientes primero, luego habilitación vencida/por vencer, luego en línea y nombre
    const statusPriority: Record<DriverAccountStatus, number> = {
      pending: 0,
      active: 1,
      suspended: 2,
      revoked: 3,
    };
    drivers.sort((a, b) => {
      if (statusPriority[a.account_status] !== statusPriority[b.account_status]) {
        return (
          statusPriority[a.account_status] - statusPriority[b.account_status]
        );
      }
      if (a.is_online !== b.is_online) {
        return a.is_online ? -1 : 1;
      }
      return a.full_name.localeCompare(b.full_name, "es-AR");
    });

    // Landmarks
    const rawLandmarks = Array.isArray(landmarksRes.data)
      ? (landmarksRes.data as Record<string, unknown>[])
      : [];
    const allLandmarks: TaxiyaLandmarkRecord[] = rawLandmarks.map((row) => {
      const locId = String(row.locality_id ?? "");
      const authorId = String(row.created_by ?? "");
      const author = profileMap.get(authorId);
      return {
        id: String(row.id ?? ""),
        locality_id: locId,
        locality_name: localityNameMap.get(locId) ?? "Sin localidad",
        created_by: authorId,
        author_name: String(author?.full_name ?? "Usuario"),
        name: String(row.name ?? ""),
        category: toLandmarkCategory(row.category),
        is_public: Boolean(row.is_public),
        status: toLandmarkStatus(row.status),
        coords: decodeEwkbPoint(
          typeof row.location === "string" ? row.location : null
        ),
        created_at: String(row.created_at ?? ""),
      };
    });

    const landmarks = params.localityId
      ? allLandmarks.filter((lm) => lm.locality_id === params.localityId)
      : allLandmarks;

    // Viajes recientes para gráfico + lookup de tickets
    const rawRecentTrips = Array.isArray(recentTripsRes.data)
      ? (recentTripsRes.data as Record<string, unknown>[])
      : [];
    const tripSummaryMap = new Map<string, TaxiyaTripSummary>();
    const mapTripSummary = (row: Record<string, unknown>): TaxiyaTripSummary => ({
      id: String(row.id ?? ""),
      locality_id: String(row.locality_id ?? ""),
      status: toTripStatus(row.status),
      origin_address: String(row.origin_address ?? ""),
      dest_address: String(row.dest_address ?? ""),
      is_round_trip: Boolean(row.is_round_trip),
      wait_minutes: toNumber(row.wait_minutes, 0),
      cancel_reason:
        typeof row.cancel_reason === "string" && row.cancel_reason.trim()
          ? row.cancel_reason.trim()
          : null,
      created_at: String(row.created_at ?? ""),
      accepted_at:
        typeof row.accepted_at === "string" ? row.accepted_at : null,
      started_at: typeof row.started_at === "string" ? row.started_at : null,
      completed_at:
        typeof row.completed_at === "string" ? row.completed_at : null,
    });

    for (const row of rawRecentTrips) {
      const summary = mapTripSummary(row);
      if (summary.id) tripSummaryMap.set(summary.id, summary);
    }

    // Si hay tickets referenciando viajes más antiguos que `tripsDays`, resolverlos en una consulta puntual
    const rawTickets = Array.isArray(ticketsRes.data)
      ? (ticketsRes.data as Record<string, unknown>[])
      : [];
    const missingTripIds = Array.from(
      new Set(
        rawTickets
          .map((t) => (typeof t.trip_id === "string" ? t.trip_id.trim() : ""))
          .filter((tid) => tid && !tripSummaryMap.has(tid))
      )
    );

    if (missingTripIds.length > 0) {
      const extraTripsRes = await admin
        .from("trips")
        .select(
          "id, locality_id, status, origin_address, dest_address, is_round_trip, wait_minutes, cancel_reason, created_at, accepted_at, started_at, completed_at"
        )
        .in("id", missingTripIds);

      if (!extraTripsRes.error && Array.isArray(extraTripsRes.data)) {
        for (const row of extraTripsRes.data as Record<string, unknown>[]) {
          const summary = mapTripSummary(row);
          if (summary.id) tripSummaryMap.set(summary.id, summary);
        }
      }
    }

    // Tickets de soporte priorizados
    const allTickets: TaxiyaSupportTicketRecord[] = rawTickets.map((row) => {
      const userId = String(row.user_id ?? "");
      const profile = profileMap.get(userId);
      const locId =
        typeof row.locality_id === "string" && row.locality_id.trim()
          ? row.locality_id.trim()
          : typeof profile?.locality_id === "string" &&
              profile.locality_id.trim()
            ? profile.locality_id.trim()
            : null;
      const tripId =
        typeof row.trip_id === "string" && row.trip_id.trim()
          ? row.trip_id.trim()
          : null;

      return {
        id: String(row.id ?? ""),
        user_id: userId,
        user_name: String(profile?.full_name ?? "Usuario"),
        user_phone:
          typeof profile?.phone === "string" && profile.phone.trim()
            ? profile.phone.trim()
            : null,
        user_email:
          typeof profile?.email === "string" && profile.email.trim()
            ? profile.email.trim()
            : null,
        user_role:
          typeof profile?.role === "string" ? profile.role : null,
        locality_id: locId,
        locality_name: locId
          ? (localityNameMap.get(locId) ?? "Sin localidad")
          : "Sin localidad",
        trip_id: tripId,
        trip: tripId ? (tripSummaryMap.get(tripId) ?? null) : null,
        category: String(row.category ?? "general"),
        description: String(row.description ?? ""),
        is_emergency: Boolean(row.is_emergency),
        status: toTicketStatus(row.status),
        created_at: String(row.created_at ?? ""),
      };
    });

    const tickets = params.localityId
      ? allTickets.filter((t) => t.locality_id === params.localityId)
      : allTickets;

    // Priorización obligatoria: emergencias abiertas primero, luego otros abiertos, luego resueltos; cada grupo por created_at DESC
    tickets.sort((a, b) => {
      const aOpenEmergency = a.status !== "resolved" && a.is_emergency ? 0 : 1;
      const bOpenEmergency = b.status !== "resolved" && b.is_emergency ? 0 : 1;
      if (aOpenEmergency !== bOpenEmergency) {
        return aOpenEmergency - bOpenEmergency;
      }
      const aOpen = a.status !== "resolved" ? 0 : 1;
      const bOpen = b.status !== "resolved" ? 0 : 1;
      if (aOpen !== bOpen) {
        return aOpen - bOpen;
      }
      return b.created_at.localeCompare(a.created_at);
    });

    // Serie diaria de viajes en el rango (14 o 30 días)
    const dateWindow = buildDateWindow(todayAR, params.tripsDays);
    const dailyMap = new Map<string, TaxiyaTripsDailyPoint>(
      dateWindow.map((tripDate) => [
        tripDate,
        { trip_date: tripDate, completed: 0, cancelled: 0, other: 0, total: 0 },
      ])
    );

    let tripsInRangeTotal = 0;
    let tripsInRangeCompleted = 0;
    let tripsInRangeCancelled = 0;

    for (const row of rawRecentTrips) {
      const locId = String(row.locality_id ?? "");
      if (params.localityId && locId !== params.localityId) {
        continue;
      }
      const createdAt = String(row.created_at ?? "");
      if (!createdAt) continue;
      const dayKey = toDateInputValueAR(createdAt);
      const bucket = dailyMap.get(dayKey);
      if (!bucket) continue;

      const status = toTripStatus(row.status);
      bucket.total += 1;
      tripsInRangeTotal += 1;

      if (status === "completed") {
        bucket.completed += 1;
        tripsInRangeCompleted += 1;
      } else if (status === "cancelled") {
        bucket.cancelled += 1;
        tripsInRangeCancelled += 1;
      } else {
        bucket.other += 1;
      }
    }

    const tripsSeries = dateWindow.map((day) => dailyMap.get(day)!);

    // Métricas resumen
    const onlineDriversCount = drivers.filter((d) => d.is_online).length;
    const totalDriversCount = drivers.length;
    const pendingDriversCount = drivers.filter(
      (d) => d.account_status === "pending"
    ).length;
    const expiringPermitsCount = drivers.filter(
      (d) => d.permit_state === "expired" || d.permit_state === "expiring_soon"
    ).length;
    const pendingPublicLandmarksCount = landmarks.filter(
      (lm) => lm.is_public && lm.status === "pending"
    ).length;
    const openTicketsCount = tickets.filter(
      (t) => t.status !== "resolved"
    ).length;
    const openEmergencyTicketsCount = tickets.filter(
      (t) => t.status !== "resolved" && t.is_emergency
    ).length;

    return {
      ok: true,
      data: {
        localities,
        companies,
        drivers,
        landmarks,
        tickets,
        tripsSeries,
        summary: {
          onlineDriversCount,
          totalDriversCount,
          pendingDriversCount,
          expiringPermitsCount,
          pendingPublicLandmarksCount,
          openTicketsCount,
          openEmergencyTicketsCount,
          tripsInRangeTotal,
          tripsInRangeCompleted,
          tripsInRangeCancelled,
        },
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo cargar el módulo operativo de TaxiYa.",
    };
  }
}
