import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  requireSuperadminOrThrow,
  SuperadminAuthError,
} from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isValidWebpMagicBytes } from "@/modules/core/ads-storage";
import {
  TAXIYA_MAX_LOGO_UPLOAD_BYTES,
  TAXIYA_PUBLIC_BUCKET,
} from "@/modules/taxiya/storage";

export async function POST(request: Request) {
  try {
    const session = await requireSuperadminOrThrow();
    const formData = await request.formData();
    const entry = formData.get("file");

    if (!(entry instanceof File)) {
      return NextResponse.json(
        { error: "Adjuntá un logotipo en formato WebP para subir." },
        { status: 400 }
      );
    }

    if (entry.type !== "image/webp") {
      return NextResponse.json(
        { error: "El logotipo debe estar en formato image/webp." },
        { status: 400 }
      );
    }

    if (entry.size <= 0) {
      return NextResponse.json(
        { error: "El archivo está vacío. Elegí otra imagen." },
        { status: 400 }
      );
    }

    if (entry.size > TAXIYA_MAX_LOGO_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          error:
            "El archivo supera el límite de 100 KB en servidor. Comprimí el logotipo o usá una imagen más liviana.",
        },
        { status: 413 }
      );
    }

    const arrayBuffer = await entry.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (!isValidWebpMagicBytes(bytes)) {
      return NextResponse.json(
        {
          error:
            "El contenido binario no corresponde a un archivo WebP válido.",
        },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient(session, "taxiya");
    const objectPath = `companies/${randomUUID()}.webp`;

    const { error: uploadError } = await admin.storage
      .from(TAXIYA_PUBLIC_BUCKET)
      .upload(objectPath, bytes, {
        contentType: "image/webp",
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: `No se pudo subir el logotipo a taxiya_public: ${uploadError.message}`,
        },
        { status: 500 }
      );
    }

    const { data: publicData } = admin.storage
      .from(TAXIYA_PUBLIC_BUCKET)
      .getPublicUrl(objectPath);

    return NextResponse.json({
      url: publicData.publicUrl,
      path: objectPath,
      sizeBytes: bytes.byteLength,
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
            : "No se pudo procesar la subida del logotipo.",
      },
      { status: 500 }
    );
  }
}
