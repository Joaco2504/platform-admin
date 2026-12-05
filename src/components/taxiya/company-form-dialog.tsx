"use client";

import * as React from "react";
import Image from "next/image";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AppIcon } from "@/components/aurora/app-icon";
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
import { isRenderableImageUrl } from "@/modules/core/ads-constants";
import { formatKb } from "@/modules/core/ads-image-compress";
import {
  createTaxiCompanyAction,
  updateTaxiCompanyAction,
} from "@/modules/taxiya/actions";
import { isIndependentOnlyLocalityName } from "@/modules/taxiya/constants";
import { compressCompanyLogoToWebp } from "@/modules/taxiya/logo-compress";
import {
  companyFormSchema,
  type CompanyFormValues,
} from "@/modules/taxiya/schemas";
import type { TaxiyaCompany, TaxiyaLocality } from "@/modules/taxiya/types";

export interface CompanyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCompany: TaxiyaCompany | null;
  localities: TaxiyaLocality[];
  defaultLocalityId: string | null;
}

function buildDefaults(
  company: TaxiyaCompany | null,
  localities: TaxiyaLocality[],
  defaultLocalityId: string | null
): CompanyFormValues {
  if (!company) {
    const initialLocality =
      defaultLocalityId ??
      localities.find((l) => l.is_active)?.id ??
      localities[0]?.id ??
      "";
    return {
      id: "",
      name: "",
      locality_id: initialLocality,
      badge_color: "#0284C7",
      logo_url: "",
      is_active: true,
    };
  }
  return {
    id: company.id,
    name: company.name,
    locality_id: company.locality_id,
    badge_color: company.badge_color || "#0284C7",
    logo_url: company.logo_url ?? "",
    is_active: company.is_active,
  };
}

