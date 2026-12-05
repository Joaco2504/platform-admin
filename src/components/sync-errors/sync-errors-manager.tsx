"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createColumnHelper,
  createPaginatedRowModel,
  rowPaginationFeature,
  tableFeatures,
  useTable,
  type PaginationState,
} from "@tanstack/react-table";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Loader2,
  Trash2,
} from "lucide-react";
import { RefreshButton } from "@/components/core/refresh-button";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deleteSyncErrorAction,
  purgeOldSyncErrorsAction,
} from "@/modules/core/actions/sync-errors";
import {
  SYNC_ERROR_SCHEMA_OPTIONS,
  parseSyncErrorSchemaFilter,
} from "@/modules/core/constants";
import { formatDateTimeAR } from "@/modules/core/formatters";
import type {
  CoreSyncError,
  SyncErrorSchemaFilter,
} from "@/modules/core/types";

const features = tableFeatures({
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const columnHelper = createColumnHelper<typeof features, CoreSyncError>();

function formatJsonPayload(payload: unknown): string {
  if (payload === null || payload === undefined) {
    return "null";
  }
  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return String(payload);
  }
}

interface SyncErrorsManagerProps {
  errors: CoreSyncError[];
  currentSchema: SyncErrorSchemaFilter;
}

export function SyncErrorsManager({
  errors,
  currentSchema,
}: SyncErrorsManagerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [inspectingError, setInspectingError] =
    React.useState<CoreSyncError | null>(null);
  const [copiedPayload, setCopiedPayload] = React.useState(false);
  const [errorToDelete, setErrorToDelete] =
    React.useState<CoreSyncError | null>(null);
  const [purgeDialogOpen, setPurgeDialogOpen] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  function handleSchemaFilterChange(nextValue: string | null) {
    const normalized = parseSyncErrorSchemaFilter(nextValue);
    const params = new URLSearchParams(searchParams.toString());

    if (normalized === "all") {
      params.delete("schema");
    } else {
      params.set("schema", normalized);
    }

    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  function handleCopyPayload() {
    if (!inspectingError) {
      return;
    }
    const text = formatJsonPayload(inspectingError.payload);
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedPayload(true);
        setTimeout(() => setCopiedPayload(false), 1800);
      })
      .catch(() => {
        setFeedback({
          type: "error",
          text: "No se pudo copiar el JSON al portapapeles.",
        });
      });
  }

  function confirmDeleteSingle() {
    if (!errorToDelete) {
      return;
    }

    const targetId = errorToDelete.id;
    setFeedback(null);

    startTransition(async () => {
      const result = await deleteSyncErrorAction({ id: targetId });
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
      setErrorToDelete(null);
    });
  }

  function confirmPurgeOld() {
    setFeedback(null);

    startTransition(async () => {
      const result = await purgeOldSyncErrorsAction();
      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
      setPurgeDialogOpen(false);
    });
  }

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("created_at", {
          header: "Fecha (AR)",
          cell: (info) => (
            <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
              {formatDateTimeAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("source_schema", {
          header: "Esquema",
          cell: (info) => (
            <Badge variant="outline" className="font-mono text-xs">
              {info.getValue()}
            </Badge>
          ),
        }),
        columnHelper.accessor("source_table", {
          header: "Tabla",
          cell: (info) => (
            <code className="font-mono text-xs text-foreground">
              {info.getValue()}
            </code>
          ),
        }),
        columnHelper.accessor("record_id", {
          header: "Registro",
          cell: (info) => (
            <code className="block max-w-32 truncate font-mono text-xs text-muted-foreground">
              {info.getValue() || "Sin ID"}
            </code>
          ),
        }),
        columnHelper.accessor("error_message", {
          header: "Error",
          cell: (info) => (
            <p
              className="max-w-md truncate text-xs text-foreground"
              title={info.getValue()}
            >
              {info.getValue()}
            </p>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          cell: ({ row }) => {
            const item = row.original;
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    setCopiedPayload(false);
                    setInspectingError(item);
                  }}
                >
                  <Code2 className="size-3.5" aria-hidden="true" />
                  <span>Ver payload</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={isMutating}
                  aria-label="Eliminar error"
                  onClick={() => setErrorToDelete(item)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [isMutating]
  );

  const table = useTable({
    features,
    columns,
    data: errors,
    state: { pagination },
    onPaginationChange: setPagination,
  });

  const currentSchemaLabel =
    SYNC_ERROR_SCHEMA_OPTIONS.find((item) => item.value === currentSchema)
      ?.label ?? "Todos";

  const pageCount = Math.max(table.getPageCount(), 1);
  const currentPage = pagination.pageIndex + 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <label
            htmlFor="sync-schema-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Esquema origen
          </label>
          <Select
            value={currentSchema}
            onValueChange={handleSchemaFilterChange}
          >
            <SelectTrigger
              id="sync-schema-filter"
              size="sm"
              className="w-36 bg-card"
              aria-label="Filtrar por esquema de origen"
            >
              <SelectValue>{currentSchemaLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent align="start">
              {SYNC_ERROR_SCHEMA_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground tabular-nums">
            {errors.length}{" "}
            {errors.length === 1 ? "registro" : "registros"} (máximo 100)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton label="Actualizar" />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isMutating}
            onClick={() => setPurgeDialogOpen(true)}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>Eliminar anteriores a 7 días</span>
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
                  {currentSchema === "all"
                    ? "No hay errores de sincronización registrados en core.sync_errors."
                    : `No hay errores registrados para el esquema "${currentSchema}". Probá seleccionar Todos.`}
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

        {errors.length > pagination.pageSize ? (
          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Página {currentPage} de {pageCount}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
                <span>Anterior</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                <span>Siguiente</span>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Diálogo para inspeccionar payload JSON */}
      <Dialog
        open={Boolean(inspectingError)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setInspectingError(null);
          }
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalle del error de sincronización</DialogTitle>
            <DialogDescription>
              {inspectingError
                ? `${inspectingError.source_schema}.${inspectingError.source_table} (${formatDateTimeAR(inspectingError.created_at)})`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {inspectingError ? (
            <div className="space-y-4 text-sm">
              <div className="grid gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground">Esquema / tabla:</span>{" "}
                  <code className="font-mono font-medium">
                    {inspectingError.source_schema}.
                    {inspectingError.source_table}
                  </code>
                </div>
                <div>
                  <span className="text-muted-foreground">ID de registro:</span>{" "}
                  <code className="font-mono">
                    {inspectingError.record_id || "Sin ID"}
                  </code>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Mensaje de error
                </p>
                <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 font-mono text-xs break-words text-foreground">
                  {inspectingError.error_message}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Payload JSON
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={handleCopyPayload}
                  >
                    {copiedPayload ? (
                      <>
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden="true" />
                        <span>Copiar JSON</span>
                      </>
                    )}
                  </Button>
                </div>
                <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-muted/50 p-3 font-mono text-xs leading-relaxed text-foreground">
                  {formatJsonPayload(inspectingError.payload)}
                </pre>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Confirmación destructiva: eliminar un error */}
      <AlertDialog
        open={Boolean(errorToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setErrorToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Eliminar este error de sincronización?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se borrará el registro de{" "}
              <code className="font-mono">
                {errorToDelete?.source_schema}.{errorToDelete?.source_table}
              </code>{" "}
              en <code className="font-mono">core.sync_errors</code>. No se
              puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isMutating}
              onClick={confirmDeleteSingle}
            >
              {isMutating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Eliminando
                </>
              ) : (
                "Eliminar error"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmación destructiva: purgar errores > 7 días */}
      <AlertDialog
        open={purgeDialogOpen}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setPurgeDialogOpen(false);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Eliminar los errores anteriores a 7 días?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se borrarán todos los registros de{" "}
              <code className="font-mono">core.sync_errors</code> con más de 7
              días de antigüedad en todos los esquemas. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isMutating}
              onClick={confirmPurgeOld}
            >
              {isMutating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Eliminando
                </>
              ) : (
                "Eliminar errores"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
