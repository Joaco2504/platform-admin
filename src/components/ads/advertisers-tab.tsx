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
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import { AdvertiserFormDialog } from "@/components/ads/advertiser-form-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { changeAdvertiserBillingStatusAction } from "@/modules/core/actions/ads";
import {
  ADVERTISER_BILLING_LABELS,
  buildWhatsAppUrl,
} from "@/modules/core/ads-constants";
import type {
  AdvertiserBillingStatus,
  CoreAdvertiser,
} from "@/modules/core/ads-types";
import { formatIntegerAR } from "@/modules/core/formatters";
import type { CoreLocality } from "@/modules/core/types";

const features = tableFeatures({});
const columnHelper = createColumnHelper<typeof features, CoreAdvertiser>();

function BillingStatusBadge({ status }: { status: AdvertiserBillingStatus }) {
  if (status === "active") {
    return <Badge variant="secondary">{ADVERTISER_BILLING_LABELS.active}</Badge>;
  }
  if (status === "pending") {
    return (
      <Badge className="bg-primary text-primary-foreground">
        {ADVERTISER_BILLING_LABELS.pending}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-muted-foreground">
      {ADVERTISER_BILLING_LABELS.paused}
    </Badge>
  );
}

interface AdvertisersTabProps {
  advertisers: CoreAdvertiser[];
  localities: CoreLocality[];
}

export function AdvertisersTab({
  advertisers,
  localities,
}: AdvertisersTabProps) {
  const [search, setSearch] = React.useState("");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingAdvertiser, setEditingAdvertiser] =
    React.useState<CoreAdvertiser | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isMutating, startTransition] = React.useTransition();

  const filteredAdvertisers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return advertisers;
    return advertisers.filter(
      (adv) =>
        adv.business_name.toLowerCase().includes(q) ||
        (adv.contact_name ?? "").toLowerCase().includes(q) ||
        (adv.whatsapp ?? "").toLowerCase().includes(q) ||
        (adv.locality_name ?? "").toLowerCase().includes(q)
    );
  }, [advertisers, search]);

  const handleBillingChange = React.useCallback(
    (advertiser: CoreAdvertiser, nextStatus: AdvertiserBillingStatus) => {
      if (advertiser.billing_status === nextStatus) return;
      setFeedback(null);
      startTransition(async () => {
        const result = await changeAdvertiserBillingStatusAction({
          id: advertiser.id,
          billing_status: nextStatus,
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

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("business_name", {
          header: "Nombre comercial",
          cell: ({ row }) => (
            <div className="space-y-0.5">
              <p className="font-medium text-foreground">
                {row.original.business_name}
              </p>
              {row.original.notes ? (
                <p className="max-w-xs truncate text-xs text-muted-foreground">
                  {row.original.notes}
                </p>
              ) : null}
            </div>
          ),
        }),
        columnHelper.accessor("contact_name", {
          header: "Contacto",
          cell: (info) => (
            <span className="text-sm text-muted-foreground">
              {info.getValue() || "Sin contacto"}
            </span>
          ),
        }),
        columnHelper.accessor("whatsapp", {
          header: "WhatsApp",
          cell: (info) => {
            const raw = info.getValue();
            const waUrl = buildWhatsAppUrl(raw);
            if (!raw) {
              return (
                <span className="text-xs text-muted-foreground">Sin número</span>
              );
            }
            if (!waUrl) {
              return <span className="font-mono text-xs">{raw}</span>;
            }
            return (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-secondary hover:underline"
              >
                <span>{raw}</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            );
          },
        }),
        columnHelper.accessor("locality_name", {
          header: "Localidad",
          cell: (info) => (
            <span className="text-xs text-muted-foreground">
              {info.getValue() || "Sin localidad"}
            </span>
          ),
        }),
        columnHelper.accessor("billing_status", {
          header: "Estado de cobro",
          cell: (info) => <BillingStatusBadge status={info.getValue()} />,
        }),
        columnHelper.accessor("campaigns_count", {
          header: "Campañas",
          cell: (info) => (
            <span className="font-mono text-xs tabular-nums">
              {formatIntegerAR(info.getValue())}
            </span>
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
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar ${item.business_name}`}
                  onClick={() => {
                    setEditingAdvertiser(item);
                    setDialogOpen(true);
                  }}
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
                        aria-label={`Cambiar cobro de ${item.business_name}`}
                      />
                    }
                  >
                    <MoreHorizontal className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      onClick={() => {
                        setEditingAdvertiser(item);
                        setDialogOpen(true);
                      }}
                    >
                      Editar anunciante
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      disabled={item.billing_status === "active"}
                      onClick={() => handleBillingChange(item, "active")}
                    >
                      Marcar al día
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={item.billing_status === "pending"}
                      onClick={() => handleBillingChange(item, "pending")}
                    >
                      Marcar pendiente
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={item.billing_status === "paused"}
                      onClick={() => handleBillingChange(item, "paused")}
                    >
                      Pausar cobro
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            );
          },
        }),
      ]),
    [handleBillingChange, isMutating]
  );

  const table = useTable({
    features,
    columns,
    data: filteredAdvertisers,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar comercio, contacto o WhatsApp"
            className="pl-8"
            aria-label="Buscar anunciantes"
          />
        </div>

        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditingAdvertiser(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Crear anunciante</span>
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
                  {advertisers.length === 0
                    ? "Todavía no hay anunciantes registrados. Creá el primero para asociarlo a campañas pagas."
                    : "No hay anunciantes que coincidan con la búsqueda."}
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

      <AdvertiserFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingAdvertiser={editingAdvertiser}
        localities={localities}
        onSuccess={(message) => setFeedback({ type: "success", text: message })}
      />
    </div>
  );
}
