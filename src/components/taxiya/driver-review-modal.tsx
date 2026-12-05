"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { ConfirmationDialog } from "@/components/aurora/confirmation-dialog";
import { ErrorState } from "@/components/aurora/error-state";
import { Modal } from "@/components/aurora/modal";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@/components/aurora/status-badge";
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
import { buildWhatsAppUrl } from "@/modules/core/ads-constants";
import {
  formatDateAR,
  formatDateTimeAR,
  formatDecimalAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import {
  moderateDriverStatusAction,
  updateDriverAssignmentAction,
} from "@/modules/taxiya/actions";
import {
  DRIVER_STATUS_LABELS,
  formatCarTypeLabel,
  isIndependentOnlyLocalityName,
} from "@/modules/taxiya/constants";
import type {
  DriverAccountStatus,
  DriverSignedDocsPayload,
  TaxiyaCompany,
  TaxiyaDriverRecord,
} from "@/modules/taxiya/types";

function getDriverStatusTone(status: DriverAccountStatus): StatusBadgeTone {
  if (status === "active") return "success";
  if (status === "pending") return "warning";
  return "error";
}

interface DocCardConfig {
  key: keyof DriverSignedDocsPayload["documents"];
  label: string;
  scope: "Privado (60 s)" | "Público";
  hasFile: boolean;
}

export interface DriverReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  driver: TaxiyaDriverRecord | null;
  companies: TaxiyaCompany[];
  currentUserId: string;
}

