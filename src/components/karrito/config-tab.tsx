"use client";

import * as React from "react";
import Link from "next/link";
import { AppIcon } from "@/components/aurora/app-icon";
import { AuroraButton } from "@/components/aurora/button";
import { ConfirmationDialog } from "@/components/aurora/confirmation-dialog";
import {
  createAuroraColumnHelper,
  DataTable,
} from "@/components/aurora/data-table";
import { IconButton } from "@/components/aurora/icon-button";
import { Pagination } from "@/components/aurora/pagination";
import { SearchInput } from "@/components/aurora/search-input";
import { StatusBadge } from "@/components/aurora/status-badge";
import {
  notifyError,
  notifySuccess,
} from "@/components/aurora/toast-notification";
import { ConfigFormDialog } from "@/components/karrito/config-form-dialog";
import {
  formatDateTimeAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import { deleteKarritoConfigAction } from "@/modules/karrito/actions";
import type { KarritoConfigItem } from "@/modules/karrito/types";

const PAGE_SIZE = 10;

const columnHelper = createAuroraColumnHelper<KarritoConfigItem>();

function ConfigValuePreview({ value }: { value: string }) {
  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "false") {
    return (
      <StatusBadge
        tone={normalized === "true" ? "success" : "neutral"}
        label={normalized === "true" ? "true" : "false"}
      />
    );
  }
  if (/^-?\d+(\.\d+)?$/.test(value.trim())) {
    return (
      <span className="inline-flex rounded-lg border border-border bg-secondary/70 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
        {value.trim()}
      </span>
    );
  }
  return (
    <code
      className="block max-w-xs truncate rounded-md bg-secondary/60 px-2 py-0.5 font-mono text-xs text-foreground"
      title={value}
    >
      {value}
    </code>
  );
}

export interface ConfigTabProps {
  configs: KarritoConfigItem[];
  externalCreateOpen?: boolean;
  onExternalCreateOpenChange?: (open: boolean) => void;
}

