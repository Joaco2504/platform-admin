"use client";

import * as React from "react";
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
} from "lucide-react";
import { RefreshButton } from "@/components/core/refresh-button";
import { LocalityFormDialog } from "@/components/localities/locality-form-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toggleLocalityStatusAction } from "@/modules/core/actions/localities";
import type { CoreLocality } from "@/modules/core/types";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, CoreLocality>();

interface LocalitiesManagerProps {
  localities: CoreLocality[];
}

export function LocalitiesManager({ localities }: LocalitiesManagerProps) {
  const [search, setSearch] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingLocality, setEditingLocality] =
    React.useState<CoreLocality | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    React.useState<CoreLocality | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const filteredLocalities = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return localities;
    }
    return localities.filter(
      (loc) =>
        loc.name.toLowerCase().includes(query) ||
        loc.id.toLowerCase().includes(query) ||
        loc.province.toLowerCase().includes(query) ||
        loc.country.toLowerCase().includes(query)
    );
  }, [localities, search]);

  const handleOpenCreate = React.useCallback(() => {
    setEditingLocality(null);
    setDialogOpen(true);
  }, []);

  const handleOpenEdit = React.useCallback((locality: CoreLocality) => {
    setEditingLocality(locality);
    setDialogOpen(true);
  }, []);

  const handleToggleStatus = React.useCallback((locality: CoreLocality) => {
    if (locality.is_active) {
      setConfirmDeactivate(locality);
      return;
    }

    setFeedback(null);
    startTransition(async () => {
      const result = await toggleLocalityStatusAction({
        id: locality.id,
        is_active: true,
      });
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
    });
  }, []);

  function confirmDeactivation() {
    if (!confirmDeactivate) {
      return;
    }

    const target = confirmDeactivate;
    setFeedback(null);

    startTransition(async () => {
      const result = await toggleLocalityStatusAction({
        id: target.id,
        is_active: false,
      });
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
      setConfirmDeactivate(null);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: "Nombre",
          cell: (info) => (
            <span className="font-medium text-foreground">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("id", {
          header: "Slug",
          cell: (info) => (
            <code className="font-mono text-xs text-muted-foreground">
              {info.getValue()}
            </code>
          ),
        }),
        columnHelper.accessor("province", {
          header: "Provincia",
          cell: (info) => <span>{info.getValue()}</span>,
        }),
        columnHelper.accessor("country", {
          header: "País",
          cell: (info) => (
            <span className="font-mono text-xs text-muted-foreground">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("is_active", {
          header: "Estado",
          cell: (info) =>
            info.getValue() ? (
              <Badge variant="secondary">Activa</Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                Inactiva
              </Badge>
            ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          cell: ({ row }) => {
            const locality = row.original;
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenEdit(locality)}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  <span>Editar</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => handleToggleStatus(locality)}
                >
                  <Power className="size-3.5" aria-hidden="true" />
                  <span>{locality.is_active ? "Desactivar" : "Activar"}</span>
                </Button>
              </div>
            );
          },
        }),
      ]),
    [handleOpenEdit, handleToggleStatus, isMutating]
  );

  const table = useTable({
    features,
    columns,
    data: filteredLocalities,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre, slug o provincia"
            className="pl-8"
            aria-label="Buscar localidades"
          />
        </div>

        <div className="flex items-center gap-2">
          <RefreshButton label="Actualizar" />
          <Button type="button" size="sm" onClick={handleOpenCreate}>
            <Plus className="size-4" aria-hidden="true" />
            <span>Crear localidad</span>
          </Button>
        </div>
      </div>

      {feedback ? (
        <Alert variant={feedback.type === "error" ? "destructive" : "default"}>
          {feedback.type === "error" ? (
            <AlertCircle className="size-4" />
          ) : (
            <CheckCircle2 className="size-4 text-secondary" />
          )}
          <AlertDescription>{feedback.text}</AlertDescription>
        </Alert>
      ) : null}

      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-28 text-center text-sm text-muted-foreground"
                >
                  {localities.length === 0
                    ? "Todavía no hay localidades en core.localities. Creá la primera desde el botón superior."
                    : "No hay localidades que coincidan con la búsqueda."}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <LocalityFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingLocality={editingLocality}
        onSuccess={(message) => setFeedback({ type: "success", text: message })}
      />

      <AlertDialog
        open={Boolean(confirmDeactivate)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setConfirmDeactivate(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Desactivar la localidad &ldquo;{confirmDeactivate?.name}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              No se borra el registro para conservar referencias históricas en{" "}
              <code className="font-mono">core.profiles</code> y{" "}
              <code className="font-mono">core.user_activity_daily</code>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isMutating}
              onClick={confirmDeactivation}
            >
              {isMutating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Desactivando
                </>
              ) : (
                "Desactivar localidad"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
