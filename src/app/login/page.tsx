import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

const ERROR_MESSAGES: Record<string, string> = {
  "sin-permisos":
    "Tu cuenta no tiene permisos de superadministrador. Contactá al responsable del estudio.",
  verificacion:
    "No se pudo verificar el permiso en core.profiles. Revisá la conexión y probá de nuevo.",
  configuracion:
    "Faltan las variables de Supabase en el entorno. Completá .env.local según .env.example.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const isConfigured = hasSupabasePublicEnv();

  if (isConfigured && !params.error) {
    try {
      const supabase = await createSupabaseServerClient("core");
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("is_superadmin")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.is_superadmin === true) {
          redirect("/");
        }
      }
    } catch {
      // Si falla la comprobación previa, se muestra el formulario de ingreso.
    }
  }

  const initialErrorMessage = params.error
    ? (ERROR_MESSAGES[params.error] ?? "Tu sesión venció. Volvé a iniciar sesión.")
    : null;

  return (
    <LoginForm
      initialErrorMessage={initialErrorMessage}
      isConfigured={isConfigured}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-xl border border-border bg-card" />
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
