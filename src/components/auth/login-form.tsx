"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "cn";
import { signInAction } from "@/app/login/actions";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { ErrorState } from "@/components/aurora/error-state";
import { Label } from "@/components/ui/label";

const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Ingresá tu correo.")
    .email("Ingresá un correo válido."),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres."),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

interface LoginFormProps {
  initialErrorMessage: string | null;
  isConfigured: boolean;
}

export function LoginForm({
  initialErrorMessage,
  isConfigured,
}: LoginFormProps) {
  const [serverError, setServerError] = React.useState<string | null>(
    initialErrorMessage
  );
  const [showPassword, setShowPassword] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  function onSubmit(values: LoginFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await signInAction(values);
      if (result?.error) {
        setServerError(result.error);
      }
    });
  }

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--aurora-shadow-lg)]">
      {/* Encabezado */}
      <div className="border-b border-border/80 px-6 pt-6 pb-5 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#6657F5] text-white shadow-[0_6px_16px_-4px_rgba(102,87,245,0.55)] dark:bg-[#8B7CFF]">
            <AppIcon name="shieldCheck" size="lg" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-extrabold tracking-tight text-foreground">
              Platform Admin
            </p>
            <p className="text-xs text-muted-foreground">Panel maestro</p>
          </div>
        </div>

        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-foreground">
          Ingreso de superadministrador
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Ingresá con tu cuenta autorizada para administrar las aplicaciones del
          estudio.
        </p>
      </div>

      {/* Formulario */}
      <div className="space-y-4 px-6 py-6 sm:px-7">
        {!isConfigured ? (
          <ErrorState
            compact
            title="Falta configurar Supabase"
            description="Definí NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local según .env.example."
          />
        ) : null}

        {serverError ? (
          <ErrorState
            compact
            title="No se pudo iniciar sesión"
            description={serverError}
          />
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label
              htmlFor="email"
              className="text-xs font-semibold text-foreground"
            >
              Correo electrónico
            </Label>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 inline-flex text-muted-foreground"
              >
                <AppIcon name="mail" size="sm" />
              </span>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@estudio.com"
                disabled={isPending || !isConfigured}
                aria-invalid={Boolean(errors.email)}
                className={cn(
                  "h-10 w-full rounded-[10px] border bg-background/70 pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50",
                  errors.email
                    ? "border-[var(--aurora-error)] focus-visible:border-[var(--aurora-error)] focus-visible:ring-[var(--aurora-error)]/25"
                    : "border-border"
                )}
                {...register("email")}
              />
            </div>
            {errors.email ? (
              <p className="text-xs font-medium text-[var(--aurora-error)]">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="password"
              className="text-xs font-semibold text-foreground"
            >
              Contraseña
            </Label>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 inline-flex text-muted-foreground"
              >
                <AppIcon name="lock" size="sm" />
              </span>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Mínimo 6 caracteres"
                disabled={isPending || !isConfigured}
                aria-invalid={Boolean(errors.password)}
                className={cn(
                  "h-10 w-full rounded-[10px] border bg-background/70 pr-10 pl-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 disabled:cursor-not-allowed disabled:opacity-50",
                  errors.password
                    ? "border-[var(--aurora-error)] focus-visible:border-[var(--aurora-error)] focus-visible:ring-[var(--aurora-error)]/25"
                    : "border-border"
                )}
                {...register("password")}
              />
              <button
                type="button"
                tabIndex={-1}
                disabled={isPending || !isConfigured}
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
              >
                <AppIcon name={showPassword ? "eyeOff" : "eye"} size="sm" />
              </button>
            </div>
            {errors.password ? (
              <p className="text-xs font-medium text-[var(--aurora-error)]">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <AuroraButton
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isPending}
            loadingText="Verificando acceso"
            leftIcon="signIn"
            disabled={!isConfigured}
            className="mt-2"
          >
            Iniciar sesión
          </AuroraButton>
        </form>
      </div>
    </div>
  );
}
