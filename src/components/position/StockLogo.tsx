import { useSymbolLogo } from "@/hooks/use-symbol-logo";
import { cn } from "@/lib/utils";

type StockLogoProps = {
  symbol: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
};

const SIZES = {
  sm: { dim: "h-7 w-7", px: 28, text: "text-[10px]" },
  md: { dim: "h-9 w-9", px: 36, text: "text-xs" },
  lg: { dim: "h-11 w-11", px: 44, text: "text-sm" },
} as const;

export function StockLogo({ symbol, className, size = "md", priority }: StockLogoProps) {
  const sym = symbol.trim().toUpperCase();
  const valid = /^[A-Z0-9.-]{1,12}$/.test(sym);
  const { dim, px, text } = SIZES[size];
  const initials = valid ? sym.slice(0, 2) : "?";

  const { data } = useSymbolLogo(symbol);

  if (data?.logoUrl) {
    const eager = priority || size === "lg";
    return (
      <img
        src={data.logoUrl}
        alt=""
        width={px}
        height={px}
        className={cn(dim, "shrink-0 rounded-md bg-white/95 object-contain p-0.5", className)}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        {...(eager ? ({ fetchpriority: "high" } as React.ImgHTMLAttributes<HTMLImageElement>) : {})}
      />
    );
  }

  return (
    <div
      className={cn(
        dim,
        "flex shrink-0 items-center justify-center rounded-md bg-muted font-semibold text-muted-foreground",
        text,
        className,
      )}
      aria-hidden
    >
      {initials}
    </div>
  );
}