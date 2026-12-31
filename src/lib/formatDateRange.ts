import {
  format,
  formatDistanceToNow,
  isSameDay,
  isSameMonth,
  isSameYear,
  parseISO,
  setDefaultOptions,
} from "date-fns";
import { enUS, pl } from "date-fns/locale"; // Import the Polish locale

// Set default options for date-fns to use the Polish locale
// This should ideally be done once at the entry point of your application
// or before any date-fns functions are called.
setDefaultOptions({ locale: pl });

// Public offers store venue calendar days, including midnight with a Z suffix.
// Keep those days independent of the runtime locale, including around New Year.
const warsawYear = new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", year: "numeric" });
const currentOfferYear = () => Number(warsawYear.format(new Date()));

// Summaries and schedules use full month names. Cards and fixed bars keep
// the compact form and omit the current year unless the range crosses New Year.
export function formatDateRange(
  start?: string | null,
  end?: string | null,
  style: "compact" | "long" = "compact",
): string {
  const first = start || end;
  if (!first) return "";
  let from = parseISO(first.slice(0, 10));
  let to = end ? parseISO(end.slice(0, 10)) : from;
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return "Nieprawidłowa data";
  if (from > to) [from, to] = [to, from];

  const sameYear = isSameYear(from, to);
  const withYear = style === "long" || !sameYear || to.getFullYear() !== currentOfferYear();
  const day = style === "long" ? "d MMMM" : "d MMM";
  const full = withYear ? day + " yyyy" : day;
  const last = format(to, full, { locale: pl });
  if (isSameDay(from, to)) return last;
  if (isSameMonth(from, to)) return `${from.getDate()}–${last}`;
  return `${format(from, sameYear ? day : full, { locale: pl })} – ${last}`;
}

export function formatTimeAgo(dateStr: string | Date): string {
  try {
    const date = typeof dateStr === "string" ? parseISO(dateStr) : dateStr;

    if (isNaN(date.getTime())) {
      return "Uncorrect date";
    }

    return formatDistanceToNow(date, {
      addSuffix: true,
      locale: enUS,
    });
  } catch (error) {
    console.error("Date format error:", error);
    return "Uncorrect date";
  }
}

/**
 * Formats a date range for workshops with times in UTC.
 * Displays start date/time and end date/time for workshops.
 *
 * @param startDateStr The start date as an ISO 8601 string (e.g., "2025-07-06T12:00:00Z"). Can be undefined or null.
 * @param endDateStr The end date as an ISO 8601 string (e.g., "2025-07-07T13:00:00Z"). Can be undefined or null.
 * @returns A formatted date/time range string (e.g., "6 lip 12:00 – 7 lip 13:00"),
 * an empty string if both inputs are missing, or "Nieprawidłowa data" for unparseable strings.
 */
export function formatDateTimeRange(
  startDateStr?: string | null,
  endDateStr?: string | null,
  style: "compact" | "long" = "compact",
): string {
  return formatDateTimeParts(startDateStr, endDateStr, style)
    .map(({ date, time }) => (time ? date + " " + time : date))
    .join(" – ");
}

// Keep each venue time paired with its date when a summary wraps onto several lines.
export function formatDateTimeParts(
  startDateStr?: string | null,
  endDateStr?: string | null,
  style: "compact" | "long" = "compact",
): { date: string; time?: string }[] {
  const first = startDateStr || endDateStr;
  if (!first) return [];
  // The API encodes venue wall time as UTC digits. Format only once for a
  // same-day session and attach a shared year to the end of longer ranges.
  let from = parseISO(first);
  let to = endDateStr ? parseISO(endDateStr) : from;
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()))
    return [{ date: "Nieprawidłowa data" }];
  if (from > to) [from, to] = [to, from];

  const fromDay = from.toISOString().slice(0, 10);
  const toDay = to.toISOString().slice(0, 10);
  const time = (date: Date) => date.toISOString().slice(11, 16);
  if (fromDay === toDay) {
    return [
      {
        date: formatDateRange(fromDay, null, style),
        time: time(from) === time(to) ? time(from) : [time(from), time(to)].join(" – "),
      },
    ];
  }

  const sameYear = from.getUTCFullYear() === to.getUTCFullYear();
  const includeYear = style === "long" || !sameYear || to.getUTCFullYear() !== currentOfferYear();
  const pattern = style === "long" ? "d MMMM" : "d MMM";
  const day = (value: string, year: boolean) =>
    format(parseISO(value), year ? pattern + " yyyy" : pattern, { locale: pl });
  return [
    { date: day(fromDay, !sameYear), time: time(from) },
    { date: day(toDay, includeYear), time: time(to) },
  ];
}

/**
 * Formats a date as day of week, full month name, and day number in Polish.
 * @param dateStr The date as an ISO 8601 string (e.g., "2025-05-15") or Date object.
 * @returns A formatted date string (e.g., "Wtorek, Maj 15") or "Nieprawidłowa data" if invalid.
 */
/**
 * Formats a start date as day number + full month name in Polish.
 * e.g. "10 październik" or "10 październik 2024" for non-current year.
 */
export function formatDateStartFull(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  try {
    const date = parseISO(dateStr.slice(0, 10));
    if (isNaN(date.getTime())) return "Nieprawidłowa data";
    const currentYear = currentOfferYear();
    return currentYear === date.getFullYear()
      ? format(date, "d MMMM", { locale: pl })
      : format(date, "d MMMM yyyy", { locale: pl });
  } catch {
    return "";
  }
}

