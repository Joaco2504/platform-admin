import { cn } from "cn";
import {
  ChartCard,
  type ChartCardIconAccent,
} from "@/components/aurora/chart-card";
import type { AppIconName } from "@/lib/design/icons";
import { formatIntegerAR } from "@/modules/core/formatters";

export interface BreakdownRow {
  key: string;
  label: string;
  monoLabel?: boolean;
  value: number;
}

export interface BreakdownCardProps {
  title: string;
  description: string;
  icon: AppIconName;
  iconAccent?: ChartCardIconAccent;
  rows: BreakdownRow[];
  emptyTitle: string;
  emptyDescription: string;
  barAccent?: "primary" | "turquoise";
}

const BAR_GRADIENT_CLASSES: Record<"primary" | "turquoise", string> = {
  primary:
    "bg-gradient-to-r from-[#6657F5] to-[#A99BFF] dark:from-[#8B7CFF] dark:to-[#6657F5]",
  turquoise:
    "bg-gradient-to-r from-[#20C9A7] to-[#6657F5] dark:from-[#20D9C2] dark:to-[#8B7CFF]",
};

function formatSharePct(value: number): string {
  return `${new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

export function BreakdownCard({
  title,
  description,
  icon,
  iconAccent = "primary",
  rows,
  emptyTitle,
  emptyDescription,
  barAccent = "primary",
}: BreakdownCardProps) {
  const sortedRows = [...rows].sort((a, b) => b.value - a.value);
  const total = sortedRows.reduce((acc, row) => acc + row.value, 0);
  const maxVal = sortedRows.reduce((max, row) => Math.max(max, row.value), 0);
  const isEmpty = sortedRows.length === 0 || total === 0;

  return (
    <ChartCard
      title={title}
      subtitle={description}
      icon={icon}
      iconAccent={iconAccent}
      empty={isEmpty}
      emptyIcon={icon}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      headerAction={
        !isEmpty ? (
          <span className="rounded-full border border-border bg-secondary/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
            {formatIntegerAR(total)}
          </span>
        ) : undefined
      }
      className="h-full"
    >
      <ul className="space-y-4">
        {sortedRows.map((row) => {
          const sharePct = total > 0 ? (row.value / total) * 100 : 0;
          const barWidthPct = maxVal > 0 ? (row.value / maxVal) * 100 : 0;

          return (
            <li key={row.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span
                  className={cn(
                    "min-w-0 truncate text-foreground",
                    row.monoLabel
                      ? "font-mono text-xs font-semibold"
                      : "font-medium"
                  )}
                >
                  {row.label}
                </span>

                <div className="flex shrink-0 items-baseline gap-2 font-mono text-xs tabular-nums">
                  <span className="font-semibold text-foreground">
                    {formatIntegerAR(row.value)}
                  </span>
                  <span className="w-12 text-right text-muted-foreground">
                    {formatSharePct(sharePct)}
                  </span>
                </div>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-[var(--duration-slow)] ease-[var(--ease-aurora)]",
                    BAR_GRADIENT_CLASSES[barAccent]
                  )}
                  style={{
                    width: `${Math.max(barWidthPct, row.value > 0 ? 4 : 0)}%`,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </ChartCard>
  );
}
