"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Loader2, Lock } from "lucide-react";
import { signInAction } from "@/app/login/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
    <Card className="w-full max-w-md border-border bg-card shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Lock className="size-4 text-primary" aria-hidden="true" />
          <span>Ingreso de superadministrador</span>
        </CardTitle>
        <CardDescription>
          Ingresá con tu cuenta autorizada para administrar las aplicaciones del
          estudio.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {!isConfigured ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Falta configurar Supabase</AlertTitle>
            <AlertDescription>
              Definí <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
              y <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              en <code className="font-mono">.env.local</code> según{" "}
              <code className="font-mono">.env.example</code>.
            </AlertDescription>
          </Alert>
        ) : null}

        {serverError ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>No se pudo iniciar sesión</AlertTitle>
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="admin@estudio.com"
              disabled={isPending || !isConfigured}
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Mínimo 6 caracteres"
              disabled={isPending || !isConfigured}
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isPending || !isConfigured}
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Verificando acceso
              </>
            ) : (
              "Iniciar sesión"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
