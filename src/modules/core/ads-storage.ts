import "server-only";
import type { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export const CORE_PUBLIC_BUCKET = "core_public";
export const MAX_SERVER_UPLOAD_BYTES = 100 * 1024; // 100 KB respaldo en servidor

/**
 * Extrae el path interno del objeto únicamente si la URL pertenece
 * al bucket `core_public` de este proyecto de Supabase.
 */
export function extractCorePublicObjectPath(
  imageUrl: string | null | undefined
): string | null {
  if (!imageUrl) {
    return null;
  }

  try {
    const { url: supabaseUrl } = getSupabasePublicEnv();
    const expectedOrigin = new URL(supabaseUrl).origin;
    const parsed = new URL(imageUrl);

    if (parsed.origin !== expectedOrigin) {
      return null;
    }

    const prefix = `/storage/v1/object/public/${CORE_PUBLIC_BUCKET}/`;
    if (!parsed.pathname.startsWith(prefix)) {
      return null;
    }

    const rawPath = parsed.pathname.slice(prefix.length);
    const decodedPath = decodeURIComponent(rawPath).trim();
    if (!decodedPath || decodedPath.includes("..")) {
      return null;
    }

    return decodedPath;
  } catch {
    return null;
  }
}

/**
 * Intenta eliminar un objeto del bucket `core_public` sin interrumpir
 * la operación principal si el archivo no existe o pertenece a otro origen.
 */
export async function tryDeleteCorePublicImage(
  admin: Pick<ReturnType<typeof createSupabaseAdminClient>, "storage">,
  imageUrl: string | null | undefined
): Promise<void> {
  const objectPath = extractCorePublicObjectPath(imageUrl);
  if (!objectPath) {
    return;
  }

  try {
    await admin.storage.from(CORE_PUBLIC_BUCKET).remove([objectPath]);
  } catch {
    // Limpieza best-effort para no romper la mutación principal.
  }
}

export function isValidWebpMagicBytes(buffer: Uint8Array): boolean {
  if (buffer.byteLength < 12) {
    return false;
  }
  const riff =
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46;
  const webp =
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50;
  return riff && webp;
}
