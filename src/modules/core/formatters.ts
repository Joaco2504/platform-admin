const AR_TIMEZONE = "America/Argentina/Buenos_Aires";

const dateTimeFormatterAR = new Intl.DateTimeFormat("es-AR", {
  timeZone: AR_TIMEZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const integerFormatterAR = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 0,
});

const decimalFormatterAR = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const usdFormatterAR = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatDateTimeAR(value: string | null | undefined): string {
  if (!value) {
    return "Sin fecha";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return dateTimeFormatterAR.format(parsed);
}

/**
 * Formatea YYYY-MM-DD como dd/mm sin aplicar conversión de zona horaria
 * que desplace la fecha un día hacia atrás.
 */
export function formatShortDateAR(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}/${parts[1]}`;
}

export function formatFullDateAR(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatIntegerAR(value: number): string {
  return integerFormatterAR.format(Number.isFinite(value) ? value : 0);
}

export function formatPercentAR(value: number): string {
  return `${decimalFormatterAR.format(Number.isFinite(value) ? value : 0)} %`;
}

export function formatUsdAR(value: number): string {
  return `US$ ${usdFormatterAR.format(Number.isFinite(value) ? value : 0)}`;
}

export function slugifyIdentifier(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}
