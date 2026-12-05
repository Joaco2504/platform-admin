import { z } from "zod";

const CONFIG_KEY_REGEX = /^[a-z0-9][a-z0-9._-]{1,79}$/;

export const appConfigFormSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2, "Ingresá una clave de al menos 2 caracteres.")
    .max(80, "La clave no puede superar 80 caracteres.")
    .regex(
      CONFIG_KEY_REGEX,
      "Usá solo minúsculas, números, guion bajo, punto o guion, sin espacios (ejemplo: free_daily_ai_limit)."
    ),
  value: z
    .string()
    .trim()
    .min(1, "Ingresá un valor para esta clave.")
    .max(2000, "El valor no puede superar 2.000 caracteres."),
  description: z
    .string()
    .trim()
    .max(500, "La descripción no puede superar 500 caracteres.")
    .optional()
    .or(z.literal("")),
});

export type AppConfigFormValues = z.infer<typeof appConfigFormSchema>;

export const deleteAppConfigSchema = z.object({
  key: z.string().trim().min(1, "Falta la clave de configuración."),
});
