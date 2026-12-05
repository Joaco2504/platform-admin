export type TaxiyaTab = "conductores" | "empresas" | "puntos" | "soporte";

export type TaxiyaTripsDaysRange = 14 | 30;

export type DriverAccountStatus =
  | "pending"
  | "active"
  | "suspended"
  | "revoked";

export type PermitValidityState = "expired" | "expiring_soon" | "valid";

export type LandmarkStatus = "pending" | "approved" | "rejected";

export type LandmarkCategory =
  | "health"
  | "education"
  | "commerce"
  | "transport"
  | "neighborhood"
  | "public_space"
  | "personal";

export type SupportTicketStatus = "open" | "in_review" | "resolved";

export type TripStatus =
  | "searching"
  | "accepted"
  | "arriving"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface TaxiyaLocality {
  id: string;
  name: string;
  province: string;
  radius_km: number;
  is_active: boolean;
  created_at: string;
}

export interface TaxiyaCompany {
  id: string;
  locality_id: string;
  locality_name: string;
  name: string;
  badge_color: string;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  drivers_count: number;
}

export interface TaxiyaDriverRecord {
  user_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  locality_id: string | null;
  locality_name: string;
  account_status: DriverAccountStatus;
  subscription_tier: string;
  profile_created_at: string;
  company_id: string | null;
  company_name: string | null;
  company_badge_color: string | null;
  dni: string;
  permit_expiry_date: string;
  permit_days_left: number;
  permit_state: PermitValidityState;
  car_brand: string;
  car_model: string;
  car_color: string;
  car_type: string;
  plate_number: string;
  municipal_mobile_num: string | null;
  show_plate_public: boolean;
  show_permit_public: boolean;
  is_online: boolean;
  last_location_at: string | null;
  rating_avg: number;
  total_trips: number;
  has_selfie: boolean;
  has_license_front: boolean;
  has_license_back: boolean;
  has_municipal_permit: boolean;
  has_car_photo: boolean;
  updated_at: string;
}

export interface TaxiyaLandmarkRecord {
  id: string;
  locality_id: string;
  locality_name: string;
  created_by: string;
  author_name: string;
  name: string;
  category: LandmarkCategory;
  is_public: boolean;
  status: LandmarkStatus;
  coords: { lat: number; lng: number } | null;
  created_at: string;
}

export interface TaxiyaTripSummary {
  id: string;
  locality_id: string;
  status: TripStatus;
  origin_address: string;
  dest_address: string;
  is_round_trip: boolean;
  wait_minutes: number;
  cancel_reason: string | null;
  created_at: string;
  accepted_at: string | null;
  started_at: string | null;
  completed_at: string | null;
}

export interface TaxiyaSupportTicketRecord {
  id: string;
  user_id: string;
  user_name: string;
  user_phone: string | null;
  user_email: string | null;
  user_role: string | null;
  locality_id: string | null;
  locality_name: string;
  trip_id: string | null;
  trip: TaxiyaTripSummary | null;
  category: string;
  description: string;
  is_emergency: boolean;
  status: SupportTicketStatus;
  created_at: string;
}

export interface TaxiyaTripsDailyPoint {
  trip_date: string;
  completed: number;
  cancelled: number;
  other: number;
  total: number;
}

export interface TaxiyaSummaryMetrics {
  onlineDriversCount: number;
  totalDriversCount: number;
  pendingDriversCount: number;
  expiringPermitsCount: number;
  pendingPublicLandmarksCount: number;
  openTicketsCount: number;
  openEmergencyTicketsCount: number;
  tripsInRangeTotal: number;
  tripsInRangeCompleted: number;
  tripsInRangeCancelled: number;
}

export interface TaxiyaPageData {
  localities: TaxiyaLocality[];
  companies: TaxiyaCompany[];
  drivers: TaxiyaDriverRecord[];
  landmarks: TaxiyaLandmarkRecord[];
  tickets: TaxiyaSupportTicketRecord[];
  tripsSeries: TaxiyaTripsDailyPoint[];
  summary: TaxiyaSummaryMetrics;
}

export interface DriverSignedDocsPayload {
  user_id: string;
  generated_at: string;
  expires_in_seconds: number;
  documents: {
    selfie_url: string | null;
    license_front_url: string | null;
    license_back_url: string | null;
    municipal_permit_url: string | null;
    car_photo_url: string | null;
  };
}
