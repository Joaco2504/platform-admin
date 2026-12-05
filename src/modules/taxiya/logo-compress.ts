import imageCompression from "browser-image-compression";

const MAX_LOGO_TARGET_BYTES = 80 * 1024; // 80 KB
const ALLOWED_INPUT_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

export type CompressLogoResult =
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

function toWebpLogoFile(blob: Blob, originalName: string): File {
  const baseName = originalName.replace(/\.[^.]+$/, "") || "logo";
  return new File([blob], `${baseName}.webp`, { type: "image/webp" });
}

export async function compressCompanyLogoToWebp(
  inputFile: File
): Promise<CompressLogoResult> {
  if (!ALLOWED_INPUT_TYPES.has(inputFile.type.toLowerCase())) {
    return {
      ok: false,
      error: "Formato no admitido. Subí un logotipo PNG, JPG o WebP.",
    };
  }

  const originalBytes = inputFile.size;
  const passes = [
    { maxSizeMB: 0.075, maxWidthOrHeight: 512, initialQuality: 0.85 },
    { maxSizeMB: 0.068, maxWidthOrHeight: 384, initialQuality: 0.7 },
    { maxSizeMB: 0.06, maxWidthOrHeight: 256, initialQuality: 0.55 },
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

      if (
        compressed.size <= MAX_LOGO_TARGET_BYTES &&
        compressed.type === "image/webp"
      ) {
        const webpFile = toWebpLogoFile(compressed, inputFile.name);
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
          "No se pudo comprimir el logotipo en el navegador. Probá con otro archivo PNG, JPG o WebP.",
      };
    }
  }

  const finalKb = lastBlob
    ? `${(lastBlob.size / 1024).toFixed(1)} KB`
    : "más de 80 KB";
  return {
    ok: false,
    error: `El logotipo comprimido pesa ${finalKb} y supera el límite de 80 KB. Probá con una imagen más simple.`,
  };
}
