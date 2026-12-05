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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  createCampaignAction,
  updateCampaignAction,
} from "@/modules/core/actions/ads";
import {
  AD_ACTION_TYPE_LABELS,
  AD_PLACEMENT_LABELS,
  isRenderableImageUrl,
} from "@/modules/core/ads-constants";
import {
  compressAdImageToWebp,
  formatKb,
} from "@/modules/core/ads-image-compress";
import {
  campaignFormSchema,
  type CampaignFormValues,
} from "@/modules/core/ads-schemas";
import type {
  AdActionType,
  AdPlacement,
  CoreAdCampaign,
  CoreAdPackage,
  CoreAdvertiser,
} from "@/modules/core/ads-types";
import {
  dateInputARToIso,
  toDateInputValueAR,
} from "@/modules/core/formatters";
import type { AppSelectorOption, CoreLocality } from "@/modules/core/types";

function startDateARToIso(dateInput: string): string {
  const trimmed = dateInput.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00-03:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return trimmed;
}

function getDefaultDateInputs(): { start: string; end: string } {
  const now = new Date();
  const plus30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    start: toDateInputValueAR(now.toISOString()),
    end: toDateInputValueAR(plus30.toISOString()),
  };
}

export interface CampaignFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCampaign: CoreAdCampaign | null;
  advertisers: CoreAdvertiser[];
  packages: CoreAdPackage[];
  apps: AppSelectorOption[];
  localities: CoreLocality[];
  onSuccess?: (message: string) => void;
}

function buildDefaults(
  campaign: CoreAdCampaign | null,
  apps: AppSelectorOption[]
): CampaignFormValues {
  if (!campaign) {
    const { start, end } = getDefaultDateInputs();
    return {
      id: "",
      title: "",
      is_house_ad: false,
      advertiser_id: "",
      package_id: "",
      image_url: "",
      placement: "home_banner",
      action_type: "whatsapp",
      action_value: "",
      priority_weight: 1,
      agreed_price: 0,
      currency: "USD",
      starts_at: start,
      expires_at: end,
      is_active: true,
      target_app_ids: apps.length === 1 ? [apps[0].id] : [],
      all_localities: true,
      target_locality_ids: [],
    };
  }

  return {
    id: campaign.id,
    title: campaign.title,
    is_house_ad: campaign.is_house_ad,
    advertiser_id: campaign.advertiser_id ?? "",
    package_id: campaign.package_id ?? "",
    image_url: campaign.image_url,
    placement: campaign.placement,
    action_type: campaign.action_type,
    action_value: campaign.action_value ?? "",
    priority_weight: campaign.priority_weight,
    agreed_price: campaign.agreed_price,
    currency: campaign.currency || "USD",
    starts_at: toDateInputValueAR(campaign.starts_at),
    expires_at: toDateInputValueAR(campaign.expires_at),
    is_active: campaign.is_active,
    target_app_ids: campaign.target_app_ids,
    all_localities: campaign.target_locality_ids.length === 0,
    target_locality_ids: campaign.target_locality_ids,
  };
}

