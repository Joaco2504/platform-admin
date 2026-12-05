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
} from "lucide-react";
import { PackageFormDialog } from "@/components/ads/package-form-dialog";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toggleAdPackageActiveAction } from "@/modules/core/actions/ads";
import type { CoreAdPackage } from "@/modules/core/ads-types";
import { formatIntegerAR, formatUsdAR } from "@/modules/core/formatters";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, CoreAdPackage>();

interface PackagesTabProps {
  packages: CoreAdPackage[];
}

export function PackagesTab({ packages }: PackagesTabProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingPackage, setEditingPackage] =
    React.useState<CoreAdPackage | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    React.useState<CoreAdPackage | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const handleToggle = React.useCallback((pkg: CoreAdPackage) => {
    if (pkg.is_active) {
      setConfirmDeactivate(pkg);
      return;
    }

    setFeedback(null);
    startTransition(async () => {
      const result = await toggleAdPackageActiveAction({
        id: pkg.id,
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
    if (!confirmDeactivate) return;
    const target = confirmDeactivate;
    setFeedback(null);

    startTransition(async () => {
      const result = await toggleAdPackageActiveAction({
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
        columnHelper.accessor("description", {
          header: "Descripción",
          cell: (info) => (
            <p className="max-w-xs truncate text-xs text-muted-foreground">
              {info.getValue() || "Sin descripción"}
            </p>
          ),
        }),
        columnHelper.accessor("max_apps", {
          header: "Máx. aplicaciones",
          cell: (info) => (
            <span className="font-mono text-xs tabular-nums">
              {formatIntegerAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("suggested_price_usd", {
          header: "Precio sugerido",
          cell: (info) => (
            <span className="font-mono text-xs font-medium tabular-nums">
              {formatUsdAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("priority_weight", {
          header: "Peso",
          cell: (info) => (
            <span className="font-mono text-xs tabular-nums">
              x{formatIntegerAR(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("is_active", {
          header: "Estado",
          cell: (info) =>
            info.getValue() ? (
              <Badge variant="secondary">Activo</Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                Inactivo
              </Badge>
            ),
        }),
        columnHelper.display({
          id: "actions",
          header: () => <span className="sr-only">Acciones</span>,
          cell: ({ row }) => {
            const pkg = row.original;
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingPackage(pkg);
                    setDialogOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  <span>Editar</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => handleToggle(pkg)}
                >
                  <Power className="size-3.5" aria-hidden="true" />
                  <span>{pkg.is_active ? "Desactivar" : "Activar"}</span>
                </Button>
              </div>
            );
          },
        }),
      ]),
    [handleToggle, isMutating]
  );

  const table = useTable({
    features,
    columns,
    data: packages,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Los paquetes se desactivan de forma lógica para preservar campañas
          históricas.
        </p>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditingPackage(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Crear paquete</span>
        </Button>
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
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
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
                  Todavía no hay paquetes en core.ad_packages. Creá el primero
                  desde el botón superior.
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

      <PackageFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingPackage={editingPackage}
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
              ¿Desactivar el paquete &ldquo;{confirmDeactivate?.name}&rdquo;?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Dejará de ofrecerse al crear campañas nuevas, pero se conservará
              en las campañas históricas que ya lo referencian.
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
                "Desactivar paquete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