function DriverReviewBody({
  driver,
  companies,
  currentUserId,
  onClose,
}: {
  driver: TaxiyaDriverRecord;
  companies: TaxiyaCompany[];
  currentUserId: string;
  onClose: () => void;
}) {
  const isSelf = driver.user_id === currentUserId;
  const isIndependentOnlyLocality = isIndependentOnlyLocalityName(
    driver.locality_name
  );

  // Estado de documentos firmados (nunca en caché estática)
  const [docsPayload, setDocsPayload] =
    React.useState<DriverSignedDocsPayload | null>(null);
  const [docsError, setDocsError] = React.useState<string | null>(null);
  const [isLoadingDocs, setIsLoadingDocs] = React.useState(true);
  const [zoomedDoc, setZoomedDoc] = React.useState<{
    label: string;
    url: string;
    scope: string;
  } | null>(null);

  // Edición de empresa y vencimiento de habilitación
  const [companyId, setCompanyId] = React.useState<string>(
    driver.company_id ?? "independent"
  );
  const [permitExpiryDate, setPermitExpiryDate] = React.useState<string>(
    driver.permit_expiry_date.slice(0, 10)
  );
  const [confirmAction, setConfirmAction] =
    React.useState<DriverAccountStatus | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const fetchSignedDocs = React.useCallback(
    async (userId: string, signal?: AbortSignal) => {
      const response = await fetch("/api/taxiya/driver-docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        signal,
        body: JSON.stringify({ user_id: userId }),
      });

      const payload = (await response.json()) as
        | DriverSignedDocsPayload
        | { error?: string };

      if (!response.ok || !("documents" in payload)) {
        throw new Error(
          "error" in payload && payload.error
            ? payload.error
            : "No se pudieron generar las vistas firmadas del legajo."
        );
      }

      return payload;
    },
    []
  );

  React.useEffect(() => {
    const controller = new AbortController();

    fetchSignedDocs(driver.user_id, controller.signal)
      .then((payload) => {
        if (!controller.signal.aborted) {
          setDocsPayload(payload);
          setDocsError(null);
          setIsLoadingDocs(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setDocsError(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar los documentos privados."
        );
        setIsLoadingDocs(false);
      });

    return () => controller.abort();
  }, [driver.user_id, fetchSignedDocs]);

  async function handleRenewDocs() {
    setIsLoadingDocs(true);
    setDocsError(null);
    try {
      const payload = await fetchSignedDocs(driver.user_id);
      setDocsPayload(payload);
      notifySuccess("Vistas firmadas renovadas por 60 segundos.");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "No se pudieron renovar las vistas firmadas.";
      setDocsError(message);
      notifyError("No se pudieron renovar las vistas", {
        description: message,
      });
    } finally {
      setIsLoadingDocs(false);
    }
  }

  const eligibleCompanies = React.useMemo(() => {
    return companies.filter(
      (c) =>
        (c.is_active && (!driver.locality_id || c.locality_id === driver.locality_id)) ||
        c.id === driver.company_id
    );
  }, [companies, driver.company_id, driver.locality_id]);

  const selectedCompany = eligibleCompanies.find((c) => c.id === companyId);

  function handleSaveAssignment(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateDriverAssignmentAction({
        user_id: driver.user_id,
        company_id: companyId === "independent" ? null : companyId,
        permit_expiry_date: permitExpiryDate,
      });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudieron guardar los datos del legajo", {
          description: result.error,
        });
      }
    });
  }

  function handleConfirmStatusChange() {
    if (!confirmAction) return;
    const nextStatus = confirmAction;
    startTransition(async () => {
      const result = await moderateDriverStatusAction({
        user_id: driver.user_id,
        status: nextStatus,
      });
      if (result.ok) {
        notifySuccess(result.message);
        setConfirmAction(null);
        onClose();
      } else {
        notifyError("No se pudo actualizar el estado", {
          description: result.error,
        });
        setConfirmAction(null);
      }
    });
  }

  const docCards: DocCardConfig[] = [
    {
      key: "selfie_url",
      label: "Selfie del conductor",
      scope: "Privado (60 s)",
      hasFile: driver.has_selfie,
    },
    {
      key: "license_front_url",
      label: "Licencia (frente)",
      scope: "Privado (60 s)",
      hasFile: driver.has_license_front,
    },
    {
      key: "license_back_url",
      label: "Licencia (dorso)",
      scope: "Privado (60 s)",
      hasFile: driver.has_license_back,
    },
    {
      key: "municipal_permit_url",
      label: "Habilitación municipal",
      scope: "Privado (60 s)",
      hasFile: driver.has_municipal_permit,
    },
    {
      key: "car_photo_url",
      label: "Foto del vehículo",
      scope: "Público",
      hasFile: driver.has_car_photo,
    },
  ];

  const waUrl = buildWhatsAppUrl(driver.phone);

  const confirmCopy: Record<
    DriverAccountStatus,
    { title: string; description: string; button: string; variant: "primary" | "danger" }
  > = {
    active: {
      title: `¿Aprobar y activar a ${driver.full_name}?`,
      description:
        "Se sincronizará core.app_memberships y taxiya.profiles a estado activo mediante core.admin_set_user_status para que el conductor pueda operar.",
      button: "Aprobar legajo",
      variant: "primary",
    },
    pending: {
      title: `¿Pasar el legajo de ${driver.full_name} a pendiente?`,
      description:
        "El conductor volverá a estado pendiente de verificación en TaxiYa y en core.app_memberships hasta una nueva aprobación.",
      button: "Marcar pendiente",
      variant: "danger",
    },
    suspended: {
      title: `¿Suspender a ${driver.full_name} en TaxiYa?`,
      description:
        "Se suspenderá su acceso en taxiya_conductores y taxiya.profiles mediante core.admin_set_user_status. Podrás reactivarlo luego.",
      button: "Suspender conductor",
      variant: "danger",
    },
    revoked: {
      title: `¿Revocar definitivamente el legajo de ${driver.full_name}?`,
      description:
        "Se suspenderá su membresía en core.app_memberships para taxiya_conductores y se marcará taxiya.profiles.account_status como revocado.",
      button: "Revocar legajo",
      variant: "danger",
    },
  };

  return (
    <div className="space-y-5">
      {/* Cabecera resumida del legajo */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-secondary/35 p-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-base font-bold text-foreground">
              {driver.full_name}
            </h3>
            <StatusBadge
              tone={getDriverStatusTone(driver.account_status)}
              label={DRIVER_STATUS_LABELS[driver.account_status]}
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground">
              <span
                aria-hidden="true"
                className={
                  driver.is_online
                    ? "size-1.5 rounded-full bg-[var(--aurora-success)]"
                    : "size-1.5 rounded-full bg-muted-foreground"
                }
              />
              {driver.is_online ? "En línea" : "Desconectado"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>
              DNI:{" "}
              <strong className="font-mono text-foreground">
                {driver.dni || "Sin DNI"}
              </strong>
            </span>
            <span>Localidad: {driver.locality_name}</span>
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono font-medium text-primary hover:underline"
              >
                <AppIcon name="phone" size="xs" />
                <span>{driver.phone}</span>
              </a>
            ) : (
              <span className="font-mono">{driver.phone || "Sin teléfono"}</span>
            )}
            {driver.email ? <span>{driver.email}</span> : null}
          </div>
        </div>

        <Link href={`/usuarios/${driver.user_id}`}>
          <AuroraButton variant="secondary" size="sm" rightIcon="externalLink">
            Ver ficha de usuario
          </AuroraButton>
        </Link>
      </div>

      {/* Vehículo y privacidad pública */}
      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-muted-foreground">Vehículo</p>
          <p className="mt-0.5 font-semibold text-foreground">
            {driver.car_brand} {driver.car_model}
          </p>
          <p className="text-muted-foreground">
            {driver.car_color} · {formatCarTypeLabel(driver.car_type)}
          </p>
        </div>

        <div>
          <p className="text-muted-foreground">Patente y móvil</p>
          <p className="mt-0.5 font-mono font-semibold text-foreground uppercase">
            {driver.plate_number || "Sin patente"}
          </p>
          <p className="font-mono text-muted-foreground">
            Móvil: {driver.municipal_mobile_num || "No informado"}
          </p>
        </div>

        <div>
          <p className="text-muted-foreground">Privacidad al pasajero</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <StatusBadge
              tone={driver.show_plate_public ? "success" : "warning"}
              icon={driver.show_plate_public ? "eye" : "eyeOff"}
              label={
                driver.show_plate_public ? "Patente visible" : "Patente oculta"
              }
            />
            <StatusBadge
              tone={driver.show_permit_public ? "success" : "warning"}
              icon={driver.show_permit_public ? "eye" : "eyeOff"}
              label={
                driver.show_permit_public
                  ? "Habilitación visible"
                  : "Habilitación oculta"
              }
            />
          </div>
        </div>

        <div>
          <p className="text-muted-foreground">Operación</p>
          <p className="mt-0.5 inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-foreground">
            <AppIcon name="star" size="xs" className="text-[var(--aurora-amber)]" />
            <span>{formatDecimalAR(driver.rating_avg)}</span>
          </p>
          <p className="font-mono text-muted-foreground tabular-nums">
            {formatIntegerAR(driver.total_trips)}{" "}
            {driver.total_trips === 1 ? "viaje" : "viajes"}
          </p>
        </div>
      </div>

      {/* Documentación privada y foto del vehículo */}
      <div className="space-y-3 rounded-xl border border-border bg-secondary/25 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Documentación del legajo
            </p>
            <p className="text-xs text-muted-foreground">
              Las imágenes de <code className="font-mono">taxiya_private</code>{" "}
              se firman por 60 segundos y no se almacenan en caché.
              {docsPayload ? (
                <span className="ml-1.5 font-mono text-[11px] tabular-nums">
                  Generado: {formatDateTimeAR(docsPayload.generated_at)}
                </span>
              ) : null}
            </p>
          </div>

          <AuroraButton
            type="button"
            variant="secondary"
            size="sm"
            leftIcon="refresh"
            loading={isLoadingDocs}
            loadingText="Renovando"
            onClick={handleRenewDocs}
          >
            Renovar vistas
          </AuroraButton>
        </div>

        {docsError ? (
          <ErrorState
            compact
            title="Error al firmar documentos"
            description={docsError}
          />
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {docCards.map((doc) => {
            const signedUrl = docsPayload?.documents[doc.key] ?? null;
            return (
              <div
                key={doc.key}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border/80 px-3 py-2 text-xs">
                  <span className="truncate font-semibold text-foreground">
                    {doc.label}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {doc.scope}
                  </span>
                </div>

                {isLoadingDocs ? (
                  <div className="h-36 w-full animate-pulse bg-secondary/60" />
                ) : signedUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      setZoomedDoc({
                        label: doc.label,
                        url: signedUrl,
                        scope: doc.scope,
                      })
                    }
                    aria-label={`Ampliar ${doc.label}`}
                    className="group relative h-36 w-full cursor-pointer overflow-hidden bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Image
                      src={signedUrl}
                      alt={doc.label}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-[#0B1020]/45 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-card/95 px-2.5 py-1 text-xs font-semibold text-foreground">
                        <AppIcon name="eye" size="xs" />
                        Ampliar
                      </span>
                    </span>
                  </button>
                ) : (
                  <div className="flex h-36 flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-muted-foreground">
                    <AppIcon name="image" size="md" />
                    <span>
                      {doc.hasFile
                        ? "No se pudo firmar el archivo"
                        : "Sin documento cargado"}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Asignación de empresa y vencimiento de habilitación */}
      <form
        onSubmit={handleSaveAssignment}
        className="space-y-3 rounded-xl border border-border bg-card p-4"
      >
        <p className="text-sm font-semibold text-foreground">
          Empresa asignada y vencimiento municipal
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="driver-company-select">Empresa o flota</Label>
            <Select
              value={companyId}
              onValueChange={(value) => setCompanyId(value ?? "independent")}
              disabled={isMutating}
            >
              <SelectTrigger id="driver-company-select" className="w-full">
                <SelectValue>
                  {companyId === "independent"
                    ? "Independiente"
                    : (selectedCompany?.name ?? "Empresa seleccionada")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="independent">Independiente</SelectItem>
                {eligibleCompanies.map((company) => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name} ({company.locality_name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isIndependentOnlyLocality ? (
              <p className="text-xs text-muted-foreground">
                En {driver.locality_name} operan actualmente solo conductores
                independientes.
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="driver-permit-expiry">
              Vencimiento de habilitación municipal
            </Label>
            <Input
              id="driver-permit-expiry"
              type="date"
              value={permitExpiryDate}
              onChange={(event) => setPermitExpiryDate(event.target.value)}
              className="font-mono tabular-nums"
              disabled={isMutating}
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <AuroraButton
            type="submit"
            variant="secondary"
            size="sm"
            loading={isMutating}
            loadingText="Guardando"
          >
            Guardar empresa y vencimiento
          </AuroraButton>
        </div>
      </form>

      {/* Moderación del legajo */}
      <div className="space-y-3 rounded-xl border border-border bg-secondary/25 p-4">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-foreground">
            Moderación del legajo
          </p>
          <p className="text-xs text-muted-foreground">
            Los cambios de estado sincronizan{" "}
            <code className="font-mono">core.app_memberships</code> y{" "}
            <code className="font-mono">taxiya.profiles</code> sin alterar
            métricas de actividad.
          </p>
        </div>

        {isSelf ? (
          <p className="text-xs font-medium text-[#9E5B08] dark:text-[#FFC06B]">
            Esta cuenta coincide con tu sesión de superadministrador: las
            acciones de bloqueo están deshabilitadas para evitar autobloqueo.
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <AuroraButton
            type="button"
            variant="primary"
            size="sm"
            leftIcon="checkCircle"
            disabled={isMutating || driver.account_status === "active"}
            onClick={() => setConfirmAction("active")}
          >
            Aprobar legajo
          </AuroraButton>

          <AuroraButton
            type="button"
            variant="secondary"
            size="sm"
            leftIcon="clock"
            disabled={
              isMutating || isSelf || driver.account_status === "pending"
            }
            onClick={() => setConfirmAction("pending")}
          >
            Pasar a pendiente
          </AuroraButton>

          <AuroraButton
            type="button"
            variant="danger"
            size="sm"
            leftIcon="ban"
            disabled={
              isMutating || isSelf || driver.account_status === "suspended"
            }
            onClick={() => setConfirmAction("suspended")}
          >
            Suspender
          </AuroraButton>

          <AuroraButton
            type="button"
            variant="danger"
            size="sm"
            leftIcon="xCircle"
            disabled={
              isMutating || isSelf || driver.account_status === "revoked"
            }
            onClick={() => setConfirmAction("revoked")}
          >
            Revocar legajo
          </AuroraButton>
        </div>
      </div>

      {/* Vista ampliada de documento */}
      <Modal
        open={Boolean(zoomedDoc)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setZoomedDoc(null);
        }}
        size="lg"
        title={zoomedDoc?.label ?? "Documento"}
        description={
          zoomedDoc
            ? `${driver.full_name} · ${zoomedDoc.scope}`
            : undefined
        }
        footer={
          zoomedDoc ? (
            <>
              <AuroraButton
                variant="secondary"
                onClick={() => setZoomedDoc(null)}
              >
                Cerrar
              </AuroraButton>
              <a
                href={zoomedDoc.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <AuroraButton variant="primary" rightIcon="externalLink">
                  Abrir en pestaña nueva
                </AuroraButton>
              </a>
            </>
          ) : null
        }
      >
        {zoomedDoc ? (
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-secondary/40">
            <Image
              src={zoomedDoc.url}
              alt={zoomedDoc.label}
              fill
              unoptimized
              className="object-contain"
            />
          </div>
        ) : null}
      </Modal>

      {/* Confirmación de moderación */}
      {confirmAction ? (
        <ConfirmationDialog
          open={Boolean(confirmAction)}
          onOpenChange={(isOpen) => {
            if (!isOpen && !isMutating) setConfirmAction(null);
          }}
          variant={confirmCopy[confirmAction].variant}
          icon={confirmAction === "active" ? "checkCircle" : "alertTriangle"}
          title={confirmCopy[confirmAction].title}
          description={confirmCopy[confirmAction].description}
          confirmLabel={confirmCopy[confirmAction].button}
          loading={isMutating}
          onConfirm={handleConfirmStatusChange}
        />
      ) : null}
    </div>
  );
}

export function DriverReviewModal({
  open,
  onOpenChange,
  driver,
  companies,
  currentUserId,
}: DriverReviewModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={
        driver
          ? `Legajo de ${driver.full_name}`
          : "Revisión de legajo de conductor"
      }
      description={
        driver
          ? `Habilitación vence el ${formatDateAR(driver.permit_expiry_date)} · Actualizado ${formatDateTimeAR(driver.updated_at)}`
          : undefined
      }
    >
      {open && driver ? (
        <DriverReviewBody
          key={driver.user_id}
          driver={driver}
          companies={companies}
          currentUserId={currentUserId}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </Modal>
  );
}
