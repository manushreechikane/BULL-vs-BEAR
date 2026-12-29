import type { AbsenceReason, Direction, StaleReason } from "../api/types";

export const MINUS = "−";

export function fmtNum(n: number, digits = 2): string {
  return n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtINR(n: number | null | undefined, digits = 2): string {
  if (n == null) return `${MINUS}`;
  const sign = n < 0 ? MINUS : "";
  return `${sign}₹${Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function fmtPrice(n: number): string {
  const digits = n >= 1000 ? 2 : 2;
  return n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtPct(v: number | null | undefined, digits = 2): string {
  if (v == null) return `${MINUS}`;
  const sign = v > 0 ? "+" : v < 0 ? MINUS : "";
  return `${sign}${Math.abs(v).toFixed(digits)}%`;
}

export function fmtPlainPct(v: number, digits = 1): string {
  return `${v.toFixed(digits)}%`;
}

export function fmtSignedPlain(v: number, digits = 2): string {
  const sign = v > 0 ? "+" : v < 0 ? MINUS : "";
  return `${sign}${Math.abs(v).toFixed(digits)}`;
}

export function fmtCompact(n: number): string {
  if (Math.abs(n) >= 1e7) return `${(n / 1e7).toFixed(2)} Cr`;
  if (Math.abs(n) >= 1e5) return `${(n / 1e5).toFixed(2)} L`;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(2)} M`;
  if (Math.abs(n) >= 1e4) return `${(n / 1e3).toFixed(1)} K`;
  return `${n}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Parse an ISO date/datetime and format in IST. */
export function toIST(iso: string): Date {
  return new Date(iso);
}

/** "28 Dec" style short date in IST. */
export function fmtDateShort(iso: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? "1");
  const month = Number(parts.find((p) => p.type === "month")?.value ?? "1") - 1;
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  return `${day} ${MONTHS[month]} ${year.slice(2)}`;
}

/** "Mon 28 Dec 2026" in IST. */
export function fmtDateLong(iso: string): string {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? "1");
  const month = Number(parts.find((p) => p.type === "month")?.value ?? "1") - 1;
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  return `${parts.find((p) => p.type === "weekday")?.value ?? ""} ${day} ${MONTHS[month]} ${year}`;
}

/** "28 Dec" from YYYY-MM-DD. */
export function fmtSession(date: string): string {
  const [, m, d] = date.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`;
}

export function fmtSessionYear(date: string): string {
  const [y, m, d] = date.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y.slice(2)}`;
}

export function fmtMonth(iso: string): string {
  return MONTHS[new Date(iso).getUTCMonth()];
}

export function fmtDateTimeIST(iso: string): string {
  const d = new Date(iso);
  return `${fmtDateLong(iso)}, ${d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false })} IST`;
}

export function gapDays(iso: string): string {
  const d = new Date(iso);
  const day = DAYS[new Date(d.toLocaleString("en-US", { timeZone: "Asia/Kolkata" })).getDay()];
  return day;
}

export function directionLabel(d: Direction): { text: string; signal: "bull" | "bear" | "neutral" } {
  if (d === "pro") return { text: "For", signal: "bull" };
  if (d === "con") return { text: "Against", signal: "bear" };
  return { text: "Neutral", signal: "neutral" };
}

export function familyLabel(f: string): string {
  const map: Record<string, string> = {
    technical: "Technical",
    fundamental: "Fundamental",
    risk: "Risk",
    market: "Market",
    news: "News",
  };
  return map[f] ?? f;
}

export const REGIME_LABELS: Record<string, string> = {
  strong_bull: "Bullish",
  weak_bull: "Moderately bullish",
  sideways: "Sideways",
  weak_bear: "Moderately bearish",
  strong_bear: "Bearish",
  high_volatility: "High volatility",
  low_volatility: "Low volatility",
  uncertain: "Uncertain",
};

export const REGIME_SHORT: Record<string, string> = {
  strong_bull: "strong bull",
  weak_bull: "weak bull",
  sideways: "sideways",
  weak_bear: "weak bear",
  strong_bear: "strong bear",
  high_volatility: "high volatility",
  low_volatility: "low volatility",
  uncertain: "uncertain",
};

export function regimeLabel(label: string): string {
  return REGIME_LABELS[label] ?? label;
}

/** Human text for contract absence_reason codes. Never shows a placeholder number. */
export function reasonText(reason: AbsenceReason | string | null | undefined): string {
  switch (reason) {
    case "insufficient_history":
      return "Not enough history";
    case "model_not_accepted":
      return "No validated model for this horizon";
    case "not_in_prototype":
      return "Not available in the prototype";
    case "not_in_pilot":
      return "Not in the pilot fundamentals sample";
    case "data_missing":
      return "Data missing for this session";
    case "stale_data":
      return "Based on older data";
    case "source_not_available":
      return "Source not verified yet";
    case "not_validated":
      return "Not validated";
    case "not_applicable_for_sector":
      return "Not applicable for this sector";
    default:
      return "Unavailable";
  }
}

export function staleReasonText(reason: StaleReason | null): string {
  switch (reason) {
    case "ingestion_pending":
      return "The daily data job has not finished yet";
    case "ingestion_failed":
      return "The daily data job failed";
    case "validation_failed":
      return "The data failed validation";
    case "source_unavailable":
      return "The exchange file was not available";
    case "calendar_unavailable":
      return "The trading calendar does not cover this date";
    case "disclosure_missing":
      return "A newer filing is not loaded yet";
    default:
      return "Data is older than expected";
  }
}
