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
  createAdPackageAction,
  updateAdPackageAction,
} from "@/modules/core/actions/ads";
import {
  adPackageFormSchema,
  type AdPackageFormValues,
} from "@/modules/core/ads-schemas";
import type { CoreAdPackage } from "@/modules/core/ads-types";
import { slugifyIdentifier } from "@/modules/core/formatters";

export interface PackageFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPackage: CoreAdPackage | null;
  onSuccess?: (message: string) => void;
}

function buildDefaults(pkg: CoreAdPackage | null): AdPackageFormValues {
  if (!pkg) {
    return {
      id: "",
      name: "",
      description: "",
      max_apps: 1,
      suggested_price_usd: 5,
      priority_weight: 1,
      is_active: true,
    };
  }
  return {
    id: pkg.id,
    name: pkg.name,
    description: pkg.description ?? "",
    max_apps: pkg.max_apps,
    suggested_price_usd: pkg.suggested_price_usd,
    priority_weight: pkg.priority_weight,
    is_active: pkg.is_active,
  };
}

function PackageFormBody({
  editingPackage,
  onClose,
  onSuccess,
}: {
  editingPackage: CoreAdPackage | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}) {
  const isEditing = Boolean(editingPackage);
  const [slugTouched, setSlugTouched] = React.useState(isEditing);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<AdPackageFormValues>({
    resolver: zodResolver(adPackageFormSchema),
    defaultValues: buildDefaults(editingPackage),
  });

  const isActive = useWatch({ control, name: "is_active" });
  const nameRegister = register("name");
  const idRegister = register("id");

  function onSubmit(values: AdPackageFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = isEditing
        ? await updateAdPackageAction(values)
        : await createAdPackageAction(values);

      if (!result.ok) {
        setServerError(result.error);
        notifyError("No se pudo guardar el paquete", {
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
            <Label htmlFor="pkg-name">Nombre</Label>
            <Input
              id="pkg-name"
              placeholder="Red multi-app"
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
            <Label htmlFor="pkg-id">Slug (id)</Label>
            <Input
              id="pkg-id"
              placeholder="red_multiapp"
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
                ? "Solo lectura para conservar referencias en campañas."
                : "Se sugiere desde el nombre; podés editarlo."}
            </p>
            {errors.id ? (
              <p className="text-xs text-destructive">{errors.id.message}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pkg-description">Descripción (opcional)</Label>
          <Textarea
            id="pkg-description"
            rows={2}
            placeholder="Rotación estándar en TaxiYa y Karrito."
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

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pkg-max-apps">Máx. aplicaciones</Label>
            <Input
              id="pkg-max-apps"
              type="number"
              min={1}
              max={50}
              step={1}
              className="font-mono tabular-nums"
              disabled={isPending}
              aria-invalid={Boolean(errors.max_apps)}
              {...register("max_apps", { valueAsNumber: true })}
            />
            {errors.max_apps ? (
              <p className="text-xs text-destructive">
                {errors.max_apps.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pkg-price">Precio sugerido (USD)</Label>
            <Input
              id="pkg-price"
              type="number"
              min={0}
              step="0.01"
              className="font-mono tabular-nums"
              disabled={isPending}
              aria-invalid={Boolean(errors.suggested_price_usd)}
              {...register("suggested_price_usd", { valueAsNumber: true })}
            />
            {errors.suggested_price_usd ? (
              <p className="text-xs text-destructive">
                {errors.suggested_price_usd.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pkg-weight">Peso de rotación</Label>
            <Input
              id="pkg-weight"
              type="number"
              min={1}
              max={100}
              step={1}
              className="font-mono tabular-nums"
              disabled={isPending}
              aria-invalid={Boolean(errors.priority_weight)}
              {...register("priority_weight", { valueAsNumber: true })}
            />
            {errors.priority_weight ? (
              <p className="text-xs text-destructive">
                {errors.priority_weight.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pkg-active">Estado</Label>
          <Select
            value={isActive ? "active" : "inactive"}
            onValueChange={(value) =>
              setValue("is_active", value === "active", {
                shouldValidate: true,
              })
            }
            disabled={isPending}
          >
            <SelectTrigger id="pkg-active" className="w-full">
              <SelectValue>{isActive ? "Activo" : "Inactivo"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Activo</SelectItem>
              <SelectItem value="inactive">Inactivo</SelectItem>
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
            {isEditing ? "Guardar cambios" : "Crear paquete"}
          </AuroraButton>
        </div>
      </form>
    </div>
  );
}

export function PackageFormDialog({
  open,
  onOpenChange,
  editingPackage,
  onSuccess,
}: PackageFormDialogProps) {
  const isEditing = Boolean(editingPackage);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={isEditing ? "Editar paquete" : "Crear paquete"}
      description={
        isEditing
          ? "Actualizá tarifas sugeridas y límites en core.ad_packages."
          : "Definí un paquete comercial en core.ad_packages."
      }
    >
      {open ? (
        <PackageFormBody
          key={editingPackage?.id ?? "create"}
          editingPackage={editingPackage}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      ) : null}
    </Modal>
  );
}
