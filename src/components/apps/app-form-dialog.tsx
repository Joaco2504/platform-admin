"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createAppAction,
  updateAppAction,
} from "@/modules/core/actions/apps";
import { APP_STATUS_LABELS } from "@/modules/core/constants";
import { appFormSchema, type AppFormValues } from "@/modules/core/schemas";
import type { AppStatus, CoreApp } from "@/modules/core/types";

interface AppFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingApp: CoreApp | null;
  onSuccess: (message: string) => void;
}

function buildDefaults(app: CoreApp | null): AppFormValues {
  if (!app) {
    return {
      id: "",
      name: "",
      package_name: "",
      schema_name: "",
      status: "active",
      min_version: "1.0.0",
      maintenance_message: "",
      config_json: "{}",
    };
  }

  return {
    id: app.id,
    name: app.name,
    package_name: app.package_name ?? "",
    schema_name: app.schema_name ?? "",
    status: app.status,
    min_version: app.min_version || "1.0.0",
    maintenance_message: app.maintenance_message ?? "",
    config_json: JSON.stringify(app.config ?? {}, null, 2),
  };
}

function AppFormBody({
  editingApp,
  onClose,
  onSuccess,
}: {
  editingApp: CoreApp | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const isEditing = Boolean(editingApp);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<AppFormValues>({
    resolver: zodResolver(appFormSchema),
    defaultValues: buildDefaults(editingApp),
  });

  const currentStatus = useWatch({ control, name: "status" });

  function onSubmit(values: AppFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = isEditing
        ? await updateAppAction(values)
        : await createAppAction(values);

      if (!result.ok) {
        setServerError(result.error);
        return;
      }

      onSuccess(result.message);
      onClose();
    });
  }

  return (
    <>
      {serverError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="app-name">Nombre</Label>
            <Input
              id="app-name"
              placeholder="TaxiYa Pasajeros"
              disabled={isPending}
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name ? (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-id">Slug (id)</Label>
            <Input
              id="app-id"
              placeholder="taxiya_pasajeros"
              className="font-mono"
              disabled={isPending || isEditing}
              readOnly={isEditing}
              aria-invalid={Boolean(errors.id)}
              {...register("id")}
            />
            <p className="text-xs text-muted-foreground">
              {isEditing
                ? "Solo lectura para conservar claves foráneas."
                : "Minúsculas, números y guion bajo."}
            </p>
            {errors.id ? (
              <p className="text-xs text-destructive">{errors.id.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="app-package">Paquete Android (opcional)</Label>
            <Input
              id="app-package"
              placeholder="ar.com.taxiya.pasajeros"
              className="font-mono text-xs"
              disabled={isPending}
              aria-invalid={Boolean(errors.package_name)}
              {...register("package_name")}
            />
            {errors.package_name ? (
              <p className="text-xs text-destructive">
                {errors.package_name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-schema">Esquema (opcional)</Label>
            <Input
              id="app-schema"
              placeholder="taxiya"
              className="font-mono text-xs"
              disabled={isPending}
              aria-invalid={Boolean(errors.schema_name)}
              {...register("schema_name")}
            />
            {errors.schema_name ? (
              <p className="text-xs text-destructive">
                {errors.schema_name.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="app-min-version">Versión mínima</Label>
            <Input
              id="app-min-version"
              placeholder="1.0.0"
              className="font-mono"
              disabled={isPending}
              aria-invalid={Boolean(errors.min_version)}
              {...register("min_version")}
            />
            <p className="text-xs text-muted-foreground">
              Formato semver simple: mayor.menor.parche.
            </p>
            {errors.min_version ? (
              <p className="text-xs text-destructive">
                {errors.min_version.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="app-status">Estado</Label>
            <Select
              value={currentStatus}
              onValueChange={(value) => {
                if (
                  value === "active" ||
                  value === "maintenance" ||
                  value === "disabled"
                ) {
                  setValue("status", value as AppStatus, {
                    shouldValidate: true,
                  });
                }
              }}
              disabled={isPending}
            >
              <SelectTrigger id="app-status" className="w-full">
                <SelectValue>{APP_STATUS_LABELS[currentStatus]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Activa</SelectItem>
                <SelectItem value="maintenance">Mantenimiento</SelectItem>
                <SelectItem value="disabled">Deshabilitada</SelectItem>
              </SelectContent>
            </Select>
            {errors.status ? (
              <p className="text-xs text-destructive">
                {errors.status.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-maintenance-msg">
            Mensaje de mantenimiento{" "}
            {currentStatus === "maintenance" ? "(recomendado)" : "(opcional)"}
          </Label>
          <Textarea
            id="app-maintenance-msg"
            rows={2}
            placeholder="Estamos realizando tareas técnicas. Volvé a intentar en unos minutos."
            disabled={isPending}
            aria-invalid={Boolean(errors.maintenance_message)}
            {...register("maintenance_message")}
          />
          {errors.maintenance_message ? (
            <p className="text-xs text-destructive">
              {errors.maintenance_message.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-config">Configuración (JSON)</Label>
          <Textarea
            id="app-config"
            rows={5}
            placeholder="{}"
            className="font-mono text-xs"
            disabled={isPending}
            aria-invalid={Boolean(errors.config_json)}
            {...register("config_json")}
          />
          <p className="text-xs text-muted-foreground">
            Objeto JSON libre que leen los clientes al iniciar.
          </p>
          {errors.config_json ? (
            <p className="text-xs text-destructive">
              {errors.config_json.message}
            </p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Guardando
              </>
            ) : isEditing ? (
              "Guardar cambios"
            ) : (
              "Crear aplicación"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function AppFormDialog({
  open,
  onOpenChange,
  editingApp,
  onSuccess,
}: AppFormDialogProps) {
  const isEditing = Boolean(editingApp);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar aplicación" : "Crear aplicación"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualizá los parámetros operativos en core.apps."
              : "Registrá una nueva aplicación en core.apps."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <AppFormBody
            key={editingApp?.id ?? "create"}
            editingApp={editingApp}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