function CampaignFormBody({
  editingCampaign,
  advertisers,
  packages,
  apps,
  localities,
  onClose,
  onSuccess,
}: {
  editingCampaign: CoreAdCampaign | null;
  advertisers: CoreAdvertiser[];
  packages: CoreAdPackage[];
  apps: AppSelectorOption[];
  localities: CoreLocality[];
  onClose: () => void;
  onSuccess?: (message: string) => void;
}) {
  const isEditing = Boolean(editingCampaign);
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
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: buildDefaults(editingCampaign, apps),
  });

  const isHouseAd = useWatch({ control, name: "is_house_ad" });
  const selectedAdvertiserId = useWatch({ control, name: "advertiser_id" });
  const selectedPackageId = useWatch({ control, name: "package_id" });
  const placement = useWatch({ control, name: "placement" });
  const actionType = useWatch({ control, name: "action_type" });
  const imageUrl = useWatch({ control, name: "image_url" });
  const isActive = useWatch({ control, name: "is_active" });
  const targetAppIds = useWatch({ control, name: "target_app_ids" });
  const allLocalities = useWatch({ control, name: "all_localities" });
  const targetLocalityIds = useWatch({ control, name: "target_locality_ids" });

  const selectedPackage = packages.find((pkg) => pkg.id === selectedPackageId);
  const selectedAdvertiser = advertisers.find(
    (adv) => adv.id === selectedAdvertiserId
  );
  const exceedsMaxApps =
    Boolean(selectedPackage) &&
    targetAppIds.length > (selectedPackage?.max_apps ?? 0);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadError(null);
    setCompressionStats(null);
    setIsUploading(true);

    const compressed = await compressAdImageToWebp(file, placement);
    if (!compressed.ok) {
      setIsUploading(false);
      setUploadError(compressed.error);
      notifyError("No se pudo comprimir la imagen", {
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

      const response = await fetch("/api/ads/upload", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        const message =
          payload.error ?? "No se pudo subir la imagen a core_public.";
        setUploadError(message);
        notifyError("No se pudo subir el creativo", { description: message });
        setIsUploading(false);
        return;
      }

      setValue("image_url", payload.url, { shouldValidate: true });
      notifySuccess("Creativo WebP subido", {
        description: `Peso final: ${formatKb(compressed.compressedBytes)}.`,
      });
      setIsUploading(false);
    } catch {
      const message =
        "No se pudo subir la imagen. Revisá la conexión y probá de nuevo.";
      setUploadError(message);
      notifyError("Error de conexión al subir", { description: message });
      setIsUploading(false);
    }
  }

  function handleHouseAdToggle(checked: boolean) {
    setValue("is_house_ad", checked, { shouldValidate: true });
    if (checked) {
      setValue("advertiser_id", "", { shouldValidate: true });
      setValue("package_id", "", { shouldValidate: true });
      setValue("agreed_price", 0, { shouldValidate: true });
    }
  }

  function handlePackageChange(nextPackageId: string) {
    const normalized = nextPackageId === "none" ? "" : nextPackageId;
    setValue("package_id", normalized, { shouldValidate: true });

    const pkg = packages.find((item) => item.id === normalized);
    if (pkg) {
      setValue("agreed_price", pkg.suggested_price_usd, {
        shouldValidate: true,
      });
      setValue("priority_weight", pkg.priority_weight, {
        shouldValidate: true,
      });
    }
  }

  function toggleTargetApp(appId: string, checked: boolean) {
    const next = checked
      ? Array.from(new Set([...targetAppIds, appId]))
      : targetAppIds.filter((id) => id !== appId);
    setValue("target_app_ids", next, { shouldValidate: true });
  }

  function toggleTargetLocality(localityId: string, checked: boolean) {
    const next = checked
      ? Array.from(new Set([...targetLocalityIds, localityId]))
      : targetLocalityIds.filter((id) => id !== localityId);
    setValue("target_locality_ids", next, { shouldValidate: true });
  }

  function onSubmit(values: CampaignFormValues) {
    setServerError(null);
    const startIso = startDateARToIso(values.starts_at);
    const endIso = dateInputARToIso(values.expires_at) ?? values.expires_at;

    const payload: CampaignFormValues = {
      ...values,
      starts_at: startIso,
      expires_at: endIso,
    };

    startTransition(async () => {
      const result = isEditing
        ? await updateCampaignAction(payload)
        : await createCampaignAction(payload);

      if (!result.ok) {
        setServerError(result.error);
        notifyError("No se pudo guardar la campaña", {
          description: result.error,
        });
        return;
      }

      notifySuccess(result.message);
      onSuccess?.(result.message);
      onClose();
    });
  }

  const previewSrc = localPreviewUrl || imageUrl;
  const actionPlaceholder =
    actionType === "whatsapp"
      ? "+5493835400000"
      : actionType === "url"
        ? "https://comercio.com"
        : actionType === "deep_link"
          ? "karrito://promo/123"
          : "";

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
        {/* Promoción cruzada */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/45 px-3.5 py-3">
          <div className="space-y-0.5">
            <Label
              htmlFor="campaign-house-ad"
              className="cursor-pointer text-sm font-semibold text-foreground"
            >
              Promoción cruzada interna
            </Label>
            <p className="text-xs text-muted-foreground">
              Campaña propia del estudio sin cobro ni anunciante obligatorio.
            </p>
          </div>
          <Switch
            id="campaign-house-ad"
            checked={isHouseAd}
            disabled={isPending}
            onCheckedChange={handleHouseAdToggle}
          />
        </div>

        {/* Título y formato */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-title">Título</Label>
            <Input
              id="campaign-title"
              placeholder="Promo verano Farmacia Norte"
              disabled={isPending}
              aria-invalid={Boolean(errors.title)}
              {...register("title")}
            />
            {errors.title ? (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campaign-placement">Formato</Label>
            <Select
              value={placement}
              onValueChange={(value) => {
                if (value === "home_banner" || value === "interstitial") {
                  setValue("placement", value as AdPlacement, {
                    shouldValidate: true,
                  });
                }
              }}
              disabled={isPending}
            >
              <SelectTrigger id="campaign-placement" className="w-full">
                <SelectValue>{AD_PLACEMENT_LABELS[placement]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="home_banner">
                  Banner principal (máx. 1200 px)
                </SelectItem>
                <SelectItem value="interstitial">
                  Intersticial (máx. 1440 px)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Anunciante y paquete */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-advertiser">
              Anunciante {isHouseAd ? "(opcional)" : ""}
            </Label>
            <Select
              value={selectedAdvertiserId || "none"}
              onValueChange={(value) => {
                setValue(
                  "advertiser_id",
                  !value || value === "none" ? "" : value,
                  { shouldValidate: true }
                );
              }}
              disabled={isPending}
            >
              <SelectTrigger id="campaign-advertiser" className="w-full">
                <SelectValue>
                  {selectedAdvertiser?.business_name ?? "Sin anunciante"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin anunciante</SelectItem>
                {advertisers.map((adv) => (
                  <SelectItem key={adv.id} value={adv.id}>
                    {adv.business_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.advertiser_id ? (
              <p className="text-xs text-destructive">
                {errors.advertiser_id.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campaign-package">Paquete (opcional)</Label>
            <Select
              value={selectedPackageId || "none"}
              onValueChange={(value) => handlePackageChange(value ?? "none")}
              disabled={isPending}
            >
              <SelectTrigger id="campaign-package" className="w-full">
                <SelectValue>
                  {selectedPackage
                    ? `${selectedPackage.name} (US$ ${selectedPackage.suggested_price_usd})`
                    : "Sin paquete"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin paquete</SelectItem>
                {packages
                  .filter(
                    (pkg) => pkg.is_active || pkg.id === selectedPackageId
                  )
                  .map((pkg) => (
                    <SelectItem key={pkg.id} value={pkg.id}>
                      {pkg.name} (hasta {pkg.max_apps}{" "}
                      {pkg.max_apps === 1 ? "app" : "apps"}, US${" "}
                      {pkg.suggested_price_usd})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Creativo WebP */}
        <div className="space-y-3 rounded-xl border border-border bg-secondary/25 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <Label
                htmlFor="campaign-image-file"
                className="text-sm font-semibold text-foreground"
              >
                Imagen del creativo (WebP menor a 80 KB)
              </Label>
              <p className="text-xs text-muted-foreground">
                Se comprime en el navegador a WebP antes de subirla a{" "}
                <code className="font-mono">core_public</code>.
              </p>
            </div>
            <label
              htmlFor="campaign-image-file"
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
                  <span>Subir imagen</span>
                </>
              )}
            </label>
            <input
              id="campaign-image-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={isPending || isUploading}
              onChange={handleFileSelect}
            />
          </div>

          {uploadError ? (
            <ErrorState
              compact
              title="No se pudo subir la imagen"
              description={uploadError}
            />
          ) : null}

          {compressionStats ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[color-mix(in_srgb,var(--aurora-success)_30%,transparent)] bg-[color-mix(in_srgb,var(--aurora-success)_10%,transparent)] px-3 py-2 text-xs text-foreground">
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
            <div className="relative h-36 w-full overflow-hidden rounded-xl border border-border bg-card">
              <Image
                src={previewSrc}
                alt="Vista previa del creativo"
                fill
                unoptimized
                className="object-contain"
              />
            </div>
          ) : (
            <div className="flex h-24 items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/60 text-xs text-muted-foreground">
              <AppIcon name="image" size="sm" />
              <span>Sin imagen cargada</span>
            </div>
          )}

          <div className="space-y-1">
            <Label
              htmlFor="campaign-image-url"
              className="text-xs text-muted-foreground"
            >
              URL pública del creativo
            </Label>
            <Input
              id="campaign-image-url"
              placeholder="https://.../storage/v1/object/public/core_public/campaigns/..."
              className="font-mono text-xs"
              disabled={isPending || isUploading}
              aria-invalid={Boolean(errors.image_url)}
              {...register("image_url")}
            />
            {errors.image_url ? (
              <p className="text-xs text-destructive">
                {errors.image_url.message}
              </p>
            ) : null}
          </div>
        </div>

        {/* Acción al tocar */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-action-type">Acción al tocar</Label>
            <Select
              value={actionType}
              onValueChange={(value) => {
                if (
                  value === "whatsapp" ||
                  value === "url" ||
                  value === "deep_link" ||
                  value === "none"
                ) {
                  setValue("action_type", value as AdActionType, {
                    shouldValidate: true,
                  });
                  if (value === "none") {
                    setValue("action_value", "", { shouldValidate: true });
                  }
                }
              }}
              disabled={isPending}
            >
              <SelectTrigger id="campaign-action-type" className="w-full">
                <SelectValue>{AD_ACTION_TYPE_LABELS[actionType]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="url">Enlace web</SelectItem>
                <SelectItem value="deep_link">Deep link</SelectItem>
                <SelectItem value="none">Sin acción</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campaign-action-value">Destino de la acción</Label>
            <Input
              id="campaign-action-value"
              placeholder={actionPlaceholder}
              disabled={isPending || actionType === "none"}
              aria-invalid={Boolean(errors.action_value)}
              {...register("action_value")}
            />
            {errors.action_value ? (
              <p className="text-xs text-destructive">
                {errors.action_value.message}
              </p>
            ) : null}
          </div>
        </div>

        {/* Precio, moneda, peso */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-price">Precio acordado</Label>
            <Input
              id="campaign-price"
              type="number"
              min={0}
              step="0.01"
              className="font-mono tabular-nums"
              disabled={isPending}
              aria-invalid={Boolean(errors.agreed_price)}
              {...register("agreed_price", { valueAsNumber: true })}
            />
            {errors.agreed_price ? (
              <p className="text-xs text-destructive">
                {errors.agreed_price.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campaign-currency">Moneda</Label>
            <Input
              id="campaign-currency"
              placeholder="USD"
              className="font-mono uppercase"
              disabled={isPending}
              aria-invalid={Boolean(errors.currency)}
              {...register("currency")}
            />
            {errors.currency ? (
              <p className="text-xs text-destructive">
                {errors.currency.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campaign-weight">Peso de rotación</Label>
            <Input
              id="campaign-weight"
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

        {/* Fechas */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-starts">Fecha de inicio</Label>
            <Input
              id="campaign-starts"
              type="date"
              className="font-mono tabular-nums"
              disabled={isPending}
              aria-invalid={Boolean(errors.starts_at)}
              {...register("starts_at")}
            />
            {errors.starts_at ? (
              <p className="text-xs text-destructive">
                {errors.starts_at.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="campaign-expires">Fecha de vencimiento</Label>
            <Input
              id="campaign-expires"
              type="date"
              className="font-mono tabular-nums"
              disabled={isPending}
              aria-invalid={Boolean(errors.expires_at)}
              {...register("expires_at")}
            />
            {errors.expires_at ? (
              <p className="text-xs text-destructive">
                {errors.expires_at.message}
              </p>
            ) : null}
          </div>
        </div>

        {/* Segmentación */}
        <div className="space-y-3 rounded-xl border border-border bg-secondary/25 p-3.5">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Aplicaciones destino
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {apps.map((app) => {
                const checked = targetAppIds.includes(app.id);
                return (
                  <label
                    key={app.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-xs transition-colors hover:border-primary/40"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={isPending}
                      onCheckedChange={(value) =>
                        toggleTargetApp(app.id, Boolean(value))
                      }
                    />
                    <span className="truncate font-medium text-foreground">
                      {app.name}
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.target_app_ids ? (
              <p className="text-xs text-destructive">
                {errors.target_app_ids.message}
              </p>
            ) : null}
            {exceedsMaxApps && selectedPackage ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-[color-mix(in_srgb,var(--aurora-warning)_40%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_12%,transparent)] px-3 py-2 text-xs text-foreground">
                <AppIcon
                  name="alertTriangle"
                  size="sm"
                  className="mt-0.5 shrink-0 text-[var(--aurora-warning)]"
                />
                <p>
                  Seleccionaste {targetAppIds.length} aplicaciones, pero el
                  paquete &ldquo;{selectedPackage.name}&rdquo; contempla hasta{" "}
                  {selectedPackage.max_apps}. Podés guardar igual si acordaste
                  una excepción.
                </p>
              </div>
            ) : null}
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="campaign-all-localities"
                className="cursor-pointer text-sm font-semibold text-foreground"
              >
                Todas las localidades
              </Label>
              <Switch
                id="campaign-all-localities"
                checked={allLocalities}
                disabled={isPending}
                onCheckedChange={(checked) => {
                  setValue("all_localities", checked, { shouldValidate: true });
                  if (checked) {
                    setValue("target_locality_ids", [], {
                      shouldValidate: true,
                    });
                  }
                }}
              />
            </div>

            {!allLocalities ? (
              <div className="grid gap-2 sm:grid-cols-3">
                {localities.map((loc) => {
                  const checked = targetLocalityIds.includes(loc.id);
                  return (
                    <label
                      key={loc.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-xs transition-colors hover:border-primary/40"
                    >
                      <Checkbox
                        checked={checked}
                        disabled={isPending}
                        onCheckedChange={(value) =>
                          toggleTargetLocality(loc.id, Boolean(value))
                        }
                      />
                      <span className="truncate text-foreground">
                        {loc.name}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                La campaña rotará en todas las localidades (
                <code className="font-mono">locality_id = null</code>).
              </p>
            )}

            {errors.target_locality_ids ? (
              <p className="text-xs text-destructive">
                {errors.target_locality_ids.message}
              </p>
            ) : null}
          </div>
        </div>

        {/* Activa */}
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5">
          <Label
            htmlFor="campaign-is-active"
            className="cursor-pointer text-sm font-semibold text-foreground"
          >
            Campaña activa
          </Label>
          <Switch
            id="campaign-is-active"
            checked={isActive}
            disabled={isPending}
            onCheckedChange={(checked) =>
              setValue("is_active", checked, { shouldValidate: true })
            }
          />
        </div>

        {/* Footer */}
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
            {isEditing ? "Guardar cambios" : "Crear campaña"}
          </AuroraButton>
        </div>
      </form>
    </div>
  );
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  editingCampaign,
  advertisers,
  packages,
  apps,
  localities,
  onSuccess,
}: CampaignFormDialogProps) {
  const isEditing = Boolean(editingCampaign);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={isEditing ? "Editar campaña" : "Crear campaña"}
      description={
        isEditing
          ? "Actualizá creativo, fechas, precio y segmentación en core.ad_campaigns."
          : "Configurá una campaña multi-aplicación y su creativo WebP en core_public."
      }
    >
      {open ? (
        <CampaignFormBody
          key={editingCampaign?.id ?? "create"}
          editingCampaign={editingCampaign}
          advertisers={advertisers}
          packages={packages}
          apps={apps}
          localities={localities}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      ) : null}
    </Modal>
  );
}
