import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, pnlClass } from "@/lib/utils";

type MetricCardProps = {
  title: string;
  value: string;
  hint?: string;
  signed?: number;
};

export function MetricCard({ title, value, hint, signed }: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            "text-2xl font-semibold tracking-tight",
            signed !== undefined ? pnlClass(signed) : undefined,
          )}
        >
          {value}
        </div>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}