import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatIntegerAR, formatPercentAR } from "@/modules/core/formatters";

export interface BreakdownRow {
  key: string;
  label: string;
  sublabel?: string;
  value: number;
}

interface BreakdownCardProps {
  title: string;
  description: string;
  rows: BreakdownRow[];
  emptyMessage: string;
  barColorClass?: string;
}

export function BreakdownCard({
  title,
  description,
  rows,
  emptyMessage,
  barColorClass = "bg-primary",
}: BreakdownCardProps) {
  const sortedRows = [...rows].sort((a, b) => b.value - a.value);
  const total = sortedRows.reduce((acc, row) => acc + row.value, 0);
  const maxVal = sortedRows.reduce((max, row) => Math.max(max, row.value), 0);

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-baseline justify-between gap-2">
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          {total > 0 ? (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatIntegerAR(total)} total
            </span>
          ) : null}
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {sortedRows.length === 0 || total === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
            {emptyMessage}
          </p>
        ) : (
          <ul className="space-y-3.5">
            {sortedRows.map((row) => {
              const sharePct = total > 0 ? (row.value / total) * 100 : 0;
              const barWidthPct = maxVal > 0 ? (row.value / maxVal) * 100 : 0;
              return (
                <li key={row.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <span className="truncate font-medium text-foreground">
                        {row.label}
                      </span>
                      {row.sublabel ? (
                        <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                          {row.sublabel}
                        </span>
                      ) : null}
                    </div>
                    <div className="shrink-0 font-mono text-xs tabular-nums">
                      <span className="font-semibold text-foreground">
                        {formatIntegerAR(row.value)}
                      </span>
                      <span className="ml-1.5 text-muted-foreground">
                        {formatPercentAR(sharePct)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted/80">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${barColorClass}`}
                      style={{
                        width: `${Math.max(barWidthPct, row.value > 0 ? 3 : 0)}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
