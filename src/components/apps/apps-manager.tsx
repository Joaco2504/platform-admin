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
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { AppFormDialog } from "@/components/apps/app-form-dialog";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { changeAppStatusAction } from "@/modules/core/actions/apps";
import { APP_STATUS_LABELS } from "@/modules/core/constants";
import { formatDateTimeAR } from "@/modules/core/formatters";
import type { AppStatus, CoreApp } from "@/modules/core/types";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, CoreApp>();

function StatusBadge({ status }: { status: AppStatus }) {
  if (status === "active") {
    return (
      <Badge variant="secondary" className="font-medium">
        {APP_STATUS_LABELS.active}
      </Badge>
    );
  }
  if (status === "maintenance") {
    return (
      <Badge className="bg-primary text-primary-foreground font-medium">
        {APP_STATUS_LABELS.maintenance}
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="font-medium">
      {APP_STATUS_LABELS.disabled}
    </Badge>
  );
}

interface PendingStatusChange {
  app: CoreApp;
  targetStatus: "maintenance" | "disabled";
}

interface AppsManagerProps {
  apps: CoreApp[];
}

export function AppsManager({ apps }: AppsManagerProps) {
  const [search, setSearch] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingApp, setEditingApp] = React.useState<CoreApp | null>(null);
  const [pendingStatusChange, setPendingStatusChange] =
    React.useState<PendingStatusChange | null>(null);
  const [maintenanceMessageDraft, setMaintenanceMessageDraft] =
    React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const filteredApps = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return apps;
    }
    return apps.filter(
      (app) =>
        app.name.toLowerCase().includes(query) ||
        app.id.toLowerCase().includes(query) ||
        (app.package_name ?? "").toLowerCase().includes(query) ||
        (app.schema_name ?? "").toLowerCase().includes(query)
    );
  }, [apps, search]);

  const handleOpenCreate = React.useCallback(() => {
    setEditingApp(null);
    setDialogOpen(true);
  }, []);

  const handleOpenEdit = React.useCallback((app: CoreApp) => {
    setEditingApp(app);
    setDialogOpen(true);
  }, []);

  const handleQuickStatus = React.useCallback(
    (app: CoreApp, targetStatus: AppStatus) => {
      if (app.status === targetStatus) {
        return;
      }

      if (targetStatus === "maintenance" || targetStatus === "disabled") {
        setMaintenanceMessageDraft(app.maintenance_message ?? "");
        setPendingStatusChange({ app, targetStatus });
        return;
      }

      setFeedback(null);
      startTransition(async () => {
        const result = await changeAppStatusAction({
          id: app.id,
          status: "active",
        });
        setFeedback(
          result.ok
            ? { type: "success", text: result.message }
            : { type: "error", text: result.error }
        );
      });
    },
    []
  );

  function confirmStatusChange() {
    if (!pendingStatusChange) {
      return;
    }

    const { app, targetStatus } = pendingStatusChange;
    setFeedback(null);

    startTransition(async () => {
      const result = await changeAppStatusAction({
        id: app.id,
        status: targetStatus,
        maintenance_message:
          targetStatus === "maintenance" ? maintenanceMessageDraft : undefined,
      });

      setFeedback(
        result.ok
          ? { type: "success", text: result.message }
          : { type: "error", text: result.error }
      );
      setPendingStatusChange(null);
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
        columnHelper.accessor("package_name", {
          header: "Paquete Android",
          cell: (info) => (
            <span className="font-mono text-xs text-muted-foreground">
              {info.getValue() || "Sin definir"}
            </span>
          ),
        }),
        columnHelper.accessor("schema_name", {
          header: "Esquema",
          cell: (info) => (
            <code className="font-mono text-xs text-muted-foreground">
              {info.getValue() || "Sin definir"}
            </code>
          ),
        }),
        columnHelper.accessor("min_version", {
          header: "Versión mínima",
          cell: (info) => (
            <code className="font-mono text-xs tabular-nums">
              {info.getValue()}
            </code>
          ),
        }),
        columnHelper.accessor("status", {
          header: "Estado",
          cell: (info) => <StatusBadge status={info.getValue()} />,
        }),
        columnHelper.accessor("updated_at", {
          header: "Actualizada",
          cell: (info) => (
            <span className="text-xs tabular-nums text-muted-foreground">
              {formatDateTimeAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          cell: ({ row }) => {
            const app = row.original;
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar ${app.name}`}
                  onClick={() => handleOpenEdit(app)}
                >
                  <Pencil className="size-3.5" />
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={isMutating}
                        aria-label={`Cambiar estado de ${app.name}`}
                      />
                    }
                  >
                    <MoreHorizontal className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => handleOpenEdit(app)}>
                      Editar configuración
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={app.status === "active"}
                      onClick={() => handleQuickStatus(app, "active")}
                    >
                      Activar aplicación
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={app.status === "maintenance"}
                      onClick={() => handleQuickStatus(app, "maintenance")}
                    >
                      Pasar a mantenimiento
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={app.status === "disabled"}
                      onClick={() => handleQuickStatus(app, "disabled")}
                    >
                      Deshabilitar aplicación
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            );
          },
        }),
      ]),
    [handleOpenEdit, handleQuickStatus, isMutating]
  );

  const table = useTable({
    features,
    columns,
    data: filteredApps,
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
            placeholder="Buscar por nombre, slug o paquete"
            className="pl-8"
            aria-label="Buscar aplicaciones"
          />
        </div>

        <div className="flex items-center gap-2">
          <RefreshButton label="Actualizar" />
          <Button type="button" size="sm" onClick={handleOpenCreate}>
            <Plus className="size-4" aria-hidden="true" />
            <span>Crear aplicación</span>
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
                  {apps.length === 0
                    ? "Todavía no hay aplicaciones en core.apps. Creá la primera con el botón Crear aplicación."
                    : "No hay aplicaciones que coincidan con la búsqueda."}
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

      <AppFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingApp={editingApp}
        onSuccess={(message) => setFeedback({ type: "success", text: message })}
      />

      <AlertDialog
        open={Boolean(pendingStatusChange)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isMutating) {
            setPendingStatusChange(null);
          }
        }}
      >
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingStatusChange?.targetStatus === "maintenance"
                ? `¿Pasar "${pendingStatusChange.app.name}" a mantenimiento?`
                : `¿Deshabilitar "${pendingStatusChange?.app.name ?? ""}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingStatusChange?.targetStatus === "maintenance"
                ? "La aplicación mostrará el mensaje de mantenimiento a los usuarios hasta que la vuelvas a activar."
                : "La aplicación quedará bloqueada para todos los usuarios hasta que la vuelvas a activar."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {pendingStatusChange?.targetStatus === "maintenance" ? (
            <div className="space-y-1.5">
              <Label htmlFor="quick-maintenance-message">
                Mensaje de mantenimiento
              </Label>
              <Textarea
                id="quick-maintenance-message"
                rows={3}
                value={maintenanceMessageDraft}
                onChange={(event) =>
                  setMaintenanceMessageDraft(event.target.value)
                }
                placeholder="Estamos realizando tareas técnicas. Probá de nuevo en unos minutos."
                disabled={isMutating}
              />
            </div>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isMutating}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant={
                pendingStatusChange?.targetStatus === "disabled"
                  ? "destructive"
                  : "default"
              }
              disabled={isMutating}
              onClick={confirmStatusChange}
            >
              {isMutating ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Actualizando
                </>
              ) : pendingStatusChange?.targetStatus === "maintenance" ? (
                "Pasar a mantenimiento"
              ) : (
                "Deshabilitar aplicación"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
