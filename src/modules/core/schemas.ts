import { z } from "zod";

const SLUG_REGEX = /^[a-z0-9_]+$/;
const SEMVER_REGEX = /^\d+\.\d+\.\d+$/;

const appStatusSchema = z.enum(["active", "maintenance", "disabled"]);

function validateConfigJson(raw: string, ctx: z.RefinementCtx) {
  const trimmed = raw.trim();
  if (!trimmed) {
    return;
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "La configuración debe ser un objeto JSON válido (por ejemplo {}).",
      });
    }
  } catch {
    ctx.addIssue({
      code: "custom",
      message: "El texto no es un JSON válido. Revisá llaves y comillas.",
    });
  }
}

export function parseConfigJson(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {};
  }
  const parsed: unknown = JSON.parse(trimmed);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("La configuración debe ser un objeto JSON válido.");
  }
  return parsed as Record<string, unknown>;
}

export const appFormSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2, "Ingresá un slug de al menos 2 caracteres.")
    .max(64, "El slug no puede superar 64 caracteres.")
    .regex(
      SLUG_REGEX,
      "Usá solo minúsculas, números y guion bajo (ejemplo: taxiya_pasajeros)."
    ),
  name: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre de la aplicación.")
    .max(100, "El nombre no puede superar 100 caracteres."),
  package_name: z
    .string()
    .trim()
    .max(160, "El paquete Android no puede superar 160 caracteres.")
    .optional()
    .or(z.literal("")),
  schema_name: z
    .string()
    .trim()
    .max(64, "El esquema no puede superar 64 caracteres.")
    .refine(
      (val) => val === "" || SLUG_REGEX.test(val),
      "El esquema solo admite minúsculas, números y guion bajo."
    )
    .optional()
    .or(z.literal("")),
  status: appStatusSchema,
  min_version: z
    .string()
    .trim()
    .regex(
      SEMVER_REGEX,
      "Usá formato semver simple con tres números (ejemplo: 1.0.0)."
    ),
  maintenance_message: z
    .string()
    .trim()
    .max(500, "El mensaje no puede superar 500 caracteres.")
    .optional()
    .or(z.literal("")),
  config_json: z.string().superRefine(validateConfigJson),
});

export type AppFormValues = z.infer<typeof appFormSchema>;

export const changeAppStatusSchema = z.object({
  id: z.string().trim().min(1, "Falta el identificador de la aplicación."),
  status: appStatusSchema,
  maintenance_message: z
    .string()
    .trim()
    .max(500, "El mensaje no puede superar 500 caracteres.")
    .optional()
    .nullable(),
});

export const localityFormSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2, "Ingresá un slug de al menos 2 caracteres.")
    .max(64, "El slug no puede superar 64 caracteres.")
    .regex(
      SLUG_REGEX,
      "Usá solo minúsculas, números y guion bajo (ejemplo: andalgala)."
    ),
  name: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre de la localidad.")
    .max(100, "El nombre no puede superar 100 caracteres."),
  province: z
    .string()
    .trim()
    .min(2, "Ingresá la provincia.")
    .max(100, "La provincia no puede superar 100 caracteres."),
  country: z
    .string()
    .trim()
    .min(2, "Ingresá el país o código ISO (ejemplo: AR).")
    .max(60, "El país no puede superar 60 caracteres."),
  is_active: z.boolean(),
});

export type LocalityFormValues = z.infer<typeof localityFormSchema>;

export const toggleLocalityStatusSchema = z.object({
  id: z.string().trim().min(1, "Falta el identificador de la localidad."),
  is_active: z.boolean(),
});

export const deleteSyncErrorSchema = z.object({
  id: z.string().trim().min(1, "Falta el identificador del error."),
});
