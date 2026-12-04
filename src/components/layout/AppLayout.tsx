import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AppSidebar } from "./AppSidebar"
import { MobileLayout } from "./MobileLayout"
import { ReactNode, useEffect } from "react"
import { useLocation } from "react-router-dom"
import { useIsMobile } from "@/hooks/use-mobile"
import { UpdateNotification } from "@/components/shared/UpdateNotification"
import { getPageTitle } from "@/lib/navigation"
import { CommandPalette, useCommandPalette, CommandPaletteButton } from "@/components/shared/CommandPalette"
import { KeyboardShortcutsDialog, useKeyboardShortcuts } from "@/components/shared/KeyboardShortcuts"
import { NotificationBell } from "@/components/notifications/NotificationBell"
import { OfflineIndicator } from "@/components/shared/OfflineIndicator"
import { PolicyUpdateGate } from "@/components/legal/PolicyUpdateGate"
import { PageContainer } from "@/components/shared/PageContainer"

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const isMobile = useIsMobile();
  const location = useLocation();
  const { open: commandOpen, setOpen: setCommandOpen } = useCommandPalette();
  const { open: shortcutsOpen, setOpen: setShortcutsOpen } = useKeyboardShortcuts();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  // Mobile layout with bottom navigation
  if (isMobile) {
    return (
      <>
        <MobileLayout onOpenCommandPalette={() => setCommandOpen(true)}>{children}</MobileLayout>
        <PolicyUpdateGate />
        <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
        <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      </>
    );
  }

  const title = getPageTitle(location.pathname);

  // Desktop layout with sidebar
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background font-inter">
        <AppSidebar />
        <UpdateNotification />

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center gap-3 px-6 border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-30">
            <SidebarTrigger
              className="hover:bg-accent/10 rounded-md p-2 transition-colors"
              aria-label="Toggle navigation"
            />
            <div className="h-5 w-px bg-border" />
            <p className="text-sm font-medium text-muted-foreground truncate">{title}</p>

            <div className="flex-1" />

            <OfflineIndicator className="mr-1" />

            <CommandPaletteButton onClick={() => setCommandOpen(true)} />

            <NotificationBell />


            <button
              onClick={() => setShortcutsOpen(true)}
              className="hidden md:flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-accent/10 hover:text-foreground transition-colors"
              aria-label="Keyboard shortcuts"
            >
              <span className="text-xs font-medium">?</span>
            </button>
          </header>

          <main className="flex-1">
            <PageContainer>{children}</PageContainer>
          </main>
        </div>
      </div>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <PolicyUpdateGate />
    </SidebarProvider>
  )
}
