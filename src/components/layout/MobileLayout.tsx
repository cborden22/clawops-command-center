import { ReactNode, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MobileHeader } from "./MobileHeader";
import { MobileBottomNav } from "./MobileBottomNav";
import { QuickAddSheet } from "../mobile/QuickAddSheet";
import { MobileRefreshProvider, useMobileRefresh } from "@/contexts/MobileRefreshContext";
import { UpdateNotification } from "@/components/shared/UpdateNotification";
import { PageContainer } from "@/components/shared/PageContainer";

interface MobileLayoutProps {
  children: ReactNode;
  onOpenCommandPalette: () => void;
}

function MobileLayoutInner({ children, onOpenCommandPalette }: MobileLayoutProps) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const { isRefreshing, triggerRefresh } = useMobileRefresh();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
    setIsScrolled(false);
  }, [pathname]);

  return (
    <div 
      className="h-screen bg-background flex flex-col overflow-hidden"
      style={{
        height: '100dvh',
      }}
    >
      <MobileHeader
        onRefresh={triggerRefresh}
        isRefreshing={isRefreshing}
        onOpenCommandPalette={onOpenCommandPalette}
        condensed={isScrolled}
      />
      <UpdateNotification />
      <main
        ref={mainRef}
        className="flex-1 overflow-y-auto overflow-x-hidden"
        onScroll={(event) => setIsScrolled(event.currentTarget.scrollTop > 24)}
        style={{ 
          WebkitOverflowScrolling: 'touch',
          paddingBottom: 'max(80px, calc(64px + env(safe-area-inset-bottom)))',
          minHeight: 0,
        }}
      >
        <PageContainer>{children}</PageContainer>
      </main>
      <MobileBottomNav onQuickAddOpen={() => setQuickAddOpen(true)} />
      <QuickAddSheet open={quickAddOpen} onOpenChange={setQuickAddOpen} />
    </div>
  );
}

export function MobileLayout({ children, onOpenCommandPalette }: MobileLayoutProps) {
  return (
    <MobileRefreshProvider>
      <MobileLayoutInner onOpenCommandPalette={onOpenCommandPalette}>{children}</MobileLayoutInner>
    </MobileRefreshProvider>
  );
}
