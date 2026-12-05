"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { ConfirmationDialog } from "@/components/aurora/confirmation-dialog";
import {
  createAuroraColumnHelper,
  DataTable,
} from "@/components/aurora/data-table";
import {
  AuroraDropdownContent,
  AuroraDropdownItem,
  AuroraDropdownMenu,
  AuroraDropdownSeparator,
  AuroraDropdownTrigger,
} from "@/components/aurora/dropdown-menu";
import { ErrorState } from "@/components/aurora/error-state";
import {
  FilterSelect,
  type FilterSelectOption,
} from "@/components/aurora/filter-select";
import { IconButton } from "@/components/aurora/icon-button";
import { Modal } from "@/components/aurora/modal";
import { Pagination } from "@/components/aurora/pagination";
import { SearchInput } from "@/components/aurora/search-input";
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
import { formatDateTimeAR, formatIntegerAR } from "@/modules/core/formatters";
import {
  deleteLandmarkAction,
  moderateLandmarkAction,
  updateLandmarkAction,
} from "@/modules/taxiya/actions";
import {
  LANDMARK_CATEGORIES,
  LANDMARK_CATEGORY_LABELS,
  LANDMARK_STATUS_LABELS,
  buildGoogleMapsPointUrl,
} from "@/modules/taxiya/constants";
import {
  updateLandmarkSchema,
  type UpdateLandmarkValues,
} from "@/modules/taxiya/schemas";
import type {
  LandmarkCategory,
  LandmarkStatus,
  TaxiyaLandmarkRecord,
} from "@/modules/taxiya/types";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<TaxiyaLandmarkRecord>();

const VISIBILITY_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos" },
  { value: "public", label: "Públicos" },
  { value: "private", label: "Privados" },
];

const STATUS_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todos los estados" },
  { value: "pending", label: "Pendiente" },
  { value: "approved", label: "Aprobado" },
  { value: "rejected", label: "Rechazado" },
];

const CATEGORY_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Todas las categorías" },
  ...LANDMARK_CATEGORIES.map((cat) => ({
    value: cat,
    label: LANDMARK_CATEGORY_LABELS[cat],
  })),
];

function getLandmarkStatusTone(status: LandmarkStatus): StatusBadgeTone {
  if (status === "approved") return "success";
  if (status === "pending") return "warning";
  return "error";
}

