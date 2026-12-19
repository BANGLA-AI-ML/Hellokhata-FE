// Hello Khata OS - Unified Formatting Utilities
// হ্যালো খাতা - ইউটিলিটি ফরম্যাটিং ফাংশনসমূহ

export type DateFormatStyle = "short" | "long" | "full";

function toNumericValue(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toValidDate(date: Date | string | null | undefined): Date | null {
  if (!date) return null;
  const parsed = date instanceof Date ? date : new Date(date);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Format currency in BDT (৳) with Bangla or English numerals.
 */
export function formatMoney(
  amount: number | string | null | undefined,
  isBangla: boolean = false,
): string {
  const num = toNumericValue(amount);
  const abs = Math.abs(num);
  const formatter = new Intl.NumberFormat(isBangla ? "bn-BD" : "en-US", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${num < 0 ? "-" : ""}৳${formatter.format(abs)}`;
}

/**
 * Alias for formatMoney.
 */
export const formatCurrency = formatMoney;

/**
 * Format a numeric value with Bangla or English numerals.
 */
export function formatNumber(
  num: number | string | null | undefined,
  isBangla: boolean = false,
): string {
  const value = toNumericValue(num);
  return new Intl.NumberFormat(isBangla ? "bn-BD" : "en-US").format(value);
}

/**
 * Format a percentage value (e.g. 12.5 -> "12.5%" / "১২.৫%").
 */
export function formatPercent(
  num: number | string | null | undefined,
  isBangla: boolean = false,
): string {
  const value = toNumericValue(num);
  return new Intl.NumberFormat(isBangla ? "bn-BD" : "en-US", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value / 100);
}

/**
 * Format a date in Bangla or English locale. Returns "—" for invalid/empty dates.
 */
export function formatDate(
  date: Date | string | null | undefined,
  isBangla: boolean = false,
  format: DateFormatStyle = "short",
): string {
  const parsed = toValidDate(date);
  if (!parsed) return "—";

  const formatMap: Record<DateFormatStyle, Intl.DateTimeFormatOptions> = {
    short: { day: "numeric", month: "short", year: "numeric" },
    long: { day: "numeric", month: "long", year: "numeric" },
    full: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  };

  return new Intl.DateTimeFormat(
    isBangla ? "bn-BD" : "en-US",
    formatMap[format],
  ).format(parsed);
}

/**
 * Format time in Bangla or English locale. Returns "—" for invalid/empty dates.
 */
export function formatTime(
  date: Date | string | null | undefined,
  isBangla: boolean = false,
): string {
  const parsed = toValidDate(date);
  if (!parsed) return "—";

  return new Intl.DateTimeFormat(isBangla ? "bn-BD" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(parsed);
}

/**
 * Format date and time in Bangla or English locale. Returns "—" for invalid/empty dates.
 */
export function formatDateTime(
  date: Date | string | null | undefined,
  isBangla: boolean = false,
): string {
  const parsed = toValidDate(date);
  if (!parsed) return "—";

  return new Intl.DateTimeFormat(isBangla ? "bn-BD" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(parsed);
}
