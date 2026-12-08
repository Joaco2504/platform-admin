import { AppIcon } from "@/components/aurora/app-icon";

interface ArchNode {
  id: string;
  label: string;
  schema: string;
  detail: string;
}

const SPOKES: ArchNode[] = [
  {
    id: "taxiya",
    label: "TaxiYa Pasajeros y Conductores",
    schema: "taxiya + core",
    detail: "Conductores, empresas, puntos de referencia y tickets de soporte",
  },
  {
    id: "karrito",
    label: "Karrito",
    schema: "karrito + core",
    detail: "Listas de compras, categorías de comercio y configuración IA",
  },
  {
    id: "fcm",
    label: "Firebase Admin multi-proyecto",
    schema: "FIREBASE_<KEY>",
    detail: "Despacho push segmentado con exclusión promocional y dry-run",
  },
  {
    id: "ads",
    label: "Publicidad y Localidades",
    schema: "core.ad_campaigns",
    detail: "Banners activos, registro de clics e impresiones y alcance territorial",
  },
];

export function ArchitectureDiagram() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <AppIcon name="layers" size="sm" className="text-primary" />
          <span className="font-display text-sm font-bold text-foreground">
            Topología de datos en Supabase
          </span>
        </div>
        <code className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
          app_id + locality_id
        </code>
      </div>

      {/* Nodo central del esquema compartido */}
      <div className="mt-5 flex flex-col gap-5">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-primary/40 bg-secondary/50 p-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">
                esquema core
              </span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                Plataforma central
              </span>
            </div>
            <p className="text-sm font-semibold text-foreground">
              Identidad, membresías, actividad, publicidad, localidades y push
            </p>
          </div>
          <code className="w-fit shrink-0 rounded-md bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
            requireSuperadmin()
          </code>
        </div>

        {/* Conector vectorial geométrico hacia los módulos */}
        <div aria-hidden="true" className="px-2">
          <svg
            viewBox="0 0 600 48"
            className="h-10 w-full text-border"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M300 0 V20 M75 20 H525 M75 20 V48 M225 20 V48 M375 20 V48 M525 20 V48"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle cx="300" cy="20" r="3.5" fill="var(--primary)" />
            <circle cx="75" cy="20" r="3" fill="var(--primary)" />
            <circle cx="225" cy="20" r="3" fill="var(--primary)" />
            <circle cx="375" cy="20" r="3" fill="var(--primary)" />
            <circle cx="525" cy="20" r="3" fill="var(--primary)" />
          </svg>
        </div>

        {/* Ramas conectadas */}
        <ul className="grid grid-cols-1 divide-y divide-border border-y border-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          {SPOKES.map((node, index) => (
            <li
              key={node.id}
              className={
                index >= 2
                  ? "space-y-1.5 py-3.5 sm:border-t sm:border-border sm:px-4"
                  : "space-y-1.5 py-3.5 sm:px-4"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  {node.label}
                </span>
                <code className="shrink-0 font-mono text-[11px] text-primary">
                  {node.schema}
                </code>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {node.detail}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
