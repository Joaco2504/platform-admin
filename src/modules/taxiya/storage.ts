import "server-only";
import type { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export const TAXIYA_PRIVATE_BUCKET = "taxiya_private";
export const TAXIYA_PUBLIC_BUCKET = "taxiya_public";
export const TAXIYA_SIGNED_URL_TTL_SECONDS = 60;
export const TAXIYA_MAX_LOGO_UPLOAD_BYTES = 100 * 1024; // 100 KB respaldo en servidor

/**
 * Normaliza una ruta almacenada en `taxiya.driver_details` o `taxiya.taxi_companies`
 * ya sea ruta relativa (`<uuid>/selfie.png`) o URL completa de Supabase Storage,
 * devolviendo el path interno del objeto dentro del bucket esperado.
 */
export function normalizeBucketObjectPath(
  rawValue: string | null | undefined,
  bucketName: string
): string | null {
  if (!rawValue) {
    return null;
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const { url: supabaseUrl } = getSupabasePublicEnv();
      const expectedOrigin = new URL(supabaseUrl).origin;
      const parsed = new URL(trimmed);

      if (parsed.origin !== expectedOrigin) {
        return null;
      }

      const prefixes = [
        `/storage/v1/object/public/${bucketName}/`,
        `/storage/v1/object/authenticated/${bucketName}/`,
        `/storage/v1/object/sign/${bucketName}/`,
        `/storage/v1/object/${bucketName}/`,
      ];

      for (const prefix of prefixes) {
        if (parsed.pathname.startsWith(prefix)) {
          const extracted = decodeURIComponent(
            parsed.pathname.slice(prefix.length)
          ).trim();
          if (!extracted || extracted.includes("..")) {
            return null;
          }
          return extracted;
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  const withoutLeadingSlash = trimmed.replace(/^\/+/, "");
  const withoutBucketPrefix = withoutLeadingSlash.startsWith(`${bucketName}/`)
    ? withoutLeadingSlash.slice(bucketName.length + 1)
    : withoutLeadingSlash;

  if (!withoutBucketPrefix || withoutBucketPrefix.includes("..")) {
    return null;
  }

  return withoutBucketPrefix;
}

/**
 * Genera una URL firmada temporal de 60 segundos para un documento privado
 * en el bucket `taxiya_private`. Nunca se guarda en caché estática.
 */
export async function createTaxiyaPrivateSignedUrl(
  admin: Pick<ReturnType<typeof createSupabaseAdminClient>, "storage">,
  rawValue: string | null | undefined
): Promise<string | null> {
  const objectPath = normalizeBucketObjectPath(rawValue, TAXIYA_PRIVATE_BUCKET);
  if (!objectPath) {
    return null;
  }

  const { data, error } = await admin.storage
    .from(TAXIYA_PRIVATE_BUCKET)
    .createSignedUrl(objectPath, TAXIYA_SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}

/**
 * Resuelve la foto del vehículo: en producción `car_photo_url` apunta a `taxiya_public`,
 * pero si contiene una ruta relativa de `taxiya_public` la construye, y si por
 * legado apuntara a `taxiya_private` genera URL firmada de 60 segundos.
 */
export async function resolveTaxiyaCarPhotoUrl(
  admin: Pick<ReturnType<typeof createSupabaseAdminClient>, "storage">,
  rawValue: string | null | undefined
): Promise<string | null> {
  if (!rawValue?.trim()) {
    return null;
  }
  const trimmed = rawValue.trim();

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    const privatePath = normalizeBucketObjectPath(
      trimmed,
      TAXIYA_PRIVATE_BUCKET
    );
    if (privatePath) {
      return createTaxiyaPrivateSignedUrl(admin, privatePath);
    }
    return trimmed;
  }

  const publicPath = normalizeBucketObjectPath(trimmed, TAXIYA_PUBLIC_BUCKET);
  if (!publicPath) {
    return null;
  }

  const { data } = admin.storage
    .from(TAXIYA_PUBLIC_BUCKET)
    .getPublicUrl(publicPath);

  return data.publicUrl || null;
}

/**
 * Extrae el path interno únicamente si pertenece a `taxiya_public/companies/...`
 * para limpieza segura al reemplazar un logotipo de empresa.
 */
export function extractTaxiyaCompanyLogoPath(
  logoUrl: string | null | undefined
): string | null {
  const path = normalizeBucketObjectPath(logoUrl, TAXIYA_PUBLIC_BUCKET);
  if (!path || !path.startsWith("companies/")) {
    return null;
  }
  return path;
}

export async function tryDeleteTaxiyaCompanyLogo(
  admin: Pick<ReturnType<typeof createSupabaseAdminClient>, "storage">,
  logoUrl: string | null | undefined
): Promise<void> {
  const objectPath = extractTaxiyaCompanyLogoPath(logoUrl);
  if (!objectPath) {
    return;
  }

  try {
    await admin.storage.from(TAXIYA_PUBLIC_BUCKET).remove([objectPath]);
  } catch {
    // Limpieza best-effort sin interrumpir la operación principal.
  }
}
