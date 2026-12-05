import imageCompression from "browser-image-compression";
import type { AdPlacement } from "@/modules/core/ads-types";

const MAX_TARGET_BYTES = 80 * 1024; // 80 KB
const ALLOWED_INPUT_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export type CompressAdImageResult =
  | {
      ok: true;
      file: File;
      originalBytes: number;
      compressedBytes: number;
    }
  | {
      ok: false;
      error: string;
    };

export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function toWebpFile(blob: Blob, originalName: string): File {
  const baseName = originalName.replace(/\.[^.]+$/, "") || "banner";
  return new File([blob], `${baseName}.webp`, { type: "image/webp" });
}

export async function compressAdImageToWebp(
  inputFile: File,
  placement: AdPlacement
): Promise<CompressAdImageResult> {
  if (!ALLOWED_INPUT_TYPES.has(inputFile.type.toLowerCase())) {
    return {
      ok: false,
      error: "Formato no admitido. Subí una imagen PNG, JPG o WebP.",
    };
  }

  const originalBytes = inputFile.size;
  const maxDimension = placement === "interstitial" ? 1440 : 1200;

  const passes = [
    { maxSizeMB: 0.078, maxWidthOrHeight: maxDimension, initialQuality: 0.82 },
    {
      maxSizeMB: 0.072,
      maxWidthOrHeight: Math.round(maxDimension * 0.82),
      initialQuality: 0.65,
    },
    {
      maxSizeMB: 0.066,
      maxWidthOrHeight: Math.round(maxDimension * 0.68),
      initialQuality: 0.5,
    },
  ];

  let lastBlob: Blob | null = null;

  for (const pass of passes) {
    try {
      const compressed = await imageCompression(inputFile, {
        maxSizeMB: pass.maxSizeMB,
        maxWidthOrHeight: pass.maxWidthOrHeight,
        initialQuality: pass.initialQuality,
        fileType: "image/webp",
        useWebWorker: true,
      });

      lastBlob = compressed;

      if (compressed.size <= MAX_TARGET_BYTES && compressed.type === "image/webp") {
        const webpFile = toWebpFile(compressed, inputFile.name);
        return {
          ok: true,
          file: webpFile,
          originalBytes,
          compressedBytes: webpFile.size,
        };
      }
    } catch {
      return {
        ok: false,
        error:
          "No se pudo comprimir la imagen en el navegador. Probá con otro archivo PNG, JPG o WebP.",
      };
    }
  }

  const finalSize = lastBlob ? formatKb(lastBlob.size) : "más de 80 KB";
  return {
    ok: false,
    error: `La imagen comprimida pesa ${finalSize} y supera el límite de 80 KB. Subí un diseño más simple o con menos detalle.`,
  };
}
