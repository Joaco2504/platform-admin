"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { AppIcon } from "@/components/aurora/app-icon";
import { ApplicationBadge } from "@/components/aurora/application-badge";
import { AuroraButton } from "@/components/aurora/button";
import { ConfirmationDialog } from "@/components/aurora/confirmation-dialog";
import {
  FilterSelect,
  type FilterSelectOption,
} from "@/components/aurora/filter-select";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
  notifyWarning,
} from "@/components/aurora/toast-notification";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  previewPushAudienceAction,
  sendPushCampaignAction,
} from "@/modules/core/actions/push";
import { formatIntegerAR } from "@/modules/core/formatters";
import {
  parsePushDataJson,
  PUSH_BODY_MAX_LENGTH,
  PUSH_TIER_OPTIONS,
  PUSH_TITLE_MAX_LENGTH,
} from "@/modules/core/push-schemas";
import type {
  PushAppOption,
  PushAudienceFilter,
  PushAudiencePreview,
  PushLocalityOption,
  PushTierFilter,
} from "@/modules/core/push-types";

const TAXIYA_APP_IDS = new Set(["taxiya_pasajeros", "taxiya_conductores"]);

export interface PushComposerProps {
  initialAppId: string;
  apps: PushAppOption[];
  localities: PushLocalityOption[];
  initialAudience: PushAudiencePreview;
}

