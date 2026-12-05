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
import {
  createLocalityAction,
  updateLocalityAction,
} from "@/modules/core/actions/localities";
import { slugifyIdentifier } from "@/modules/core/formatters";
import {
  localityFormSchema,
  type LocalityFormValues,
} from "@/modules/core/schemas";
import type { CoreLocality } from "@/modules/core/types";

export interface LocalityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingLocality: CoreLocality | null;
  onSuccess?: (message: string) => void;
}

function buildDefaults(locality: CoreLocality | null): LocalityFormValues {
  if (!locality) {
    return {
      id: "",
      name: "",
      province: "Catamarca",
      country: "AR",
      is_active: true,
    };
  }
  return {
    id: locality.id,
    name: locality.name,
    province: locality.province,
    country: locality.country,
    is_active: locality.is_active,
  };
}

function LocalityFormBody({
  editingLocality,
  onClose,
  onSuccess,
}: {
  editingLocality: CoreLocality | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}) {
  const isEditing = Boolean(editingLocality);
  const [slugTouched, setSlugTouched] = React.useState(isEditing);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<LocalityFormValues>({
    resolver: zodResolver(localityFormSchema),
    defaultValues: buildDefaults(editingLocality),
  });

  const isActiveValue = useWatch({ control, name: "is_active" });
  const nameRegister = register("name");
  const idRegister = register("id");

  function onSubmit(values: LocalityFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = isEditing
        ? await updateLocalityAction(values)
        : await createLocalityAction(values);

      if (!result.ok) {
        setServerError(result.error);
        notifyError("No se pudo guardar la localidad", {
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
    <div className="space-y-4">
      {serverError ? (
        <ErrorState
          compact
          title="Error al guardar"
          description={serverError}
        />
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="locality-name">Nombre</Label>
            <Input
              id="locality-name"
              placeholder="Andalgalá"
              disabled={isPending}
              aria-invalid={Boolean(errors.name)}
              {...nameRegister}
              onChange={(event) => {
                nameRegister.onChange(event);
                if (!isEditing && !slugTouched) {
                  setValue("id", slugifyIdentifier(event.target.value), {
                    shouldValidate: false,
                  });
                }
              }}
            />
            {errors.name ? (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="locality-id">Slug (id)</Label>
            <Input
              id="locality-id"
              placeholder="andalgala"
              className="font-mono"
              disabled={isPending || isEditing}
              readOnly={isEditing}
              aria-invalid={Boolean(errors.id)}
              {...idRegister}
              onChange={(event) => {
                setSlugTouched(true);
                idRegister.onChange(event);
              }}
            />
            <p className="text-xs text-muted-foreground">
              {isEditing
                ? "Solo lectura para preservar referencias históricas."
                : "Se sugiere desde el nombre; podés editarlo."}
            </p>
            {errors.id ? (
              <p className="text-xs text-destructive">{errors.id.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="locality-province">Provincia</Label>
            <Input
              id="locality-province"
              placeholder="Catamarca"
              disabled={isPending}
              aria-invalid={Boolean(errors.province)}
              {...register("province")}
            />
            {errors.province ? (
              <p className="text-xs text-destructive">
                {errors.province.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="locality-country">País</Label>
            <Input
              id="locality-country"
              placeholder="AR"
              className="font-mono uppercase"
              disabled={isPending}
              aria-invalid={Boolean(errors.country)}
              {...register("country")}
            />
            {errors.country ? (
              <p className="text-xs text-destructive">
                {errors.country.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="locality-active">Estado</Label>
          <Select
            value={isActiveValue ? "active" : "inactive"}
            onValueChange={(value) => {
              setValue("is_active", value === "active", {
                shouldValidate: true,
              });
            }}
            disabled={isPending}
          >
            <SelectTrigger id="locality-active" className="w-full">
              <SelectValue>
                {isActiveValue ? "Activa" : "Inactiva"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Activa</SelectItem>
              <SelectItem value="inactive">Inactiva</SelectItem>
            </SelectContent>
          </Select>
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
            {isEditing ? "Guardar cambios" : "Crear localidad"}
          </AuroraButton>
        </div>
      </form>
    </div>
  );
}

export function LocalityFormDialog({
  open,
  onOpenChange,
  editingLocality,
  onSuccess,
}: LocalityFormDialogProps) {
  const isEditing = Boolean(editingLocality);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={isEditing ? "Editar localidad" : "Crear localidad"}
      description={
        isEditing
          ? "Actualizá los datos territoriales en core.localities."
          : "Agregá una localidad habilitada para usuarios y campañas."
      }
    >
      {open ? (
        <LocalityFormBody
          key={editingLocality?.id ?? "create"}
          editingLocality={editingLocality}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      ) : null}
    </Modal>
  );
}
