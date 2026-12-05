"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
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
import { Textarea } from "@/components/ui/textarea";
import {
  createKarritoConfigAction,
  updateKarritoConfigAction,
} from "@/modules/karrito/actions";
import {
  appConfigFormSchema,
  type AppConfigFormValues,
} from "@/modules/karrito/schemas";
import type { KarritoConfigItem } from "@/modules/karrito/types";

export interface ConfigFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingConfig: KarritoConfigItem | null;
}

function buildDefaults(config: KarritoConfigItem | null): AppConfigFormValues {
  if (!config) {
    return {
      key: "",
      value: "",
      description: "",
    };
  }
  return {
    key: config.key,
    value: config.value,
    description: config.description ?? "",
  };
}

function ConfigFormBody({
  editingConfig,
  onClose,
}: {
  editingConfig: KarritoConfigItem | null;
  onClose: () => void;
}) {
  const isEditing = Boolean(editingConfig);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AppConfigFormValues>({
    resolver: zodResolver(appConfigFormSchema),
    defaultValues: buildDefaults(editingConfig),
  });

  function onSubmit(values: AppConfigFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = isEditing
        ? await updateKarritoConfigAction(values)
        : await createKarritoConfigAction(values);

      if (!result.ok) {
        setServerError(result.error);
        notifyError("No se pudo guardar la configuración", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onClose();
    });
  }

  return (
    <div className="space-y-4">
      {serverError ? (
        <ErrorState
          compact
          title="Error al guardar"
          description={serverError}
        />
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="karrito-config-key">Clave (key)</Label>
          <Input
            id="karrito-config-key"
            placeholder="free_daily_ai_limit"
            className="font-mono text-xs"
            disabled={isPending || isEditing}
            readOnly={isEditing}
            aria-invalid={Boolean(errors.key)}
            {...register("key")}
          />
          <p className="text-xs text-muted-foreground">
            {isEditing
              ? "Solo lectura para mantener la referencia exacta que lee la aplicación móvil."
              : "Minúsculas, números y guion bajo, sin espacios."}
          </p>
          {errors.key ? (
            <p className="text-xs text-destructive">{errors.key.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="karrito-config-value">Valor</Label>
          <Textarea
            id="karrito-config-value"
            rows={3}
            placeholder="15"
            className="font-mono text-xs"
            disabled={isPending}
            aria-invalid={Boolean(errors.value)}
            {...register("value")}
          />
          {errors.value ? (
            <p className="text-xs text-destructive">{errors.value.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="karrito-config-desc">Descripción (opcional)</Label>
          <Textarea
            id="karrito-config-desc"
            rows={2}
            placeholder="Cantidad máxima de armados automáticos por día para cuentas gratuitas."
            disabled={isPending}
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
          {errors.description ? (
            <p className="text-xs text-destructive">
              {errors.description.message}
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
            {isEditing ? "Guardar cambios" : "Crear clave"}
          </AuroraButton>
        </div>
      </form>
    </div>
  );
}

export function ConfigFormDialog({
  open,
  onOpenChange,
  editingConfig,
}: ConfigFormDialogProps) {
  const isEditing = Boolean(editingConfig);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={isEditing ? "Editar parámetro" : "Crear parámetro"}
      description={
        isEditing
          ? "Actualizá el valor y la descripción en karrito.app_config."
          : "Registrá una clave remota en karrito.app_config."
      }
    >
      {open ? (
        <ConfigFormBody
          key={editingConfig?.key ?? "create"}
          editingConfig={editingConfig}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </Modal>
  );
}