export function ConfigTab({
  configs,
  externalCreateOpen = false,
  onExternalCreateOpenChange,
}: ConfigTabProps) {
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingConfig, setEditingConfig] =
    React.useState<KarritoConfigItem | null>(null);
  const [configToDelete, setConfigToDelete] =
    React.useState<KarritoConfigItem | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const isFormOpen = dialogOpen || externalCreateOpen;
  const activeEditingConfig = externalCreateOpen ? null : editingConfig;

  function handleFormOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setDialogOpen(false);
      setEditingConfig(null);
      onExternalCreateOpenChange?.(false);
    }
  }

  function openCreateDialog() {
    setEditingConfig(null);
    setDialogOpen(true);
  }

  const filteredConfigs = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return configs;
    return configs.filter(
      (item) =>
        item.key.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q)
    );
  }, [configs, search]);

  const totalPages = Math.max(1, Math.ceil(filteredConfigs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedConfigs = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredConfigs.slice(start, start + PAGE_SIZE);
  }, [filteredConfigs, safePage]);

  function confirmDelete() {
    if (!configToDelete) return;
    const target = configToDelete;
    startTransition(async () => {
      const result = await deleteKarritoConfigAction({ key: target.key });
      if (result.ok) {
        notifySuccess(result.message);
      } else {
        notifyError("No se pudo eliminar la clave", {
          description: result.error,
        });
      }
      setConfigToDelete(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("key", {
          header: "Clave",
          cell: (info) => (
            <div className="inline-flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--aurora-primary)_12%,transparent)] text-primary">
                <AppIcon name="key" size="xs" />
              </span>
              <code className="font-mono text-xs font-semibold text-foreground">
                {info.getValue()}
              </code>
            </div>
          ),
        }),
        columnHelper.accessor("value", {
          header: "Valor",
          cell: (info) => <ConfigValuePreview value={info.getValue()} />,
        }),
        columnHelper.accessor("description", {
          header: "Descripción",
          cell: (info) => (
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              {info.getValue() || "Sin descripción"}
            </p>
          ),
        }),
        columnHelper.accessor("updated_at", {
          header: "Actualizado (AR)",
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
                <IconButton
                  icon="edit"
                  size="sm"
                  variant="ghost"
                  label={`Editar clave ${item.key}`}
                  onClick={() => {
                    setEditingConfig(item);
                    setDialogOpen(true);
                  }}
                />
                <IconButton
                  icon="trash"
                  size="sm"
                  variant="danger"
                  disabled={isMutating}
                  label={`Eliminar clave ${item.key}`}
                  onClick={() => setConfigToDelete(item)}
                />
              </div>
            );
          },
        }),
      ]),
    [isMutating]
  );

  return (
    <div className="space-y-4">
      {/* Nota discreta sobre publicidad unificada */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <AppIcon name="info" size="sm" className="shrink-0 text-primary" />
          <span>
            Los anuncios vigentes de Karrito se administran de forma unificada
            en el módulo de Publicidad (no se edita{" "}
            <code className="font-mono">karrito.local_ads</code>).
          </span>
        </div>
        <Link
          href="/publicidad?app=karrito"
          className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
        >
          <span>Ir a publicidad de Karrito</span>
          <AppIcon name="externalLink" size="xs" />
        </Link>
      </div>

      {/* Buscador */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)] sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-md">
          <SearchInput
            value={search}
            onChange={(next) => {
              setSearch(next);
              setPage(1);
            }}
            placeholder="Buscar por clave, valor o descripción"
            aria-label="Buscar claves de configuración"
          />
        </div>

        <span className="text-xs text-muted-foreground tabular-nums">
          Mostrando{" "}
          <strong className="font-mono text-foreground">
            {formatIntegerAR(filteredConfigs.length)}
          </strong>{" "}
          de{" "}
          <strong className="font-mono text-foreground">
            {formatIntegerAR(configs.length)}
          </strong>{" "}
          {configs.length === 1 ? "clave" : "claves"}
        </span>
      </div>

      {/* Tabla */}
      <DataTable
        data={paginatedConfigs}
        columns={columns}
        getRowId={(row) => row.key}
        caption="Parámetros remotos en karrito.app_config"
        emptyIcon="sliders"
        emptyTitle={
          configs.length === 0
            ? "Todavía no hay claves en karrito.app_config"
            : "No se encontraron claves con esa búsqueda"
        }
        emptyDescription={
          configs.length === 0
            ? "Creá la primera clave de configuración para ajustar límites y parámetros de Karrito."
            : "Probá limpiar el buscador para ver todas las claves activas."
        }
        emptyAction={
          configs.length === 0 ? (
            <AuroraButton
              variant="primary"
              leftIcon="plus"
              onClick={openCreateDialog}
            >
              Crear clave
            </AuroraButton>
          ) : (
            <AuroraButton
              variant="secondary"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
            >
              Limpiar búsqueda
            </AuroraButton>
          )
        }
        renderMobileCard={(item) => (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-[var(--aurora-shadow-xs)]">
            <div className="flex items-start justify-between gap-3">
              <code className="break-all font-mono text-xs font-semibold text-foreground">
                {item.key}
              </code>
              <ConfigValuePreview value={item.value} />
            </div>

            {item.description ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3">
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {formatDateTimeAR(item.updated_at)}
              </span>
              <div className="flex items-center gap-1.5">
                <AuroraButton
                  variant="secondary"
                  size="sm"
                  leftIcon="edit"
                  onClick={() => {
                    setEditingConfig(item);
                    setDialogOpen(true);
                  }}
                >
                  Editar
                </AuroraButton>
                <IconButton
                  icon="trash"
                  size="sm"
                  variant="danger"
                  disabled={isMutating}
                  label={`Eliminar clave ${item.key}`}
                  onClick={() => setConfigToDelete(item)}
                />
              </div>
            </div>
          </div>
        )}
      />

      {totalPages > 1 ? (
        <Pagination
          page={safePage}
          totalPages={totalPages}
          totalItems={filteredConfigs.length}
          itemLabel="claves"
          onPageChange={setPage}
        />
      ) : null}

      <ConfigFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        editingConfig={activeEditingConfig}
      />

      <ConfirmationDialog
        open={Boolean(configToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) setConfigToDelete(null);
        }}
        variant="danger"
        icon="alertTriangle"
        title={`¿Eliminar la clave "${configToDelete?.key ?? ""}"?`}
        description="La aplicación móvil de Karrito puede depender de este parámetro para límites de IA o listas. Si la eliminás, dejará de existir en karrito.app_config. Esta acción no se puede deshacer."
        confirmLabel="Eliminar clave"
        loading={isMutating}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
