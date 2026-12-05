"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuroraButton } from "@/components/aurora/button";
import { ErrorState } from "@/components/aurora/error-state";
import { Modal } from "@/components/aurora/modal";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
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
import { appFormSchema, type AppFormValues } from "@/modules/core/schemas";
import type { AppStatus, CoreApp } from "@/modules/core/types";

const STATUS_DISPLAY_LABELS: Record<AppStatus, string> = {
  active: "Activa",
  maintenance: "En mantenimiento",
  disabled: "Desactivada",
};

interface AppFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingApp: CoreApp | null;
  onSuccess?: (message: string) => void;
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
  onSuccess?: (message: string) => void;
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
        notifyError("No se pudo guardar la aplicación", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onSuccess?.(result.message);
      onClose();
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {serverError ? (
        <ErrorState
          compact
          title="No se pudieron guardar los cambios"
          description={serverError}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="app-name" className="text-xs font-semibold">
            Nombre
          </Label>
          <Input
            id="app-name"
            placeholder="TaxiYa Pasajeros"
            disabled={isPending}
            aria-invalid={Boolean(errors.name)}
            className="h-9 rounded-[10px]"
            {...register("name")}
          />
          {errors.name ? (
            <p className="text-xs text-[var(--aurora-error)]">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-id" className="text-xs font-semibold">
            Identificador (id)
          </Label>
          <Input
            id="app-id"
            placeholder="taxiya_pasajeros"
            className="h-9 rounded-[10px] font-mono text-xs"
            disabled={isPending || isEditing}
            readOnly={isEditing}
            aria-invalid={Boolean(errors.id)}
            {...register("id")}
          />
          <p className="text-[11px] text-muted-foreground">
            {isEditing
              ? "Solo lectura para conservar claves foráneas."
              : "Minúsculas, números y guion bajo."}
          </p>
          {errors.id ? (
            <p className="text-xs text-[var(--aurora-error)]">
              {errors.id.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="app-package" className="text-xs font-semibold">
            Paquete Android (opcional)
          </Label>
          <Input
            id="app-package"
            placeholder="ar.com.taxiya.pasajeros"
            className="h-9 rounded-[10px] font-mono text-xs"
            disabled={isPending}
            aria-invalid={Boolean(errors.package_name)}
            {...register("package_name")}
          />
          {errors.package_name ? (
            <p className="text-xs text-[var(--aurora-error)]">
              {errors.package_name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-schema" className="text-xs font-semibold">
            Esquema (opcional)
          </Label>
          <Input
            id="app-schema"
            placeholder="taxiya"
            className="h-9 rounded-[10px] font-mono text-xs"
            disabled={isPending}
            aria-invalid={Boolean(errors.schema_name)}
            {...register("schema_name")}
          />
          {errors.schema_name ? (
            <p className="text-xs text-[var(--aurora-error)]">
              {errors.schema_name.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="app-min-version" className="text-xs font-semibold">
            Versión mínima
          </Label>
          <Input
            id="app-min-version"
            placeholder="1.0.0"
            className="h-9 rounded-[10px] font-mono text-xs"
            disabled={isPending}
            aria-invalid={Boolean(errors.min_version)}
            {...register("min_version")}
          />
          <p className="text-[11px] text-muted-foreground">
            Formato semver simple: mayor.menor.parche.
          </p>
          {errors.min_version ? (
            <p className="text-xs text-[var(--aurora-error)]">
              {errors.min_version.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="app-status" className="text-xs font-semibold">
            Estado
          </Label>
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
            <SelectTrigger id="app-status" className="h-9 w-full rounded-[10px]">
              <SelectValue>{STATUS_DISPLAY_LABELS[currentStatus]}</SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="active">Activa</SelectItem>
              <SelectItem value="maintenance">En mantenimiento</SelectItem>
              <SelectItem value="disabled">Desactivada</SelectItem>
            </SelectContent>
          </Select>
          {errors.status ? (
            <p className="text-xs text-[var(--aurora-error)]">
              {errors.status.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="app-maintenance-msg" className="text-xs font-semibold">
          Mensaje de mantenimiento{" "}
          {currentStatus === "maintenance" ? "(recomendado)" : "(opcional)"}
        </Label>
        <Textarea
          id="app-maintenance-msg"
          rows={2}
          placeholder="Estamos realizando tareas técnicas. Volvé a intentar en unos minutos."
          className="rounded-[10px]"
          disabled={isPending}
          aria-invalid={Boolean(errors.maintenance_message)}
          {...register("maintenance_message")}
        />
        {errors.maintenance_message ? (
          <p className="text-xs text-[var(--aurora-error)]">
            {errors.maintenance_message.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="app-config" className="text-xs font-semibold">
          Configuración (JSON)
        </Label>
        <Textarea
          id="app-config"
          rows={5}
          placeholder="{}"
          className="rounded-[10px] font-mono text-xs"
          disabled={isPending}
          aria-invalid={Boolean(errors.config_json)}
          {...register("config_json")}
        />
        <p className="text-[11px] text-muted-foreground">
          Objeto JSON que leen los clientes al iniciar.
        </p>
        {errors.config_json ? (
          <p className="text-xs text-[var(--aurora-error)]">
            {errors.config_json.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <AuroraButton
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={onClose}
        >
          Cancelar
        </AuroraButton>
        <AuroraButton
          type="submit"
          variant="primary"
          loading={isPending}
          loadingText="Guardando"
        >
          {isEditing ? "Guardar cambios" : "Crear aplicación"}
        </AuroraButton>
      </div>
    </form>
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
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Editar aplicación" : "Nueva aplicación"}
      description={
        isEditing
          ? "Actualizá la versión mínima, el estado y la configuración en core.apps."
          : "Registrá una nueva aplicación en core.apps."
      }
      size="lg"
    >
      {open ? (
        <AppFormBody
          key={editingApp?.id ?? "create"}
          editingApp={editingApp}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      ) : null}
    </Modal>
  );
}
