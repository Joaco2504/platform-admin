import { z } from "zod";

const SLUG_REGEX = /^[a-z0-9_]+$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const adPackageFormSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2, "Ingresá un slug de al menos 2 caracteres.")
    .max(64, "El slug no puede superar 64 caracteres.")
    .regex(
      SLUG_REGEX,
      "Usá solo minúsculas, números y guion bajo (ejemplo: red_multiapp)."
    ),
  name: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre del paquete.")
    .max(100, "El nombre no puede superar 100 caracteres."),
  description: z
    .string()
    .trim()
    .max(300, "La descripción no puede superar 300 caracteres.")
    .optional()
    .or(z.literal("")),
  max_apps: z
    .number({ message: "Ingresá un número entero." })
    .int("Debe ser un número entero.")
    .min(1, "Debe permitir al menos 1 aplicación.")
    .max(50, "No puede superar 50 aplicaciones."),
  suggested_price_usd: z
    .number({ message: "Ingresá un monto numérico." })
    .min(0, "El precio sugerido no puede ser negativo.")
    .max(100000, "Revisá el precio ingresado."),
  priority_weight: z
    .number({ message: "Ingresá un peso entero." })
    .int("Debe ser un número entero.")
    .min(1, "El peso mínimo es 1.")
    .max(100, "El peso máximo es 100."),
  is_active: z.boolean(),
});

export type AdPackageFormValues = z.infer<typeof adPackageFormSchema>;

export const toggleAdPackageSchema = z.object({
  id: z.string().trim().min(1, "Falta el identificador del paquete."),
  is_active: z.boolean(),
});

export const advertiserFormSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(UUID_REGEX, "Identificador de anunciante inválido.")
    .optional()
    .or(z.literal("")),
  business_name: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre comercial del anunciante.")
    .max(120, "El nombre comercial no puede superar 120 caracteres."),
  contact_name: z
    .string()
    .trim()
    .max(100, "El nombre de contacto no puede superar 100 caracteres.")
    .optional()
    .or(z.literal("")),
  whatsapp: z
    .string()
    .trim()
    .max(40, "El número de WhatsApp no puede superar 40 caracteres.")
    .optional()
    .or(z.literal("")),
  locality_id: z.string().trim().optional().or(z.literal("")),
  billing_status: z.enum(["active", "pending", "paused"]),
  notes: z
    .string()
    .trim()
    .max(500, "Las notas no pueden superar 500 caracteres.")
    .optional()
    .or(z.literal("")),
});

export type AdvertiserFormValues = z.infer<typeof advertiserFormSchema>;

export const changeAdvertiserBillingSchema = z.object({
  id: z.string().trim().regex(UUID_REGEX, "Identificador de anunciante inválido."),
  billing_status: z.enum(["active", "pending", "paused"]),
});

export const campaignFormSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(UUID_REGEX, "Identificador de campaña inválido.")
      .optional()
      .or(z.literal("")),
    title: z
      .string()
      .trim()
      .min(2, "Ingresá el título de la campaña.")
      .max(120, "El título no puede superar 120 caracteres."),
    is_house_ad: z.boolean(),
    advertiser_id: z.string().trim().optional().or(z.literal("")),
    package_id: z.string().trim().optional().or(z.literal("")),
    image_url: z
      .string()
      .trim()
      .min(1, "Subí una imagen WebP o conservá una URL válida.")
      .refine(
        (val) => val.startsWith("https://") || val.startsWith("http://"),
        "La URL de la imagen debe comenzar con http:// o https://."
      ),
    placement: z.enum(["home_banner", "interstitial"]),
    action_type: z.enum(["whatsapp", "url", "deep_link", "none"]),
    action_value: z
      .string()
      .trim()
      .max(500, "El valor de acción no puede superar 500 caracteres.")
      .optional()
      .or(z.literal("")),
    priority_weight: z
      .number({ message: "Ingresá un peso entero." })
      .int("Debe ser un número entero.")
      .min(1, "El peso mínimo es 1.")
      .max(100, "El peso máximo es 100."),
    agreed_price: z
      .number({ message: "Ingresá un precio numérico." })
      .min(0, "El precio acordado no puede ser negativo.")
      .max(1000000, "Revisá el precio acordado."),
    currency: z
      .string()
      .trim()
      .min(3, "Ingresá el código de moneda (ejemplo: USD).")
      .max(10, "La moneda no puede superar 10 caracteres."),
    starts_at: z.string().trim().min(1, "Ingresá la fecha de inicio."),
    expires_at: z.string().trim().min(1, "Ingresá la fecha de vencimiento."),
    is_active: z.boolean(),
    target_app_ids: z
      .array(z.string().trim().min(1))
      .min(1, "Seleccioná al menos una aplicación destino."),
    all_localities: z.boolean(),
    target_locality_ids: z.array(z.string().trim().min(1)),
  })
  .superRefine((data, ctx) => {
    if (!data.is_house_ad && !data.advertiser_id?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["advertiser_id"],
        message: "Elegí un anunciante o activá Promoción cruzada interna.",
      });
    }

    if (data.advertiser_id?.trim() && !UUID_REGEX.test(data.advertiser_id.trim())) {
      ctx.addIssue({
        code: "custom",
        path: ["advertiser_id"],
        message: "El anunciante seleccionado no es válido.",
      });
    }

    if (data.action_type !== "none" && !data.action_value?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["action_value"],
        message: "Ingresá el destino de la acción.",
      });
    }

    if (!data.all_localities && data.target_locality_ids.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["target_locality_ids"],
        message:
          "Seleccioná al menos una localidad o activá Todas las localidades.",
      });
    }

    const startDate = new Date(data.starts_at);
    const endDate = new Date(data.expires_at);
    if (Number.isNaN(startDate.getTime())) {
      ctx.addIssue({
        code: "custom",
        path: ["starts_at"],
        message: "La fecha de inicio no es válida.",
      });
    }
    if (Number.isNaN(endDate.getTime())) {
      ctx.addIssue({
        code: "custom",
        path: ["expires_at"],
        message: "La fecha de vencimiento no es válida.",
      });
    }
    if (
      !Number.isNaN(startDate.getTime()) &&
      !Number.isNaN(endDate.getTime()) &&
      endDate.getTime() <= startDate.getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["expires_at"],
        message: "La fecha de vencimiento debe ser posterior a la de inicio.",
      });
    }
  });

export type CampaignFormValues = z.infer<typeof campaignFormSchema>;

export const toggleCampaignActiveSchema = z.object({
  id: z.string().trim().regex(UUID_REGEX, "Identificador de campaña inválido."),
  is_active: z.boolean(),
});

export const deleteCampaignSchema = z.object({
  id: z.string().trim().regex(UUID_REGEX, "Identificador de campaña inválido."),
});

export const finishCampaignSchema = z.object({
  id: z.string().trim().regex(UUID_REGEX, "Identificador de campaña inválido."),
});