export function formatDateStart(dateStr: string | Date | null | undefined): string {
  if (!dateStr) {
    return "";
  }

  try {
    const date = typeof dateStr === "string" ? parseISO(dateStr) : dateStr;

    if (isNaN(date.getTime())) {
      return "Nieprawidłowa data";
    }

    // Format: "Wtorek, 15 Maj"
    const formatted = format(date, "EEEE, d MMMM", { locale: pl });
    const [dayOfWeek, monthAndDay] = formatted.split(", ");
    const capitalizedDayOfWeek = dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1);
    const capitalizedMonthAndDay = monthAndDay.charAt(0).toUpperCase() + monthAndDay.slice(1);
    return `${capitalizedDayOfWeek}, ${capitalizedMonthAndDay}`;
  } catch (error) {
    console.error("Date format error:", error);
    return "Nieprawidłowa data";
  }
}

/**
 * Formats a date with time as day of week, full month name, day number, and time in UTC Polish.
 * @param dateStr The date as an ISO 8601 string (e.g., "2025-05-15T14:30:00Z") or Date object.
 * @returns A formatted date/time string (e.g., "Wtorek, Maj 15, 14:30") or "Nieprawidłowa data" if invalid.
 */
export function formatDateStartWithTime(dateStr: string | Date | null | undefined): string {
  if (!dateStr) {
    return "";
  }

  try {
    const date = typeof dateStr === "string" ? parseISO(dateStr) : dateStr;

    if (isNaN(date.getTime())) {
      return "Nieprawidłowa data";
    }

    // Extract UTC time components
    const utcHours = String(date.getUTCHours()).padStart(2, "0");
    const utcMinutes = String(date.getUTCMinutes()).padStart(2, "0");
    const timeStr = `${utcHours}:${utcMinutes}`;

    // Format the date part in UTC
    const utcYear = date.getUTCFullYear();
    const utcMonth = date.getUTCMonth() + 1;
    const utcDay = date.getUTCDate();

    // Create a temporary date to format day of week and month in Polish
    const tempDate = new Date(utcYear, utcMonth - 1, utcDay, 12);
    const formatted = format(tempDate, "EEEE, d MMMM", { locale: pl });
    const [dayOfWeek, monthAndDay] = formatted.split(", ");
    const capitalizedDayOfWeek = dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1);
    const capitalizedMonthAndDay = monthAndDay.charAt(0).toUpperCase() + monthAndDay.slice(1);

    // Format: "Wtorek, 15 Maj, 14:30"
    return `${capitalizedDayOfWeek}, ${capitalizedMonthAndDay} ${timeStr}`;
  } catch (error) {
    console.error("Date format error:", error);
    return "Nieprawidłowa data";
  }
}

/**
 * Compact variant of formatDateStartWithTime using abbreviated day and month.
 * Produces e.g. "Pon, 10 sie, 14:30" — safe for narrow containers.
 */
export function formatDateStartWithTimeCompact(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return "";

  try {
    const date = typeof dateStr === "string" ? parseISO(dateStr) : dateStr;
    if (isNaN(date.getTime())) return "Nieprawidłowa data";

    const utcHours = String(date.getUTCHours()).padStart(2, "0");
    const utcMinutes = String(date.getUTCMinutes()).padStart(2, "0");
    const timeStr = `${utcHours}:${utcMinutes}`;

    const tempDate = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
    const dayAbbr = format(tempDate, "EEE", { locale: pl });
    const dayNum = format(tempDate, "d", { locale: pl });
    const monthAbbr = format(tempDate, "MMM", { locale: pl });

    const capitalized = dayAbbr.charAt(0).toUpperCase() + dayAbbr.slice(1).replace(".", "");
    return `${capitalized}, ${dayNum} ${monthAbbr.replace(".", "")}, ${timeStr}`;
  } catch (error) {
    console.error("Date format error:", error);
    return "Nieprawidłowa data";
  }
}

/**
 * "1 Month" as a calendar-month rollover, clamped at month end (e.g. Jan 31 → Feb 28/29)
 * rather than JS's native date-overflow behavior (which would roll Jan 31 + 1 month into
 * March).
 */
export function addCalendarMonthClamped(d: Date): Date {
  const year = d.getFullYear();
  const month = d.getMonth();
  const targetMonth = month + 1;
  const daysInTargetMonth = new Date(year, targetMonth + 1, 0).getDate();
  return new Date(year, targetMonth, Math.min(d.getDate(), daysInTargetMonth));
}

/**
 * Formats a Date as a local `YYYY-MM-DD` string using its local calendar components —
 * unlike `toISOString().slice(0, 10)`, which converts to UTC first and can silently roll
 * the date back a day for any UTC+ timezone (e.g. Poland) on a local-midnight `Date`.
 */
export function formatDateYMD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const wholeHours = new Intl.NumberFormat("pl-PL", {
  style: "unit",
  unit: "hour",
  unitDisplay: "long",
});

export function formatDurationInHours(
  startDateStr?: string | null,
  endDateStr?: string | null,
): string {
  if (!startDateStr || !endDateStr) return "";

  const elapsed = parseISO(endDateStr).getTime() - parseISO(startDateStr).getTime();
  const totalMinutes = Math.round(elapsed / 60_000);
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "";

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (!hours) return `${minutes} min`;
  if (!minutes) return wholeHours.format(hours);
  return `${hours} godz. ${minutes} min`;
}
