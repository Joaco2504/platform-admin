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
  const total = rows.reduce((acc, row) => acc + row.value, 0);

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {rows.length === 0 || total === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
            {emptyMessage}
          </p>
        ) : (
          <ul className="space-y-3">
            {rows.map((row) => {
              const pct = total > 0 ? (row.value / total) * 100 : 0;
              return (
                <li key={row.key} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <span className="truncate font-medium">{row.label}</span>
                      {row.sublabel ? (
                        <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                          {row.sublabel}
                        </span>
                      ) : null}
                    </div>
                    <div className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {formatIntegerAR(row.value)}
                      </span>{" "}
                      ({formatPercentAR(pct)})
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${barColorClass}`}
                      style={{ width: `${Math.max(pct, row.value > 0 ? 2 : 0)}%` }}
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