function LandmarkEditFormBody({
  landmark,
  onClose,
}: {
  landmark: TaxiyaLandmarkRecord;
  onClose: () => void;
}) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<UpdateLandmarkValues>({
    resolver: zodResolver(updateLandmarkSchema),
    defaultValues: {
      id: landmark.id,
      name: landmark.name,
      category: landmark.category,
    },
  });

  const category = useWatch({ control, name: "category" });

  function onSubmit(values: UpdateLandmarkValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await updateLandmarkAction(values);
      if (!result.ok) {
        setServerError(result.error);
        notifyError("No se pudo actualizar el punto", {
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
          <Label htmlFor="landmark-name">Nombre del punto</Label>
          <Input
            id="landmark-name"
            disabled={isPending}
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
          {errors.name ? (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="landmark-category">Categoría</Label>
          <Select
            value={category}
            onValueChange={(value) => {
              if (
                value &&
                LANDMARK_CATEGORIES.includes(value as LandmarkCategory)
              ) {
                setValue("category", value as LandmarkCategory, {
                  shouldValidate: true,
                });
              }
            }}
            disabled={isPending}
          >
            <SelectTrigger id="landmark-category" className="w-full">
              <SelectValue>{LANDMARK_CATEGORY_LABELS[category]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {LANDMARK_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {LANDMARK_CATEGORY_LABELS[cat]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category ? (
            <p className="text-xs text-destructive">
              {errors.category.message}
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
            Guardar cambios
          </AuroraButton>
        </div>
      </form>
    </div>
  );
}

export interface LandmarksTabProps {
  landmarks: TaxiyaLandmarkRecord[];
}

export function LandmarksTab({ landmarks }: LandmarksTabProps) {
  const [search, setSearch] = React.useState("");
  const [visibilityFilter, setVisibilityFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [editingLandmark, setEditingLandmark] =
    React.useState<TaxiyaLandmarkRecord | null>(null);
  const [landmarkToDelete, setLandmarkToDelete] =
    React.useState<TaxiyaLandmarkRecord | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const filteredLandmarks = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return landmarks.filter((item) => {
      if (visibilityFilter === "public" && !item.is_public) return false;
      if (visibilityFilter === "private" && item.is_public) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.locality_name.toLowerCase().includes(q) ||
        item.author_name.toLowerCase().includes(q) ||
        LANDMARK_CATEGORY_LABELS[item.category].toLowerCase().includes(q)
      );
    });
  }, [landmarks, search, visibilityFilter, statusFilter, categoryFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLandmarks.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedLandmarks = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLandmarks.slice(start, start + PAGE_SIZE);
  }, [filteredLandmarks, safePage]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    visibilityFilter !== "all" ||
    statusFilter !== "all" ||
    categoryFilter !== "all";

  function clearFilters() {
    setSearch("");
    setVisibilityFilter("all");
    setStatusFilter("all");
    setCategoryFilter("all");
    setPage(1);
  }

  const handleModerate = React.useCallback(
    (item: TaxiyaLandmarkRecord, nextStatus: LandmarkStatus) => {
      startTransition(async () => {
        const result = await moderateLandmarkAction({
          id: item.id,
          status: nextStatus,
        });
        if (result.ok) {
          notifySuccess(result.message);
        } else {
          notifyError("No se pudo moderar el punto", {
            description: result.error,
          });
        }
      });
    },
    []
  );

  function confirmDelete() {
    if (!landmarkToDelete) return;
    const target = landmarkToDelete;
    startTransition(async () => {
      const result = await deleteLandmarkAction({ id: target.id });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo eliminar el punto", {
          description: result.error,
        });
      }
      setLandmarkToDelete(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: "Punto de referencia",
          cell: ({ row }) => {
            const item = row.original;
            const mapsUrl = buildGoogleMapsPointUrl(item.coords);
            return (
              <div className="min-w-48 space-y-1">
                <p className="font-semibold text-foreground">{item.name}</p>
                {mapsUrl ? (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-primary hover:underline"
                  >
                    <AppIcon name="map" size="xs" />
                    <span>Ver en Google Maps</span>
                    <AppIcon name="externalLink" size="xs" />
                  </a>
                ) : null}
              </div>
            );
          },
        }),
        columnHelper.accessor("category", {
          header: "Categoría",
          cell: (info) => (
            <span className="inline-flex rounded-md border border-border bg-secondary/60 px-2 py-0.5 text-xs font-medium text-foreground">
              {LANDMARK_CATEGORY_LABELS[info.getValue()]}
            </span>
          ),
        }),
        columnHelper.accessor("locality_name", {
          header: "Localidad y autor",
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="space-y-0.5 text-xs">
                <p className="font-medium text-foreground">
                  {item.locality_name}
                </p>
                <Link
                  href={`/usuarios/${item.created_by}`}
                  className="text-muted-foreground hover:text-primary hover:underline"
                >
                  {item.author_name}
                </Link>
              </div>
            );
          },
        }),
        columnHelper.accessor("is_public", {
          header: "Visibilidad",
          cell: (info) => (
            <StatusBadge
              tone={info.getValue() ? "info" : "neutral"}
              showDot={false}
              icon={info.getValue() ? "globe" : "lock"}
              label={info.getValue() ? "Público" : "Privado"}
            />
          ),
        }),
        columnHelper.accessor("status", {
          header: "Estado",
          cell: (info) => {
            const status = info.getValue();
            return (
              <StatusBadge
                tone={getLandmarkStatusTone(status)}
                label={LANDMARK_STATUS_LABELS[status]}
              />
            );
          },
        }),
        columnHelper.accessor("created_at", {
          header: "Fecha (AR)",
          cell: (info) => (
            <span className="font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground">
              {formatDateTimeAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          enableSorting: false,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex items-center justify-end gap-1">
                {item.is_public && item.status !== "approved" ? (
                  <IconButton
                    icon="checkCircle"
                    size="sm"
                    variant="ghost"
                    disabled={isMutating}
                    label={`Aprobar ${item.name}`}
                    onClick={() => handleModerate(item, "approved")}
                  />
                ) : null}

                <AuroraDropdownMenu>
                  <AuroraDropdownTrigger
                    render={
                      <IconButton
                        icon="moreVertical"
                        size="sm"
                        variant="ghost"
                        disabled={isMutating}
                        label={`Acciones para ${item.name}`}
                      />
                    }
                  />
                  <AuroraDropdownContent align="end" className="w-48">
                    {item.is_public ? (
                      <>
                        <AuroraDropdownItem
                          icon="checkCircle"
                          disabled={isMutating || item.status === "approved"}
                          onClick={() => handleModerate(item, "approved")}
                        >
                          Aprobar punto
                        </AuroraDropdownItem>
                        <AuroraDropdownItem
                          icon="xCircle"
                          disabled={isMutating || item.status === "rejected"}
                          onClick={() => handleModerate(item, "rejected")}
                        >
                          Rechazar punto
                        </AuroraDropdownItem>
                        <AuroraDropdownSeparator />
                      </>
                    ) : null}

                    <AuroraDropdownItem
                      icon="edit"
                      onClick={() => setEditingLandmark(item)}
                    >
                      Editar nombre y categoría
                    </AuroraDropdownItem>

                    <AuroraDropdownSeparator />

                    <AuroraDropdownItem
                      icon="trash"
                      variant="danger"
                      disabled={isMutating}
                      onClick={() => setLandmarkToDelete(item)}
                    >
                      Eliminar punto
                    </AuroraDropdownItem>
                  </AuroraDropdownContent>
                </AuroraDropdownMenu>
              </div>
            );
          },
        }),
      ]),
    [handleModerate, isMutating]
  );

  return (
    <div className="space-y-4">
      {/* Barra de filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <SearchInput
              value={search}
              onChange={(next) => {
                setSearch(next);
                setPage(1);
              }}
              placeholder="Buscar por nombre, autor o localidad"
              aria-label="Buscar puntos de referencia"
            />
          </div>

          <div className="sm:col-span-4 md:col-span-2">
            <FilterSelect
              value={visibilityFilter}
              onValueChange={(next) => {
                setVisibilityFilter(next);
                setPage(1);
              }}
              options={VISIBILITY_OPTIONS}
              icon="globe"
              ariaLabel="Filtrar por visibilidad"
            />
          </div>

          <div className="sm:col-span-4 md:col-span-3">
            <FilterSelect
              value={statusFilter}
              onValueChange={(next) => {
                setStatusFilter(next);
                setPage(1);
              }}
              options={STATUS_OPTIONS}
              icon="filter"
              ariaLabel="Filtrar por estado"
            />
          </div>

          <div className="sm:col-span-4 md:col-span-3">
            <FilterSelect
              value={categoryFilter}
              onValueChange={(next) => {
                setCategoryFilter(next);
                setPage(1);
              }}
              options={CATEGORY_OPTIONS}
              icon="layers"
              ariaLabel="Filtrar por categoría"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Mostrando{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(filteredLandmarks.length)}
            </strong>{" "}
            de{" "}
            <strong className="font-mono text-foreground">
              {formatIntegerAR(landmarks.length)}
            </strong>{" "}
            {landmarks.length === 1 ? "punto" : "puntos"}
          </span>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex cursor-pointer items-center gap-1 font-semibold text-primary hover:underline"
            >
              <AppIcon name="close" size="xs" />
              <span>Limpiar filtros</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabla */}
      <DataTable
        data={paginatedLandmarks}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Puntos de referencia de TaxiYa"
        emptyIcon="mapPin"
        emptyTitle={
          landmarks.length === 0
            ? "Todavía no hay puntos de referencia cargados"
            : "No se encontraron puntos con esos filtros"
        }
        emptyDescription={
          landmarks.length === 0
            ? "Cuando los usuarios sugieran lugares públicos o guarden referencias en TaxiYa aparecerán acá."
            : "Probá limpiando los filtros o cambiando el criterio de búsqueda."
        }
        emptyAction={
          landmarks.length > 0 && hasActiveFilters ? (
            <AuroraButton variant="secondary" onClick={clearFilters}>
              Limpiar filtros
            </AuroraButton>
          ) : undefined
        }
        renderMobileCard={(item) => {
          const mapsUrl = buildGoogleMapsPointUrl(item.coords);
          return (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-semibold text-foreground">
                    {item.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {LANDMARK_CATEGORY_LABELS[item.category]} ·{" "}
                    {item.locality_name}
                  </p>
                </div>
                <StatusBadge
                  tone={getLandmarkStatusTone(item.status)}
                  label={LANDMARK_STATUS_LABELS[item.status]}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Autor: {item.author_name} ·{" "}
                  {item.is_public ? "Público" : "Privado"}
                </span>
                <span className="font-mono text-[11px] tabular-nums">
                  {formatDateTimeAR(item.created_at)}
                </span>
              </div>

              {mapsUrl ? (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline"
                >
                  <AppIcon name="map" size="xs" />
                  <span>Abrir en Google Maps</span>
                  <AppIcon name="externalLink" size="xs" />
                </a>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 pt-3">
                {item.is_public && item.status !== "approved" ? (
                  <AuroraButton
                    variant="primary"
                    size="sm"
                    leftIcon="checkCircle"
                    disabled={isMutating}
                    onClick={() => handleModerate(item, "approved")}
                  >
                    Aprobar
                  </AuroraButton>
                ) : null}
                {item.is_public && item.status !== "rejected" ? (
                  <AuroraButton
                    variant="secondary"
                    size="sm"
                    leftIcon="xCircle"
                    disabled={isMutating}
                    onClick={() => handleModerate(item, "rejected")}
                  >
                    Rechazar
                  </AuroraButton>
                ) : null}
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="edit"
                  onClick={() => setEditingLandmark(item)}
                >
                  Editar
                </AuroraButton>
                <IconButton
                  icon="trash"
                  size="sm"
                  variant="danger"
                  disabled={isMutating}
                  label={`Eliminar ${item.name}`}
                  onClick={() => setLandmarkToDelete(item)}
                />
              </div>
            </div>
          );
        }}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredLandmarks.length}
          itemLabel="puntos"
          onPageChange={setPage}
        />
      ) : null}

      {/* Modal de edición */}
      <Modal
        open={Boolean(editingLandmark)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEditingLandmark(null);
        }}
        size="sm"
        title="Editar punto de referencia"
        description="Actualizá el nombre y la categoría en taxiya.landmarks."
      >
        {editingLandmark ? (
          <LandmarkEditFormBody
            key={editingLandmark.id}
            landmark={editingLandmark}
            onClose={() => setEditingLandmark(null)}
          />
        ) : null}
      </Modal>

      {/* Confirmación de eliminación */}
      <ConfirmationDialog
        open={Boolean(landmarkToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) setLandmarkToDelete(null);
        }}
        variant="danger"
        icon="trash"
        title={`¿Eliminar el punto "${landmarkToDelete?.name ?? ""}"?`}
        description="Se borrará este punto de referencia en taxiya.landmarks. Esta acción no se puede deshacer."
        confirmLabel="Eliminar punto"
        loading={isMutating}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