function CompanyFormBody({
  editingCompany,
  localities,
  defaultLocalityId,
  onClose,
}: {
  editingCompany: TaxiyaCompany | null;
  localities: TaxiyaLocality[];
  defaultLocalityId: string | null;
  onClose: () => void;
}) {
  const isEditing = Boolean(editingCompany);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [compressionStats, setCompressionStats] = React.useState<{
    originalBytes: number;
    compressedBytes: number;
  } | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = React.useState<string | null>(
    null
  );
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: buildDefaults(
      editingCompany,
      localities,
      defaultLocalityId
    ),
  });

  const localityId = useWatch({ control, name: "locality_id" });
  const badgeColor = useWatch({ control, name: "badge_color" });
  const logoUrl = useWatch({ control, name: "logo_url" });
  const isActive = useWatch({ control, name: "is_active" });
  const companyName = useWatch({ control, name: "name" });

  const selectedLocality = localities.find((loc) => loc.id === localityId);
  const showIndependentOnlyNote = isIndependentOnlyLocalityName(
    selectedLocality?.name
  );

  async function handleLogoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setCompressionStats(null);
    setIsUploading(true);

    const compressed = await compressCompanyLogoToWebp(file);
    if (!compressed.ok) {
      setIsUploading(false);
      setUploadError(compressed.error);
      notifyError("No se pudo comprimir el logotipo", {
        description: compressed.error,
      });
      event.target.value = "";
      return;
    }

    setCompressionStats({
      originalBytes: compressed.originalBytes,
      compressedBytes: compressed.compressedBytes,
    });

    const objectUrl = URL.createObjectURL(compressed.file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });

    try {
      const formData = new FormData();
      formData.append("file", compressed.file);

      const response = await fetch("/api/taxiya/upload-logo", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        const msg =
          payload.error ?? "No se pudo subir el logotipo a taxiya_public.";
        setUploadError(msg);
        notifyError("No se pudo subir el logotipo", { description: msg });
        setIsUploading(false);
        return;
      }

      setValue("logo_url", payload.url, { shouldValidate: true });
      notifySuccess("Logotipo WebP subido", {
        description: `Peso final: ${formatKb(compressed.compressedBytes)}.`,
      });
      setIsUploading(false);
    } catch {
      const msg =
        "No se pudo subir el logotipo. Revisá la conexión y probá de nuevo.";
      setUploadError(msg);
      notifyError("Error de conexión al subir", { description: msg });
      setIsUploading(false);
    }
  }

  function onSubmit(values: CompanyFormValues) {
    setServerError(null);
    startTransition(async () => {
      const result = isEditing
        ? await updateTaxiCompanyAction(values)
        : await createTaxiCompanyAction(values);

      if (!result.ok) {
        setServerError(result.error);
        notifyError("No se pudo guardar la empresa", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onClose();
    });
  }

  const previewSrc = localPreviewUrl || logoUrl;
  const safeSwatchColor = /^#[0-9a-fA-F]{6}$/.test(badgeColor)
    ? badgeColor
    : "#0284C7";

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
          <Label htmlFor="company-name">Nombre de la empresa</Label>
          <Input
            id="company-name"
            placeholder="Remises Belén Centro"
            disabled={isPending}
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
          {errors.name ? (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="company-locality">Localidad operativa</Label>
            <Select
              value={localityId}
              onValueChange={(value) => {
                if (value) {
                  setValue("locality_id", value, { shouldValidate: true });
                }
              }}
              disabled={isPending}
            >
              <SelectTrigger id="company-locality" className="w-full">
                <SelectValue>
                  {selectedLocality?.name ?? "Seleccioná una localidad"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {localities.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    {loc.name} ({loc.province})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.locality_id ? (
              <p className="text-xs text-destructive">
                {errors.locality_id.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company-active">Estado</Label>
            <Select
              value={isActive ? "active" : "inactive"}
              onValueChange={(value) =>
                setValue("is_active", value === "active", {
                  shouldValidate: true,
                })
              }
              disabled={isPending}
            >
              <SelectTrigger id="company-active" className="w-full">
                <SelectValue>{isActive ? "Activa" : "Inactiva"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Activa</SelectItem>
                <SelectItem value="inactive">Inactiva</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {showIndependentOnlyNote && selectedLocality ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--aurora-info)_35%,transparent)] bg-[color-mix(in_srgb,var(--aurora-info)_10%,transparent)] px-3 py-2.5 text-xs text-foreground">
            <AppIcon
              name="info"
              size="sm"
              className="mt-0.5 shrink-0 text-[var(--aurora-info)]"
            />
            <p>
              En <strong>{selectedLocality.name}</strong> operan actualmente
              solo conductores independientes. Podés guardar igual si se
              habilita una nueva empresa en esa localidad.
            </p>
          </div>
        ) : null}

        {/* Color de insignia */}
        <div className="space-y-1.5">
          <Label htmlFor="company-color">Color de insignia (HEX)</Label>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="color"
              aria-label="Selector visual de color"
              value={safeSwatchColor}
              disabled={isPending}
              onChange={(event) =>
                setValue("badge_color", event.target.value.toUpperCase(), {
                  shouldValidate: true,
                })
              }
              className="h-9 w-11 cursor-pointer rounded-lg border border-border bg-card p-1"
            />
            <Input
              id="company-color"
              placeholder="#0284C7"
              className="w-36 font-mono uppercase"
              disabled={isPending}
              aria-invalid={Boolean(errors.badge_color)}
              {...register("badge_color")}
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-foreground">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ backgroundColor: safeSwatchColor }}
              />
              <span className="max-w-36 truncate">
                {companyName.trim() || "Vista previa"}
              </span>
            </span>
          </div>
          {errors.badge_color ? (
            <p className="text-xs text-destructive">
              {errors.badge_color.message}
            </p>
          ) : null}
        </div>

        {/* Logotipo WebP */}
        <div className="space-y-3 rounded-xl border border-border bg-secondary/25 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <Label
                htmlFor="company-logo-file"
                className="text-sm font-semibold text-foreground"
              >
                Logotipo (opcional, WebP menor a 80 KB)
              </Label>
              <p className="text-xs text-muted-foreground">
                Se comprime en el navegador y se guarda en{" "}
                <code className="font-mono">taxiya_public/companies</code>.
              </p>
            </div>
            <label
              htmlFor="company-logo-file"
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground shadow-[var(--aurora-shadow-xs)] transition-colors hover:bg-secondary/75"
            >
              {isUploading ? (
                <>
                  <AppIcon
                    name="spinner"
                    size="xs"
                    className="animate-spin text-primary"
                  />
                  <span>Procesando</span>
                </>
              ) : (
                <>
                  <AppIcon name="upload" size="xs" className="text-primary" />
                  <span>Subir logotipo</span>
                </>
              )}
            </label>
            <input
              id="company-logo-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={isPending || isUploading}
              onChange={handleLogoSelect}
            />
          </div>

          {uploadError ? (
            <ErrorState
              compact
              title="Error al subir logotipo"
              description={uploadError}
            />
          ) : null}

          {compressionStats ? (
            <div className="flex items-center gap-2 rounded-lg border border-[color-mix(in_srgb,var(--aurora-success)_30%,transparent)] bg-[color-mix(in_srgb,var(--aurora-success)_10%,transparent)] px-3 py-1.5 text-xs text-foreground">
              <AppIcon
                name="checkCircle"
                size="xs"
                className="shrink-0 text-[var(--aurora-success)]"
              />
              <span>
                Original:{" "}
                <strong className="font-mono tabular-nums">
                  {formatKb(compressionStats.originalBytes)}
                </strong>{" "}
                → WebP:{" "}
                <strong className="font-mono tabular-nums">
                  {formatKb(compressionStats.compressedBytes)}
                </strong>
              </span>
            </div>
          ) : null}

          {isRenderableImageUrl(previewSrc) ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-2.5">
              <div className="flex items-center gap-3">
                <div className="relative size-12 overflow-hidden rounded-lg border border-border bg-secondary/40">
                  <Image
                    src={previewSrc!}
                    alt="Vista previa del logotipo"
                    fill
                    unoptimized
                    className="object-contain p-1"
                  />
                </div>
                <span className="text-xs text-muted-foreground">
                  Logotipo cargado
                </span>
              </div>
              <AuroraButton
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => {
                  setValue("logo_url", "", { shouldValidate: true });
                  setLocalPreviewUrl(null);
                  setCompressionStats(null);
                }}
              >
                Quitar
              </AuroraButton>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <AuroraButton
            type="button"
            variant="secondary"
            disabled={isPending || isUploading}
            onClick={onClose}
          >
            Cancelar
          </AuroraButton>
          <AuroraButton
            type="submit"
            variant="primary"
            loading={isPending}
            loadingText="Guardando"
            disabled={isUploading}
          >
            {isEditing ? "Guardar cambios" : "Crear empresa"}
          </AuroraButton>
        </div>
      </form>
    </div>
  );
}

export function CompanyFormDialog({
  open,
  onOpenChange,
  editingCompany,
  localities,
  defaultLocalityId,
}: CompanyFormDialogProps) {
  const isEditing = Boolean(editingCompany);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={isEditing ? "Editar empresa" : "Crear empresa"}
      description={
        isEditing
          ? "Actualizá nombre, localidad, color de insignia y logotipo en taxiya.taxi_companies."
          : "Registrá una empresa o flota operativa en taxiya.taxi_companies."
      }
    >
      {open ? (
        <CompanyFormBody
          key={editingCompany?.id ?? "create"}
          editingCompany={editingCompany}
          localities={localities}
          defaultLocalityId={defaultLocalityId}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </Modal>
  );
}
