import { useLocation } from "@/lib/router-compat";
import { RefreshCw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { triggerHaptic, hapticPatterns } from "@/utils/haptics";
import { getPageTitle } from "@/lib/navigation";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { OfflineIndicator } from "@/components/shared/OfflineIndicator";

interface MobileHeaderProps {
  onRefresh?: (() => Promise<void>) | undefined;
  isRefreshing?: boolean | undefined;
  onOpenCommandPalette?: (() => void) | undefined;
  condensed?: boolean | undefined;
}

export function MobileHeader({ onRefresh, isRefreshing, onOpenCommandPalette, condensed = false }: MobileHeaderProps) {
  const location = useLocation();
  const title = getPageTitle(location.pathname);

  const handleRefresh = async () => {
    if (onRefresh && !isRefreshing) {
      triggerHaptic(hapticPatterns.medium);
      await onRefresh();
    }
  };

  return (
    <header
      className="sticky top-0 z-40 bg-card border-b border-border"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
    >
      <div className="flex items-center justify-between h-14 px-4">
        <p
          className={cn(
            "text-base font-semibold truncate transition-opacity duration-200",
            condensed ? "opacity-100" : "opacity-0",
          )}
          aria-hidden={!condensed}
        >
          {title}
        </p>
        <div className="flex items-center gap-1 -mr-2">
          <OfflineIndicator />
          <NotificationBell />
          {onOpenCommandPalette && (
            <button
              onClick={onOpenCommandPalette}
              className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation active:scale-95 transition-transform"
              aria-label="Open search"
            >
              <Search className="h-5 w-5 text-muted-foreground" />
            </button>
          )}
          {onRefresh && (
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation active:scale-95 transition-transform"
              aria-label="Refresh data"
            >
              <RefreshCw
                className={cn(
                  "h-5 w-5 text-muted-foreground transition-all",
                  isRefreshing && "animate-spin text-primary"
                )}
              />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