export function PushComposer({
  initialAppId,
  apps,
  localities,
  initialAudience,
}: PushComposerProps) {
  const router = useRouter();
  const audienceRequestRef = React.useRef(0);

  const [appId, setAppId] = React.useState<string>(initialAppId);
  const [localityId, setLocalityId] = React.useState<string>("all");
  const [tier, setTier] = React.useState<PushTierFilter>("all");
  const [respectTaxiyaPromoPreference, setRespectTaxiyaPromoPreference] =
    React.useState<boolean>(true);

  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [showDataEditor, setShowDataEditor] = React.useState(false);
  const [dataJson, setDataJson] = React.useState("");
  const [dryRun, setDryRun] = React.useState(false);

  const [audience, setAudience] =
    React.useState<PushAudiencePreview>(initialAudience);
  const [isCalculatingAudience, setIsCalculatingAudience] =
    React.useState(false);
  const [audienceError, setAudienceError] = React.useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [isSending, setIsSending] = React.useState(false);

  const selectedApp = React.useMemo(
    () => apps.find((app) => app.id === appId) ?? null,
    [apps, appId]
  );

  const selectedLocality = React.useMemo(
    () => localities.find((loc) => loc.id === localityId) ?? null,
    [localities, localityId]
  );

  const selectedTierLabel = React.useMemo(
    () =>
      PUSH_TIER_OPTIONS.find((opt) => opt.value === tier)?.label ??
      "Todos los planes",
    [tier]
  );

  const includesTaxiya = appId === "all" || TAXIYA_APP_IDS.has(appId);

  const parsedDataState = React.useMemo(
    () => parsePushDataJson(dataJson),
    [dataJson]
  );

  const dataKeysCount = parsedDataState.ok
    ? Object.keys(parsedDataState.data).length
    : 0;

  const appSelectOptions = React.useMemo<FilterSelectOption[]>(
    () => [
      {
        value: "all",
        label: "Todas las aplicaciones",
        icon: "apps",
      },
      ...apps.map((app) => ({
        value: app.id,
        label: app.name,
        icon: "app" as const,
        badge: app.firebaseConfigured ? "Firebase activo" : "Sin credenciales",
      })),
    ],
    [apps]
  );

  const localitySelectOptions = React.useMemo<FilterSelectOption[]>(
    () => [
      {
        value: "all",
        label: "Todas las localidades",
        icon: "globe",
      },
      ...localities.map((loc) => ({
        value: loc.id,
        label: loc.name,
        icon: "mapPin" as const,
        badge: loc.province,
      })),
    ],
    [localities]
  );

  const tierSelectOptions = React.useMemo<FilterSelectOption[]>(
    () =>
      PUSH_TIER_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
      })),
    []
  );

  const runAudienceCalculation = React.useCallback(
    async (filter: PushAudienceFilter) => {
      const requestId = audienceRequestRef.current + 1;
      audienceRequestRef.current = requestId;
      setIsCalculatingAudience(true);
      setAudienceError(null);

      const res = await previewPushAudienceAction(filter);
      if (audienceRequestRef.current !== requestId) {
        return;
      }

      setIsCalculatingAudience(false);
      if (!res.ok) {
        setAudienceError(res.error);
        notifyError(res.error);
        return;
      }

      if (res.data) {
        setAudience(res.data);
      }
    },
    []
  );

  function handleAppChange(nextAppId: string) {
    setAppId(nextAppId);
    void runAudienceCalculation({
      appId: nextAppId,
      localityId,
      tier,
      respectTaxiyaPromoPreference,
    });
  }

  function handleLocalityChange(nextLocalityId: string) {
    setLocalityId(nextLocalityId);
    void runAudienceCalculation({
      appId,
      localityId: nextLocalityId,
      tier,
      respectTaxiyaPromoPreference,
    });
  }

  function handleTierChange(nextTierValue: string) {
    const nextTier = (
      nextTierValue === "free" ||
      nextTierValue === "no_ads" ||
      nextTierValue === "premium"
        ? nextTierValue
        : "all"
    ) as PushTierFilter;
    setTier(nextTier);
    void runAudienceCalculation({
      appId,
      localityId,
      tier: nextTier,
      respectTaxiyaPromoPreference,
    });
  }

  function handleTaxiyaPromoToggle(nextValue: boolean) {
    setRespectTaxiyaPromoPreference(nextValue);
    void runAudienceCalculation({
      appId,
      localityId,
      tier,
      respectTaxiyaPromoPreference: nextValue,
    });
  }

  const configuredTokensInAudience = React.useMemo(
    () =>
      audience.breakdown
        .filter((item) => item.firebaseConfigured)
        .reduce((sum, item) => sum + item.tokensCount, 0),
    [audience.breakdown]
  );

  const hasValidFormContent =
    title.trim().length > 0 &&
    title.trim().length <= PUSH_TITLE_MAX_LENGTH &&
    body.trim().length > 0 &&
    body.trim().length <= PUSH_BODY_MAX_LENGTH &&
    parsedDataState.ok;

  const canExecuteRealSend =
    hasValidFormContent &&
    audience.totalDevices > 0 &&
    configuredTokensInAudience > 0 &&
    !isCalculatingAudience &&
    !isSending;

  const canExecuteDryRun =
    hasValidFormContent && !isCalculatingAudience && !isSending;

  async function executeSend() {
    setIsSending(true);
    const res = await sendPushCampaignAction({
      appId,
      localityId,
      tier,
      respectTaxiyaPromoPreference,
      title: title.trim(),
      body: body.trim(),
      dataJson,
      dryRun,
    });
    setIsSending(false);
    setConfirmOpen(false);

    if (!res.ok) {
      notifyError(res.error);
      return;
    }

    if (res.data?.warning) {
      notifyWarning(res.message, {
        description: res.data.errorSummary ?? undefined,
      });
    } else {
      notifySuccess(res.message);
    }

    if (!dryRun) {
      setTitle("");
      setBody("");
      setDataJson("");
      setShowDataEditor(false);
      if ((res.data?.prunedTokens ?? 0) > 0) {
        void runAudienceCalculation({
          appId,
          localityId,
          tier,
          respectTaxiyaPromoPreference,
        });
      }
    }

    router.refresh();
  }

  function handlePrimarySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasValidFormContent) {
      notifyError("Revisá el título, el mensaje y el payload JSON antes de continuar.");
      return;
    }

    if (dryRun) {
      void executeSend();
      return;
    }

    if (audience.totalDevices === 0) {
      notifyWarning(
        "No hay dispositivos registrados para esta segmentación. Podés activar el modo simulación para registrar una prueba."
      );
      return;
    }

    if (configuredTokensInAudience === 0) {
      notifyError(
        "Ninguna aplicación con dispositivos en esta audiencia tiene credenciales de Firebase cargadas."
      );
      return;
    }

    setConfirmOpen(true);
  }

  const previewAppName = selectedApp?.name ?? "Plataforma (todas las apps)";

  return (
    <section
      aria-label="Compositor de campañas y audiencia"
      className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.95fr)]"
    >
      {/* Columna izquierda: Compositor + vista previa móvil */}
      <form
        onSubmit={handlePrimarySubmit}
        className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-[var(--aurora-shadow-xs)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-primary)_13%,transparent)] text-primary">
              <AppIcon name="send" size="sm" />
            </span>
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                Nueva notificación push
              </h2>
              <p className="text-xs text-muted-foreground">
                Segmentá destinatarios por aplicación, localidad y plan antes de
                enviar por Firebase Cloud Messaging.
              </p>
            </div>
          </div>

          {dryRun ? (
            <StatusBadge tone="info" icon="flask" label="Modo simulación" />
          ) : null}
        </div>

        {/* Filtros de segmentación */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Aplicación
            </Label>
            <FilterSelect
              value={appId}
              onValueChange={handleAppChange}
              options={appSelectOptions}
              ariaLabel="Seleccionar aplicación destino"
              className="w-full"
              triggerClassName="w-full min-w-0"
              disabled={isSending}
            />
            {selectedApp ? (
              <div className="pt-0.5">
                <StatusBadge
                  tone={selectedApp.firebaseConfigured ? "success" : "warning"}
                  label={
                    selectedApp.firebaseConfigured
                      ? `Firebase ${selectedApp.firebaseKey} activo`
                      : `Sin credenciales ${selectedApp.firebaseKey}`
                  }
                />
              </div>
            ) : (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {apps.map((app) => (
                  <span
                    key={app.id}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                      app.firebaseConfigured
                        ? "border-[color-mix(in_srgb,var(--aurora-success)_30%,transparent)] bg-[color-mix(in_srgb,var(--aurora-success)_10%,transparent)] text-[#0E7A56] dark:text-[#32D6A2]"
                        : "border-[color-mix(in_srgb,var(--aurora-warning)_36%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_12%,transparent)] text-[#9E5B08] dark:text-[#FFC06B]"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
                        app.firebaseConfigured
                          ? "bg-[var(--aurora-success)]"
                          : "bg-[var(--aurora-warning)]"
                      )}
                    />
                    <span>{app.firebaseKey}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Localidad
            </Label>
            <FilterSelect
              value={localityId}
              onValueChange={handleLocalityChange}
              options={localitySelectOptions}
              ariaLabel="Seleccionar localidad destino"
              className="w-full"
              triggerClassName="w-full min-w-0"
              disabled={isSending}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Plan
            </Label>
            <FilterSelect
              value={tier}
              onValueChange={handleTierChange}
              options={tierSelectOptions}
              icon="crown"
              ariaLabel="Filtrar por plan de suscripción"
              className="w-full"
              triggerClassName="w-full min-w-0"
              disabled={isSending}
            />
          </div>
        </div>

        {/* Interruptor de preferencia promocional TaxiYa */}
        <div
          className={cn(
            "flex items-center justify-between gap-4 rounded-xl border border-border bg-secondary/35 px-3.5 py-3",
            !includesTaxiya && "opacity-65"
          )}
        >
          <div className="space-y-0.5">
            <Label
              htmlFor="push-respect-taxiya-promo"
              className="cursor-pointer text-xs font-semibold text-foreground"
            >
              Respetar preferencia promocional en TaxiYa
            </Label>
            <p className="text-xs text-muted-foreground">
              Excluye cuentas de TaxiYa que desactivaron notificaciones
              promocionales (
              <code className="font-mono text-[11px]">
                notify_promos = false
              </code>
              ).
            </p>
          </div>
          <Switch
            id="push-respect-taxiya-promo"
            checked={respectTaxiyaPromoPreference}
            onCheckedChange={handleTaxiyaPromoToggle}
            disabled={isSending}
          />
        </div>

        {/* Título y mensaje */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="push-title"
                className="text-xs font-semibold text-foreground"
              >
                Título
              </Label>
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  title.length > PUSH_TITLE_MAX_LENGTH
                    ? "font-semibold text-[#B83248] dark:text-[#FF8A9B]"
                    : "text-muted-foreground"
                )}
              >
                {title.length}/{PUSH_TITLE_MAX_LENGTH}
              </span>
            </div>
            <Input
              id="push-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={PUSH_TITLE_MAX_LENGTH}
              placeholder="Ej.: Actualización disponible en tu localidad"
              disabled={isSending}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="push-body"
                className="text-xs font-semibold text-foreground"
              >
                Mensaje
              </Label>
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  body.length > PUSH_BODY_MAX_LENGTH
                    ? "font-semibold text-[#B83248] dark:text-[#FF8A9B]"
                    : "text-muted-foreground"
                )}
              >
                {body.length}/{PUSH_BODY_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              id="push-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={PUSH_BODY_MAX_LENGTH}
              rows={3}
              placeholder="Escribí un mensaje breve y directo para la pantalla del teléfono."
              disabled={isSending}
              required
            />
          </div>

          {/* Bloque desplegable para payload data JSON */}
          <div className="rounded-xl border border-border bg-secondary/25">
            <button
              type="button"
              onClick={() => setShowDataEditor((prev) => !prev)}
              aria-expanded={showDataEditor}
              className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2">
                <AppIcon
                  name="code"
                  size="sm"
                  className="text-muted-foreground"
                />
                <span>Payload data adicional (JSON opcional)</span>
                {dataKeysCount > 0 ? (
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] px-2 py-0.5 font-mono text-[10px] font-semibold text-primary tabular-nums">
                    {dataKeysCount} {dataKeysCount === 1 ? "clave" : "claves"}
                  </span>
                ) : null}
              </span>
              <AppIcon
                name={showDataEditor ? "chevronUp" : "chevronDown"}
                size="sm"
                className="text-muted-foreground"
              />
            </button>

            {showDataEditor ? (
              <div className="space-y-2 border-t border-border/80 px-3.5 py-3">
                <Textarea
                  id="push-data-json"
                  value={dataJson}
                  onChange={(event) => setDataJson(event.target.value)}
                  rows={4}
                  placeholder={'{\n  "screen": "home",\n  "campaign": "aviso_local"\n}'}
                  disabled={isSending}
                  className="font-mono text-xs"
                  aria-label="Payload JSON adicional de pares clave-valor"
                />
                {!parsedDataState.ok ? (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#B83248] dark:text-[#FF8A9B]">
                    <AppIcon name="alertTriangle" size="xs" />
                    <span>{parsedDataState.error}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Usá únicamente pares clave-valor de texto (string) compatibles
                    con FCM.
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Vista previa tipo notificación móvil */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">
            Vista previa en dispositivo móvil
          </p>
          <div className="rounded-2xl border border-border bg-secondary/45 p-3.5">
            <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-3.5 shadow-[var(--aurora-shadow-sm)]">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-primary)_14%,transparent)] text-primary">
                  <AppIcon name="bell" size="sm" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="truncate font-semibold text-foreground/85">
                      {previewAppName}
                    </span>
                    <span className="shrink-0">ahora</span>
                  </div>
                  <p className="truncate text-sm font-bold text-foreground">
                    {title.trim() || "Título de la notificación"}
                  </p>
                  <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {body.trim() ||
                      "El texto del mensaje aparecerá acá tal como lo verá el usuario en la barra de notificaciones."}
                  </p>
                  {dataKeysCount > 0 ? (
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        <AppIcon name="code" size="xs" />
                        <span>
                          +{dataKeysCount}{" "}
                          {dataKeysCount === 1 ? "dato extra" : "datos extra"}
                        </span>
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interruptor modo simulación y botón de envío */}
        <div className="flex flex-col gap-4 border-t border-border/80 pt-4">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-secondary/35 px-3.5 py-3">
            <div className="space-y-0.5">
              <Label
                htmlFor="push-dry-run"
                className="cursor-pointer text-xs font-semibold text-foreground"
              >
                Modo simulación (sin enviar a teléfonos)
              </Label>
              <p className="text-xs text-muted-foreground">
                Calcula la audiencia real y guarda el registro en el historial
                con estado Simulación sin llamar a FCM.
              </p>
            </div>
            <Switch
              id="push-dry-run"
              checked={dryRun}
              onCheckedChange={setDryRun}
              disabled={isSending}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {dryRun
                ? "La simulación se registra directo sin confirmación adicional."
                : audience.totalDevices === 0
                  ? "No hay dispositivos en esta audiencia para un envío real."
                  : configuredTokensInAudience === 0
                    ? "Faltan credenciales Firebase para las aplicaciones con dispositivos."
                    : `Alcance actual: ${formatIntegerAR(configuredTokensInAudience)} ${
                        configuredTokensInAudience === 1
                          ? "dispositivo habilitado"
                          : "dispositivos habilitados"
                      }.`}
            </p>

            <AuroraButton
              type="submit"
              variant="primary"
              leftIcon={dryRun ? "flask" : "send"}
              loading={isSending}
              disabled={dryRun ? !canExecuteDryRun : !canExecuteRealSend}
            >
              {dryRun ? "Ejecutar simulación" : "Enviar notificación"}
            </AuroraButton>
          </div>
        </div>
      </form>

      {/* Columna derecha: Panel de audiencia en vivo */}
      <aside
        aria-label="Audiencia en vivo"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--aurora-shadow-xs)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 pb-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--aurora-turquoise)_14%,transparent)] text-[#0E7A65] dark:text-[#20D9C2]">
              <AppIcon name="target" size="sm" />
            </span>
            <div className="space-y-0.5">
              <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                Audiencia en vivo
              </h2>
              <p className="text-xs text-muted-foreground">
                Conteo deduplicado excluyendo cuentas baneadas y membresías
                suspendidas.
              </p>
            </div>
          </div>

          <AuroraButton
            type="button"
            variant="secondary"
            size="sm"
            leftIcon="refresh"
            loading={isCalculatingAudience}
            disabled={isSending}
            onClick={() =>
              void runAudienceCalculation({
                appId,
                localityId,
                tier,
                respectTaxiyaPromoPreference,
              })
            }
          >
            Calcular audiencia
          </AuroraButton>
        </div>

        {/* Resumen numérico */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
            <p className="text-xs font-medium text-muted-foreground">
              Dispositivos alcanzados
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-foreground tabular-nums">
              {formatIntegerAR(audience.totalDevices)}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
            <p className="text-xs font-medium text-muted-foreground">
              Usuarios únicos
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-foreground tabular-nums">
              {formatIntegerAR(audience.uniqueUsers)}
            </p>
          </div>
        </div>

        {audience.excludedByTaxiyaPromoCount > 0 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/30 px-3.5 py-2.5 text-xs text-muted-foreground">
            <AppIcon
              name="info"
              size="sm"
              className="mt-0.5 shrink-0 text-primary"
            />
            <p>
              Se excluyeron{" "}
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {formatIntegerAR(audience.excludedByTaxiyaPromoCount)}
              </span>{" "}
              {audience.excludedByTaxiyaPromoCount === 1
                ? "dispositivo de TaxiYa"
                : "dispositivos de TaxiYa"}{" "}
              con preferencia promocional desactivada.
            </p>
          </div>
        ) : null}

        {audienceError ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-[color-mix(in_srgb,var(--aurora-error)_36%,transparent)] bg-[color-mix(in_srgb,var(--aurora-error)_12%,transparent)] px-3.5 py-3 text-xs text-[#B83248] dark:text-[#FF8A9B]">
            <AppIcon
              name="alertTriangle"
              size="sm"
              className="mt-0.5 shrink-0"
            />
            <p>{audienceError}</p>
          </div>
        ) : null}

        {/* Alerta ámbar si falta alguna credencial FIREBASE_<KEY>_* */}
        {audience.unconfiguredSelectedApps.length > 0 ? (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-[color-mix(in_srgb,var(--aurora-warning)_42%,transparent)] bg-[color-mix(in_srgb,var(--aurora-warning)_13%,transparent)] p-3.5 text-xs text-[#8A4F07] dark:text-[#FFC06B]"
          >
            <div className="flex items-start gap-2">
              <AppIcon
                name="alertTriangle"
                size="sm"
                className="mt-0.5 shrink-0"
              />
              <div className="space-y-1">
                <p className="font-semibold">
                  Faltan credenciales de Firebase en el servidor
                </p>
                <p className="leading-relaxed">
                  Las siguientes aplicaciones no pueden recibir envíos reales
                  hasta cargar sus variables de entorno:
                </p>
              </div>
            </div>

            <ul className="space-y-1.5 pl-6">
              {audience.unconfiguredSelectedApps.map((item) => (
                <li key={item.appId} className="space-y-0.5">
                  <span className="font-semibold">{item.appName}</span>{" "}
                  <span className="opacity-85">
                    ({formatIntegerAR(item.tokensCount)}{" "}
                    {item.tokensCount === 1 ? "dispositivo" : "dispositivos"})
                  </span>
                  <p className="font-mono text-[11px] break-all opacity-90">
                    {item.missingEnvVars.join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Desglose por aplicación */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">
              Desglose por aplicación
            </p>
            <span className="text-[11px] text-muted-foreground">
              Proyecto Firebase y estado
            </span>
          </div>

          <div className="space-y-2">
            {audience.breakdown.map((item) => (
              <div
                key={item.appId}
                className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ApplicationBadge
                      appId={item.appId}
                      name={item.appName}
                      status={item.appStatus}
                    />
                    <span className="rounded-md border border-border bg-secondary/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                      {item.firebaseKey}
                    </span>
                  </div>
                  <div>
                    <StatusBadge
                      tone={item.firebaseConfigured ? "success" : "warning"}
                      label={
                        item.firebaseConfigured
                          ? "Credenciales activas"
                          : "Credenciales faltantes"
                      }
                    />
                  </div>
                </div>

                <div className="flex items-baseline gap-4 font-mono text-xs tabular-nums sm:flex-col sm:items-end sm:gap-0.5">
                  <p className="text-sm font-bold text-foreground">
                    {formatIntegerAR(item.tokensCount)}{" "}
                    <span className="font-sans text-[11px] font-normal text-muted-foreground">
                      {item.tokensCount === 1 ? "disp." : "disps."}
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatIntegerAR(item.uniqueUsersCount)}{" "}
                    {item.uniqueUsersCount === 1 ? "usuario" : "usuarios"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {audience.totalDevices === 0 ? (
          <div className="mt-auto rounded-xl border border-dashed border-border bg-secondary/25 p-3.5 text-xs leading-relaxed text-muted-foreground">
            Todavía no hay tokens registrados en{" "}
            <code className="font-mono text-[11px]">core.device_tokens</code>{" "}
            para este segmento. Cuando los dispositivos sincronicen su token
            FCM, aparecerán acá automáticamente. Mientras tanto, podés validar
            el flujo con el modo simulación.
          </div>
        ) : null}
      </aside>

      {/* Diálogo de confirmación para envíos reales */}
      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        variant="primary"
        icon="send"
        title="Confirmar envío de notificación"
        description="Revisá la segmentación antes de despachar esta notificación a los teléfonos por Firebase Cloud Messaging."
        confirmLabel="Confirmar envío"
        cancelLabel="Cancelar"
        loading={isSending}
        onConfirm={executeSend}
      >
        <div className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-muted-foreground">Aplicación</p>
              <p className="font-semibold text-foreground">
                {selectedApp?.name ?? "Todas las aplicaciones"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Localidad</p>
              <p className="font-semibold text-foreground">
                {selectedLocality?.name ?? "Todas las localidades"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Plan</p>
              <p className="font-semibold text-foreground">
                {selectedTierLabel}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Destinatarios</p>
              <p className="font-mono font-semibold text-foreground tabular-nums">
                {formatIntegerAR(audience.totalDevices)}{" "}
                {audience.totalDevices === 1 ? "dispositivo" : "dispositivos"} (
                {formatIntegerAR(audience.uniqueUsers)}{" "}
                {audience.uniqueUsers === 1 ? "usuario" : "usuarios"})
              </p>
            </div>
          </div>

          <div className="border-t border-border/80 pt-2.5">
            <p className="font-semibold text-foreground">{title.trim()}</p>
            <p className="mt-0.5 line-clamp-3 text-muted-foreground">
              {body.trim()}
            </p>
          </div>
        </div>
      </ConfirmationDialog>
    </section>
  );
}
