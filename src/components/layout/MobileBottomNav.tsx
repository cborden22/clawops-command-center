import { useState, useMemo } from 'react';
import { useNavigate, useLocation } from '@/lib/router-compat';
import { LayoutDashboard, Sun, DollarSign, Package, Plus, MoreHorizontal, MapPin, Car, Settings, LogOut, Receipt, BarChart3, Wrench, Users, MessageSquare, Calendar, UsersRound, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { FeedbackDialog } from '@/components/shared/FeedbackDialog';
import { useMyTeamPermissions } from '@/hooks/useMyTeamPermissions';

interface MobileBottomNavProps { onQuickAddOpen: () => void }
type NavItem = { path: string; icon: React.ComponentType<{ className?: string | undefined }>; label: string };
const operationsItems: NavItem[] = [
  { path: '/', icon: LayoutDashboard, label: 'Overview' },
  { path: '/mileage', icon: Car, label: 'Routes' },
  { path: '/inventory', icon: Package, label: 'Inventory' },
  { path: '/leads', icon: Users, label: 'Leads' },
  { path: '/maintenance', icon: Wrench, label: 'Maintenance' },
];
const moneyItems: NavItem[] = [
  { path: '/reports', icon: BarChart3, label: 'Reports' },
  { path: '/receipts', icon: Receipt, label: 'Receipts' },
];
const manageItems: NavItem[] = [
  { path: '/calendar', icon: Calendar, label: 'Calendar' },
  { path: '/team', icon: UsersRound, label: 'Team' },
  { path: '/settings', icon: Settings, label: 'Settings' },
];

export function MobileBottomNav({ onQuickAddOpen }: MobileBottomNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut } = useAuth();
  const permissions = useMyTeamPermissions();
  const [moreOpen, setMoreOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const canSee = (path: string) => {
    if (permissions.isLoading || permissions.isOwner) return true;
    switch (path) {
      case '/locations': return permissions.canViewLocations;
      case '/revenue': case '/receipts': return permissions.canViewRevenue;
      case '/mileage': return permissions.canViewMileage;
      case '/inventory': return permissions.canViewInventory;
      case '/leads': return permissions.canViewLeads;
      case '/maintenance': return permissions.canViewMaintenance;
      case '/reports': return permissions.canViewReports;
      case '/calendar': case '/team': return false;
      default: return true;
    }
  };
  const mainTabs = [
    { path: '/today', icon: Sun, label: 'Today' },
    { path: '/locations', icon: MapPin, label: 'Locations' },
    { path: 'quick-add', icon: Plus, label: 'Add' },
    { path: '/revenue', icon: DollarSign, label: 'Revenue' },
    { path: 'more', icon: MoreHorizontal, label: 'More' },
  ].filter(tab => canSee(tab.path));
  const groups = useMemo(() => [
    { title: 'Operations', items: operationsItems.filter(item => canSee(item.path)) },
    { title: 'Money', items: moneyItems.filter(item => canSee(item.path)) },
    { title: 'Manage', items: manageItems.filter(item => canSee(item.path)) },
  ], [permissions]);
  const openPage = (path: string) => {
    setMoreOpen(false);
    navigate(path, path === '/' ? { state: { showOverview: true } } : undefined);
  };
  const moreActive = !mainTabs.some(tab => tab.path === location.pathname);

  return (
    <nav aria-label="Main navigation" className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/85 backdrop-blur-xl mobile-safe-bottom">
      <div className="mx-auto flex h-[49px] max-w-lg items-center px-2">
        {mainTabs.map(tab => {
          const Icon = tab.icon;
          const active = tab.path === location.pathname || (tab.path === 'more' && moreActive);
          const tabClass = cn('h-[49px] min-h-11 flex-1 min-w-0 flex-col gap-0.5 rounded-none p-0 [&_svg]:size-6', active ? 'text-primary' : 'text-muted-foreground');
          if (tab.path === 'quick-add') return (
            <Button key={tab.path} variant="ghost" className="h-[49px] flex-1 rounded-none p-0" onClick={onQuickAddOpen} aria-label="Quick add">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground [&_svg]:size-6"><Plus /></span>
            </Button>
          );
          if (tab.path === 'more') return (
            <Sheet key={tab.path} open={moreOpen} onOpenChange={setMoreOpen}>
              <SheetTrigger asChild><Button variant="ghost" className={tabClass} aria-label="More navigation" aria-current={active ? 'page' : undefined}><Icon strokeWidth={active ? 2.5 : 1.75} /><span className="text-[10px] leading-3">More</span></Button></SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-xl overflow-hidden px-4 pb-6">
                <SheetHeader className="text-left pb-4"><SheetTitle>More</SheetTitle></SheetHeader>
                <div className="mobile-sheet-scroll max-h-[70dvh] space-y-5">
                  {groups.filter(group => group.items.length > 0).map(group => (
                    <section key={group.title} className="space-y-2">
                      <h3 className="px-3 text-sm text-muted-foreground">{group.title}</h3>
                      <div className="overflow-hidden rounded-xl border border-border bg-card divide-y divide-border">
                        {group.items.map(item => (
                          <Button key={item.path} variant="ghost" className="w-full min-h-12 h-auto justify-start rounded-none px-3 py-3" onClick={() => openPage(item.path)}>
                            <item.icon className="text-muted-foreground" /><span className="flex-1 text-left">{item.label}</span><ChevronRight className="text-muted-foreground" />
                          </Button>
                        ))}
                      </div>
                    </section>
                  ))}
                  <div className="overflow-hidden rounded-xl border border-border divide-y divide-border">
                    <Button variant="ghost" className="w-full min-h-12 justify-start rounded-none px-3" onClick={() => { setMoreOpen(false); setFeedbackOpen(true); }}><MessageSquare className="text-muted-foreground" /><span className="flex-1 text-left">Report a problem</span><ChevronRight className="text-muted-foreground" /></Button>
                    <Button variant="ghost" className="w-full min-h-12 justify-start rounded-none px-3 text-destructive hover:text-destructive" onClick={() => { setMoreOpen(false); void signOut(); }}><LogOut />Sign out</Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          );
          return <Button key={tab.path} variant="ghost" className={tabClass} onClick={() => openPage(tab.path)} aria-current={active ? 'page' : undefined}><Icon strokeWidth={active ? 2.5 : 1.75} /><span className="text-[10px] leading-3">{tab.label}</span></Button>;
        })}
      </div>
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </nav>
  );
}
