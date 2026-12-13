import { Loader2, RefreshCw } from "lucide-react";
import { ProfileMenu } from "@/components/auth/ProfileMenu";
import { Button } from "@/components/ui/button";
import { StatusChip, type MarketStatus } from "@/components/ui/status-chip";
import { cn } from "@/lib/utils";

type MobileAppBarProps = {
  symbol: string;
  marketLabel: string;
  marketStatus: MarketStatus;
  isRefreshing: boolean;
  onRefresh: () => void;
};

export function MobileAppBar({
  symbol,
  marketLabel,
  marketStatus,
  isRefreshing,
  onRefresh,
}: MobileAppBarProps) {
  return (
    <div
      className={cn(
        "sticky top-0 z-30 -mx-3 mb-4 flex items-center justify-between gap-3",
        "border-b border-border/80 bg-background/85 px-3 py-3 backdrop-blur-md",
        "supports-[backdrop-filter]:bg-background/70",
        "sm:-mx-0 sm:static sm:z-auto sm:mb-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none",
      )}
    >
      <div className="min-w-0 sm:hidden">
        <h1 className="truncate text-xl font-semibold leading-tight tracking-tight">{marketLabel}</h1>
        <p className="truncate text-[12px] font-medium text-muted-foreground">{symbol}</p>
      </div>
      <div className="hidden min-w-0 sm:block">
        <p className="truncate text-[12px] font-medium text-muted-foreground">{marketLabel}</p>
        <p className="truncate text-[18px] font-semibold leading-tight tracking-tight">{symbol}</p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <ProfileMenu className="sm:hidden" />
        <StatusChip status={marketStatus} prominent />
        <Button
          type="button"
          variant="secondary"
          className="h-11 gap-2 px-4"
          onClick={onRefresh}
          aria-label="Refresh market data"
        >
          {isRefreshing ? (
            <Loader2 className="h-4 w-4 motion-reduce:animate-none motion-safe:animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span className="sm:inline">Refresh</span>
        </Button>
      </div>
    </div>
  );
}