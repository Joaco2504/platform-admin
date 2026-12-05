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
  createAdvertiserAction,
  updateAdvertiserAction,
} from "@/modules/core/actions/ads";
import { ADVERTISER_BILLING_LABELS } from "@/modules/core/ads-constants";
import {
  advertiserFormSchema,
  type AdvertiserFormValues,
} from "@/modules/core/ads-schemas";
import type {
  AdvertiserBillingStatus,
  CoreAdvertiser,
} from "@/modules/core/ads-types";
import type { CoreLocality } from "@/modules/core/types";

interface AdvertiserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAdvertiser: CoreAdvertiser | null;
  localities: CoreLocality[];
  onSuccess: (message: string) => void;
}

function buildDefaults(advertiser: CoreAdvertiser | null): AdvertiserFormValues {
  if (!advertiser) {
    return {
      id: "",
      business_name: "",
      contact_name: "",
      whatsapp: "",
      locality_id: "",
      billing_status: "active",
      notes: "",
    };
  }
  return {
    id: advertiser.id,
    business_name: advertiser.business_name,
    contact_name: advertiser.contact_name ?? "",
    whatsapp: advertiser.whatsapp ?? "",
    locality_id: advertiser.locality_id ?? "",
    billing_status: advertiser.billing_status,
    notes: advertiser.notes ?? "",
  };
}

function AdvertiserFormBody({
  editingAdvertiser,
  localities,
  onClose,
  onSuccess,
}: {
  editingAdvertiser: CoreAdvertiser | null;
  localities: CoreLocality[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const isEditing = Boolean(editingAdvertiser);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<AdvertiserFormValues>({
    resolver: zodResolver(advertiserFormSchema),
    defaultValues: buildDefaults(editingAdvertiser),
  });

  const localityId = useWatch({ control, name: "locality_id" });
  const billingStatus = useWatch({ control, name: "billing_status" });

  const selectedLocality = localities.find((loc) => loc.id === localityId);

  function onSubmit(values: AdvertiserFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = isEditing
        ? await updateAdvertiserAction(values)
        : await createAdvertiserAction(values);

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
        <div className="space-y-1.5">
          <Label htmlFor="adv-business">Nombre comercial</Label>
          <Input
            id="adv-business"
            placeholder="Farmacia Norte"
            disabled={isPending}
            aria-invalid={Boolean(errors.business_name)}
            {...register("business_name")}
          />
          {errors.business_name ? (
            <p className="text-xs text-destructive">
              {errors.business_name.message}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="adv-contact">Contacto (opcional)</Label>
            <Input
              id="adv-contact"
              placeholder="María Gómez"
              disabled={isPending}
              aria-invalid={Boolean(errors.contact_name)}
              {...register("contact_name")}
            />
            {errors.contact_name ? (
              <p className="text-xs text-destructive">
                {errors.contact_name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="adv-whatsapp">WhatsApp (opcional)</Label>
            <Input
              id="adv-whatsapp"
              placeholder="+5493835400000"
              className="font-mono text-xs"
              disabled={isPending}
              aria-invalid={Boolean(errors.whatsapp)}
              {...register("whatsapp")}
            />
            {errors.whatsapp ? (
              <p className="text-xs text-destructive">
                {errors.whatsapp.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="adv-locality">Localidad (opcional)</Label>
            <Select
              value={localityId || "none"}
              onValueChange={(value) => {
                setValue(
                  "locality_id",
                  !value || value === "none" ? "" : value,
                  { shouldValidate: true }
                );
              }}
              disabled={isPending}
            >
              <SelectTrigger id="adv-locality" className="w-full">
                <SelectValue>
                  {selectedLocality?.name ?? "Sin localidad"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin localidad</SelectItem>
                {localities.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="adv-billing">Estado de cobro</Label>
            <Select
              value={billingStatus}
              onValueChange={(value) => {
                if (
                  value === "active" ||
                  value === "pending" ||
                  value === "paused"
                ) {
                  setValue("billing_status", value as AdvertiserBillingStatus, {
                    shouldValidate: true,
                  });
                }
              }}
              disabled={isPending}
            >
              <SelectTrigger id="adv-billing" className="w-full">
                <SelectValue>
                  {ADVERTISER_BILLING_LABELS[billingStatus]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Al día</SelectItem>
                <SelectItem value="pending">Pendiente</SelectItem>
                <SelectItem value="paused">Pausado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="adv-notes">Notas internas (opcional)</Label>
          <Textarea
            id="adv-notes"
            rows={2}
            placeholder="Acuerdo mensual por transferencia los días 5."
            disabled={isPending}
            aria-invalid={Boolean(errors.notes)}
            {...register("notes")}
          />
          {errors.notes ? (
            <p className="text-xs text-destructive">{errors.notes.message}</p>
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
              "Crear anunciante"
            )}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function AdvertiserFormDialog({
  open,
  onOpenChange,
  editingAdvertiser,
  localities,
  onSuccess,
}: AdvertiserFormDialogProps) {
  const isEditing = Boolean(editingAdvertiser);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar anunciante" : "Crear anunciante"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualizá los datos comerciales y de cobro en core.advertisers."
              : "Registrá un comercio anunciante en core.advertisers."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <AdvertiserFormBody
            key={editingAdvertiser?.id ?? "create"}
            editingAdvertiser={editingAdvertiser}
            localities={localities}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
