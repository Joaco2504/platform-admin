import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const DATE_INPUT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const uuidString = (message: string) =>
  z.string().trim().regex(UUID_REGEX, message);

export const driverStatusEnum = z.enum([
  "pending",
  "active",
  "suspended",
  "revoked",
]);

export const landmarkStatusEnum = z.enum(["pending", "approved", "rejected"]);

export const landmarkCategoryEnum = z.enum([
  "health",
  "education",
  "commerce",
  "transport",
  "neighborhood",
  "public_space",
  "personal",
]);

export const supportTicketStatusEnum = z.enum([
  "open",
  "in_review",
  "resolved",
]);

export const updateDriverAssignmentSchema = z.object({
  user_id: uuidString("El identificador del conductor no es válido."),
  company_id: z
    .string()
    .trim()
    .nullable()
    .refine(
      (val) => val === null || val === "" || UUID_REGEX.test(val),
      "Elegí una empresa válida o dejalo como independiente."
    ),
  permit_expiry_date: z
    .string()
    .trim()
    .regex(
      DATE_INPUT_REGEX,
      "Ingresá una fecha de vencimiento válida (AAAA-MM-DD)."
    ),
});

export type UpdateDriverAssignmentInput = z.infer<
  typeof updateDriverAssignmentSchema
>;

export const moderateDriverStatusSchema = z.object({
  user_id: uuidString("El identificador del conductor no es válido."),
  status: driverStatusEnum,
});

export type ModerateDriverStatusInput = z.infer<
  typeof moderateDriverStatusSchema
>;

export const companyFormSchema = z.object({
  id: z.string().trim().optional().or(z.literal("")),
  name: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre de la empresa (mínimo 2 caracteres).")
    .max(100, "El nombre no puede superar 100 caracteres."),
  locality_id: uuidString("Seleccioná una localidad operativa."),
  badge_color: z
    .string()
    .trim()
    .regex(
      HEX_COLOR_REGEX,
      "Ingresá un color hexadecimal válido (ejemplo: #0284C7)."
    ),
  logo_url: z
    .string()
    .trim()
    .max(600, "La URL del logotipo es demasiado larga.")
    .refine(
      (val) =>
        val === "" || val.startsWith("https://") || val.startsWith("http://"),
      "La URL del logotipo debe comenzar con https:// o http://."
    )
    .optional()
    .or(z.literal("")),
  is_active: z.boolean(),
});

export type CompanyFormValues = z.infer<typeof companyFormSchema>;

export const toggleCompanyStatusSchema = z.object({
  id: uuidString("El identificador de la empresa no es válido."),
  is_active: z.boolean(),
});

export const moderateLandmarkSchema = z.object({
  id: uuidString("El identificador del punto de referencia no es válido."),
  status: landmarkStatusEnum,
});

export const updateLandmarkSchema = z.object({
  id: uuidString("El identificador del punto de referencia no es válido."),
  name: z
    .string()
    .trim()
    .min(2, "Ingresá un nombre de al menos 2 caracteres.")
    .max(120, "El nombre no puede superar 120 caracteres."),
  category: landmarkCategoryEnum,
});

export type UpdateLandmarkValues = z.infer<typeof updateLandmarkSchema>;

export const deleteLandmarkSchema = z.object({
  id: uuidString("El identificador del punto de referencia no es válido."),
});

export const updateSupportTicketStatusSchema = z.object({
  id: uuidString("El identificador del ticket no es válido."),
  status: supportTicketStatusEnum,
});

export const driverDocsRequestSchema = z.object({
  user_id: uuidString("El identificador del conductor no es válido."),
});
