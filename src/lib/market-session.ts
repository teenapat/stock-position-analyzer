/** Rough US equity session label for a bar timestamp (America/New_York). */
export function usEquityBarSessionLabel(barTimeMs: number, timespan: "minute" | "hour" | "day"): string {
  if (timespan === "day") {
    return "Daily bar (regular-hours close)";
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(new Date(barTimeMs));

  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const isWeekend = weekday === "Sat" || weekday === "Sun";
  if (isWeekend) return "Extended hours";

  const mins = hour * 60 + minute;
  if (mins >= 4 * 60 && mins < 9 * 60 + 30) return "Premarket";
  if (mins >= 9 * 60 + 30 && mins < 16 * 60) return "Regular session";
  if (mins >= 16 * 60 && mins < 20 * 60) return "After-hours";
  return "Overnight / extended";
}

export function parsePolygonResolution(resolution: string | undefined): "minute" | "hour" | "day" {
  if (!resolution) return "day";
  if (resolution.includes("day")) return "day";
  if (resolution.includes("hour")) return "hour";
  return "minute";
}

export function pricesDiverge(quote: number, other: number, thresholdPct = 0.15): boolean {
  if (!Number.isFinite(quote) || !Number.isFinite(other) || quote <= 0) return false;
  return (Math.abs(other - quote) / quote) * 100 >= thresholdPct;
}