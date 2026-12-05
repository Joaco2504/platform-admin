"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Ingresá tu correo.")
    .email("Ingresá un correo válido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres."),
});

export interface LoginActionState {
  error: string | null;
}

export async function signInAction(
  credentials: z.infer<typeof loginSchema>
): Promise<LoginActionState> {
  if (!hasSupabasePublicEnv()) {
    return {
      error:
        "Faltan las variables de Supabase en el servidor. Completá .env.local según .env.example.",
    };
  }

  const parsed = loginSchema.safeParse(credentials);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      error: firstIssue?.message ?? "Revisá los datos ingresados.",
    };
  }

  const supabase = await createSupabaseServerClient("core");

  const { data, error: signInError } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (signInError || !data.user) {
    return {
      error: "Credenciales inválidas. Verificá el correo y la contraseña.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, is_superadmin")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    await supabase.auth.signOut();
    return {
      error:
        "No se pudo verificar el rol en core.profiles. Revisá la conexión y probá de nuevo.",
    };
  }

  if (!profile || profile.is_superadmin !== true) {
    await supabase.auth.signOut();
    return {
      error:
        "Tu cuenta no tiene permisos de superadministrador. Contactá al responsable del estudio.",
    };
  }

  redirect("/");
}

export async function signOutAction(): Promise<void> {
  if (hasSupabasePublicEnv()) {
    const supabase = await createSupabaseServerClient("core");
    await supabase.auth.signOut();
  }
  redirect("/login");
}
