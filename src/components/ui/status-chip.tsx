import { cn } from "@/lib/utils";

export type MarketStatus = "live" | "loading" | "stale" | "offline";

const styles: Record<MarketStatus, string> = {
  live: "border-profit/45 bg-profit/12 text-foreground",
  loading: "border-amber-500/40 bg-amber-500/15 text-amber-100",
  stale: "border-amber-500/50 bg-amber-500/20 text-amber-50",
  offline: "border-loss/40 bg-loss/15 text-loss",
};

const labels: Record<MarketStatus, string> = {
  live: "Live",
  loading: "Loading",
  stale: "Stale quote",
  offline: "Offline",
};

export function StatusChip({
  status,
  prominent = false,
}: {
  status: MarketStatus;
  prominent?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium",
        prominent ? "gap-2 px-3.5 py-1.5 text-sm font-semibold tracking-wide" : "px-2.5 py-0.5 text-[12px]",
        styles[status],
      )}
    >
      {status === "live" ? (
        <span
          className="h-2 w-2 shrink-0 rounded-full bg-profit"
          aria-hidden
        />
      ) : null}
      {labels[status]}
    </span>
  );
}