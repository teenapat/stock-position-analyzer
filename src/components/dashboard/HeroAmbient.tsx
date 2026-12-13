import { useSymbolLogo } from "@/hooks/use-symbol-logo";

type HeroAmbientProps = {
  symbol: string;
  unrealizedPlUsd: number;
  roiPercent: number;
};

type PnlTone = "profit" | "loss" | "flat";

function resolvePnlTone(plUsd: number, roi: number): PnlTone {
  if (plUsd === 0 && roi === 0) return "flat";
  if (plUsd > 0 && roi > 0) return "profit";
  if (plUsd < 0 && roi < 0) return "loss";
  return plUsd < 0 || roi < 0 ? "loss" : "profit";
}

export function HeroAmbient({ symbol, unrealizedPlUsd, roiPercent }: HeroAmbientProps) {
  const tone = resolvePnlTone(unrealizedPlUsd, roiPercent);

  const { data } = useSymbolLogo(symbol);

  const pnlGradient =
    tone === "profit"
      ? "linear-gradient(to left, hsl(var(--profit) / 0.58) 0%, hsl(var(--profit) / 0.28) 38%, hsl(var(--profit) / 0.08) 58%, transparent 78%)"
      : tone === "loss"
        ? "linear-gradient(to left, hsl(var(--loss) / 0.62) 0%, hsl(var(--loss) / 0.32) 40%, hsl(var(--loss) / 0.12) 60%, transparent 82%)"
        : "linear-gradient(to left, hsl(var(--primary) / 0.28) 0%, hsl(var(--primary) / 0.1) 45%, transparent 75%)";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Brand wash — soft mask, no hard edge at center */}
      <div
        className="absolute inset-0"
        style={{
          maskImage: "linear-gradient(to right, black 0%, black 42%, transparent 88%)",
          WebkitMaskImage: "linear-gradient(to right, black 0%, black 42%, transparent 88%)",
        }}
      >
        {data?.logoUrl ? (
          <>
            <img
              src={data.logoUrl}
              alt=""
              className="absolute -left-10 top-1/2 h-52 w-52 -translate-y-1/2 opacity-[0.55] blur-3xl saturate-[1.45] brightness-90 sm:h-60 sm:w-60"
            />
            <img
              src={data.logoUrl}
              alt=""
              className="absolute left-2 top-1/2 h-36 w-36 -translate-y-1/2 opacity-[0.35] blur-2xl saturate-150 sm:left-4"
            />
          </>
        ) : (
          <div className="absolute -left-8 top-1/2 h-48 w-48 -translate-y-1/2 rounded-full bg-primary/30 blur-3xl" />
        )}
      </div>

      {/* Readability scrim behind symbol / price (left) */}
      <div className="absolute inset-y-0 left-0 w-[min(100%,22rem)] bg-gradient-to-r from-background/70 via-background/35 to-transparent sm:w-[26rem]" />

      {/* P/L wash — long fade into center for a smooth blend */}
      <div className="absolute inset-0" style={{ background: pnlGradient }} />

      {/* Center bridge + edge soften */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_120%_at_50%_50%,hsl(var(--card)/0.35),transparent_65%)]" />
      <div className="absolute inset-0 bg-gradient-to-r from-background/10 via-transparent to-background/10" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/50" />
    </div>
  );
}