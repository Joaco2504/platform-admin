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

const dateOnlyFormatterAR = new Intl.DateTimeFormat("es-AR", {
  timeZone: AR_TIMEZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const isoDatePartsFormatterAR = new Intl.DateTimeFormat("en-CA", {
  timeZone: AR_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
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

export function formatDateAR(value: string | null | undefined): string {
  if (!value) {
    return "Sin fecha";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return dateOnlyFormatterAR.format(parsed);
}

/**
 * Convierte un timestamp ISO a formato YYYY-MM-DD en horario de Argentina
 * para precargar controles `<input type="date">`.
 */
export function toDateInputValueAR(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  return isoDatePartsFormatterAR.format(parsed);
}

/**
 * Convierte YYYY-MM-DD al final del día en Argentina (-03:00) en formato ISO UTC.
 */
export function dateInputARToIso(dateInput: string): string | null {
  const trimmed = dateInput.trim();
  if (!trimmed) {
    return null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T23:59:59-03:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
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
