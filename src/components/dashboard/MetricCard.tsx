import type { LucideIcon } from "lucide-react";
import { cn, pnlClass } from "@/lib/utils";

type MetricCardProps = {
  title: string;
  value: string;
  hint?: string;
  signed?: number;
  icon?: LucideIcon;
  className?: string;
};

export function MetricCard({ title, value, hint, signed, icon: Icon, className }: MetricCardProps) {
  return (
    <div className={cn("metric-tile", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
        {Icon ? <Icon className="hidden h-4 w-4 shrink-0 text-muted-foreground/80 sm:block" /> : null}
      </div>
      <p
        className={cn(
          "mt-1 text-lg font-bold tabular-nums tracking-tight sm:mt-2 sm:text-2xl",
          signed !== undefined ? pnlClass(signed) : "text-foreground",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">{hint}</p> : null}
    </div>
  );
}