"use client";

import { cn } from "cn";
import { AuroraButton } from "@/components/aurora/button";

export interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
  className?: string;
}

function buildPageWindow(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  if (current > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  if (current < total - 2) {
    pages.push("ellipsis");
  }

  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  itemLabel = "registros",
  onPageChange,
  disabled = false,
  className,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const pageNumbers = buildPageWindow(safePage, safeTotalPages);

  return (
    <nav
      aria-label="Paginación"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 pt-1",
        className
      )}
    >
      <p className="font-mono text-xs text-muted-foreground tabular-nums">
        Página {safePage} de {safeTotalPages}
        {typeof totalItems === "number"
          ? ` · ${new Intl.NumberFormat("es-AR").format(totalItems)} ${itemLabel}`
          : ""}
      </p>

      <div className="flex items-center gap-1.5">
        <AuroraButton
          variant="secondary"
          size="sm"
          leftIcon="chevronLeft"
          disabled={disabled || safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          Anterior
        </AuroraButton>

        <div className="hidden items-center gap-1 sm:flex">
          {pageNumbers.map((entry, index) =>
            entry === "ellipsis" ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="px-1.5 font-mono text-xs text-muted-foreground"
              >
                ...
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                disabled={disabled}
                aria-current={entry === safePage ? "page" : undefined}
                onClick={() => onPageChange(entry)}
                className={cn(
                  "inline-flex size-8 cursor-pointer items-center justify-center rounded-lg font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                  entry === safePage
                    ? "bg-[#6657F5] text-white shadow-[0_2px_8px_-2px_rgba(102,87,245,0.45)] dark:bg-[#8B7CFF]"
                    : "border border-transparent text-muted-foreground hover:border-border hover:bg-secondary hover:text-foreground"
                )}
              >
                {entry}
              </button>
            )
          )}
        </div>

        <AuroraButton
          variant="secondary"
          size="sm"
          rightIcon="chevronRight"
          disabled={disabled || safePage >= safeTotalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Siguiente
        </AuroraButton>
      </div>
    </nav>
  );
}
