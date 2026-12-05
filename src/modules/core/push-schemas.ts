import { z } from "zod";

export const PUSH_TITLE_MAX_LENGTH = 80;
export const PUSH_BODY_MAX_LENGTH = 240;

export const PUSH_TIER_OPTIONS = [
  { value: "all", label: "Todos los planes" },
  { value: "free", label: "Gratis" },
  { value: "no_ads", label: "Sin anuncios" },
  { value: "premium", label: "Premium" },
] as const;

export const PUSH_LOG_STATUS_FILTER_OPTIONS = [
  { value: "all", label: "Todos los estados" },
  { value: "completed", label: "Completado" },
  { value: "partial", label: "Parcial" },
  { value: "failed", label: "Fallido" },
  { value: "dry_run", label: "Simulación" },
] as const;

export const pushTierFilterSchema = z.enum(["all", "free", "no_ads", "premium"]);

export const pushAudienceFilterSchema = z.object({
  appId: z.string().trim().min(1, "Seleccioná una aplicación.").default("all"),
  localityId: z.string().trim().min(1, "Seleccioná una localidad.").default("all"),
  tier: pushTierFilterSchema.default("all"),
  respectTaxiyaPromoPreference: z.boolean().default(true),
});

const RESERVED_FCM_DATA_KEYS = new Set([
  "from",
  "notification",
  "message_type",
]);

function isReservedFcmDataKey(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    RESERVED_FCM_DATA_KEYS.has(lower) ||
    lower.startsWith("google.") ||
    lower.startsWith("gcm.")
  );
}

export type ParsePushDataResult =
  | { ok: true; data: Record<string, string> }
  | { ok: false; error: string };

/**
 * Valida y convierte el texto JSON del campo `data` en un mapa plano
 * de pares clave-valor de tipo `string`, compatible con FCM.
 */
export function parsePushDataJson(raw: string | undefined): ParsePushDataResult {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { ok: true, data: {} };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: "El payload data debe ser un objeto JSON válido.",
    };
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    Array.isArray(parsed)
  ) {
    return {
      ok: false,
      error: "El payload data debe ser un objeto JSON de pares clave-valor.",
    };
  }

  const record: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) {
    const cleanKey = key.trim();
    if (!cleanKey) {
      return {
        ok: false,
        error: "Todas las claves del payload data deben tener nombre.",
      };
    }
    if (isReservedFcmDataKey(cleanKey)) {
      return {
        ok: false,
        error: `La clave "${cleanKey}" está reservada por Firebase Cloud Messaging.`,
      };
    }
    if (typeof value !== "string") {
      return {
        ok: false,
        error: `El valor de "${cleanKey}" debe ser texto (string).`,
      };
    }
    record[cleanKey] = value;
  }

  return { ok: true, data: record };
}

export const sendPushCampaignSchema = z
  .object({
    appId: z.string().trim().min(1, "Seleccioná una aplicación."),
    localityId: z.string().trim().min(1, "Seleccioná una localidad."),
    tier: pushTierFilterSchema,
    respectTaxiyaPromoPreference: z.boolean(),
    title: z
      .string()
      .trim()
      .min(1, "Ingresá un título para la notificación.")
      .max(
        PUSH_TITLE_MAX_LENGTH,
        `El título no puede superar los ${PUSH_TITLE_MAX_LENGTH} caracteres.`
      ),
    body: z
      .string()
      .trim()
      .min(1, "Ingresá un mensaje para la notificación.")
      .max(
        PUSH_BODY_MAX_LENGTH,
        `El mensaje no puede superar los ${PUSH_BODY_MAX_LENGTH} caracteres.`
      ),
    dataJson: z.string().optional().default(""),
    dryRun: z.boolean().default(false),
  })
  .superRefine((values, ctx) => {
    const parsedData = parsePushDataJson(values.dataJson);
    if (!parsedData.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataJson"],
        message: parsedData.error,
      });
    }
  });

export type PushAudienceFilterValues = z.infer<typeof pushAudienceFilterSchema>;
export type SendPushCampaignValues = z.infer<typeof sendPushCampaignSchema>;
