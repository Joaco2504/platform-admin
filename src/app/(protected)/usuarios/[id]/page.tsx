import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Smartphone } from "lucide-react";
import { RefreshButton } from "@/components/core/refresh-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserDetailManager } from "@/components/users/user-detail-manager";
import { requireSuperadmin } from "@/lib/auth/require-superadmin";
import {
  formatDateTimeAR,
  formatFullDateAR,
  formatIntegerAR,
} from "@/modules/core/formatters";
import { getUserDetail } from "@/modules/core/users-queries";

interface UserDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ app?: string }>;
}

async function UserDetailContent({
  params,
  searchParams,
}: UserDetailPageProps) {
  const session = await requireSuperadmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const detailRes = await getUserDetail(session, id);

  const backHref =
    query.app && query.app !== "all"
      ? `/usuarios?app=${encodeURIComponent(query.app)}`
      : "/usuarios";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref}>
          <Button type="button" variant="outline" size="sm">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Volver a usuarios</span>
          </Button>
        </Link>

        <RefreshButton label="Actualizar" />
      </div>

      {!detailRes.ok ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudo cargar la ficha del usuario</AlertTitle>
          <AlertDescription>{detailRes.error}</AlertDescription>
        </Alert>
      ) : !detailRes.data ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Usuario no encontrado
            </CardTitle>
            <CardDescription>
              No existe ningún perfil en{" "}
              <code className="font-mono">core.profiles</code> con el
              identificador indicado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href={backHref}>
              <Button type="button" variant="outline" size="sm">
                Volver a usuarios
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <UserDetailManager
            profile={detailRes.data.profile}
            availableApps={detailRes.data.availableApps}
            currentAdminUserId={session.userId}
          />

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Actividad reciente (últimos 15 registros) */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Actividad reciente
                </CardTitle>
                <CardDescription>
                  Últimos 15 registros en{" "}
                  <code className="font-mono">core.user_activity_daily</code>.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {detailRes.data.recentActivity.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                    Todavía no hay registros de actividad diaria para este
                    usuario.
                  </p>
                ) : (
                  <div className="rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Fecha</TableHead>
                          <TableHead>Aplicación</TableHead>
                          <TableHead className="text-right">Sesiones</TableHead>
                          <TableHead>Versión</TableHead>
                          <TableHead>Localidad</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detailRes.data.recentActivity.map((item, idx) => (
                          <TableRow
                            key={`${item.activity_date}-${item.app_id}-${idx}`}
                          >
                            <TableCell className="whitespace-nowrap text-xs tabular-nums">
                              {formatFullDateAR(item.activity_date)}
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {item.app_name}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs tabular-nums">
                              {formatIntegerAR(item.sessions_count)}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {item.app_version
                                ? `v${item.app_version}`
                                : "Sin versión"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {item.locality_name || "Sin localidad"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Resumen de dispositivos (sin tokens crudos) */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Smartphone
                    className="size-4 text-secondary"
                    aria-hidden="true"
                  />
                  <span>Dispositivos registrados</span>
                </CardTitle>
                <CardDescription>
                  Resumen de tokens en{" "}
                  <code className="font-mono">core.device_tokens</code> sin
                  exponer credenciales FCM.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
                  <span className="text-muted-foreground">Total de tokens</span>
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatIntegerAR(detailRes.data.totalDeviceTokens)}
                  </span>
                </div>

                {detailRes.data.deviceSummaries.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                    No hay dispositivos registrados para notificaciones push.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {detailRes.data.deviceSummaries.map((device) => (
                      <li
                        key={`${device.app_id}-${device.platform}`}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {device.app_name}
                          </p>
                          <p className="text-muted-foreground">
                            Plataforma:{" "}
                            <span className="font-mono">{device.platform}</span>
                          </p>
                          {device.last_updated_at ? (
                            <p className="text-[11px] tabular-nums text-muted-foreground">
                              Actualizado:{" "}
                              {formatDateTimeAR(device.last_updated_at)}
                            </p>
                          ) : null}
                        </div>
                        <Badge variant="outline" className="font-mono tabular-nums">
                          {formatIntegerAR(device.tokens_count)}{" "}
                          {device.tokens_count === 1 ? "token" : "tokens"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export default function UserDetailPage({
  params,
  searchParams,
}: UserDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl space-y-4">
          <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />
          <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <UserDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
