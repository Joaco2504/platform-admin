import { NextResponse } from "next/server";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { driverDocsRequestSchema } from "@/modules/taxiya/schemas";
import {
  createTaxiyaPrivateSignedUrl,
  resolveTaxiyaCarPhotoUrl,
  TAXIYA_SIGNED_URL_TTL_SECONDS,
} from "@/modules/taxiya/storage";
import type { DriverSignedDocsPayload } from "@/modules/taxiya/types";

export async function POST(request: Request) {
  try {
    const session = await requireSuperadminOrThrow();
    const body: unknown = await request.json().catch(() => null);
    const parsed = driverDocsRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Falta un identificador de conductor válido.",
        },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const { data: driver, error } = await admin
      .from("driver_details")
      .select(
        "user_id, selfie_url, license_front_url, license_back_url, municipal_permit_url, car_photo_url"
      )
      .eq("user_id", parsed.data.user_id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: `No se pudo leer el legajo del conductor: ${error.message}` },
        { status: 500 }
      );
    }

    if (!driver) {
      return NextResponse.json(
        { error: "No se encontró el legajo de este conductor." },
        { status: 404 }
      );
    }

    const row = driver as Record<string, unknown>;

    const [
      selfieUrl,
      licenseFrontUrl,
      licenseBackUrl,
      municipalPermitUrl,
      carPhotoUrl,
    ] = await Promise.all([
      createTaxiyaPrivateSignedUrl(
        admin,
        typeof row.selfie_url === "string" ? row.selfie_url : null
      ),
      createTaxiyaPrivateSignedUrl(
        admin,
        typeof row.license_front_url === "string" ? row.license_front_url : null
      ),
      createTaxiyaPrivateSignedUrl(
        admin,
        typeof row.license_back_url === "string" ? row.license_back_url : null
      ),
      createTaxiyaPrivateSignedUrl(
        admin,
        typeof row.municipal_permit_url === "string"
          ? row.municipal_permit_url
          : null
      ),
      resolveTaxiyaCarPhotoUrl(
        admin,
        typeof row.car_photo_url === "string" ? row.car_photo_url : null
      ),
    ]);

    const payload: DriverSignedDocsPayload = {
      user_id: parsed.data.user_id,
      generated_at: new Date().toISOString(),
      expires_in_seconds: TAXIYA_SIGNED_URL_TTL_SECONDS,
      documents: {
        selfie_url: selfieUrl,
        license_front_url: licenseFrontUrl,
        license_back_url: licenseBackUrl,
        municipal_permit_url: municipalPermitUrl,
        car_photo_url: carPhotoUrl,
      },
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (err) {
    if (err instanceof SuperadminAuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudieron generar las vistas firmadas del legajo.",
      },
      { status: 500 }
    );
  }
}
