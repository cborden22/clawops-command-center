import { useLocations } from "@/hooks/useLocationsDB";
import { isSafeHttpUrl } from "@/lib/safeUrl";
import { useRevenueEntries } from "@/hooks/useRevenueEntriesDB";
import { useInventory } from "@/hooks/useInventoryDB";
import { useRoutes } from "@/hooks/useRoutesDB";
import { useUserSchedules } from "@/hooks/useUserSchedules";
import { useSmartScheduler, ScheduledTask } from "@/hooks/useSmartScheduler";
import { useMaintenanceReports } from "@/hooks/useMaintenanceReports";
import { useLeadsDB } from "@/hooks/useLeadsDB";
import { useMyTeamPermissions } from "@/hooks/useMyTeamPermissions";
import { useCalendarTasks } from "@/hooks/useCalendarTasks";
import { LeadsWidget } from "@/components/dashboard/LeadsWidget";
import { BusinessHealthWidget } from "@/components/dashboard/BusinessHealthWidget";
import { BudgetTrackingWidget } from "@/components/dashboard/BudgetTrackingWidget";
import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  MapPin, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Package, 
  AlertTriangle,
  ArrowRight,
  Activity,
  BarChart3,
  Wallet,
  ExternalLink,
} from "lucide-react";
import { MaintenanceWidget } from "@/components/maintenance/MaintenanceWidget";
import { WeeklyCalendarWidget } from "@/components/dashboard/WeeklyCalendarWidget";
import { RestockDueWidget } from "@/components/dashboard/RestockDueWidget";
import { DashboardCustomizerDrawer } from "@/components/dashboard/DashboardCustomizer";
import { OnboardingChecklist } from "@/components/dashboard/OnboardingChecklist";


import { Link, Navigate, useLocation } from "react-router-dom";
import { format, startOfDay, addDays, subMonths } from "date-fns";
import { StatCard } from "@/components/shared/StatCard";
import { SkeletonGrid, SkeletonWidget } from "@/components/shared/SkeletonGrid";
import { cn, formatCurrency } from "@/lib/utils";
import { useMobileRefresh } from "@/contexts/MobileRefreshContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { WidgetSize } from "@/hooks/useUserPreferences";
import { useBusinessHealth } from "@/hooks/useBusinessHealth";
import { useExpenseBudgets } from "@/hooks/useExpenseBudgets";
import { useMachineCollections } from "@/hooks/useMachineCollections";

import { RemindersWidget } from "@/components/dashboard/RemindersWidget";
import { PageHeader } from "@/components/shared/PageHeader";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CommissionsOwedList } from "@/components/commissions/CommissionsOwedList";
import { getOwedCommissionRows, getOwedCommissionTotal } from "@/components/commissions/commissionOwed";
import { DEFAULT_OVERVIEW_WIDGETS, OVERVIEW_LAYOUT_KEY, getMonthMetrics, getPreviousMonthMetrics, getMonthComparison, sortAttentionRows, getVisibleAttentionRows, shouldOpenToday, type AttentionRow, type WidgetId, type WidgetConfig } from "@/lib/overview";

const DEFAULT_WIDGET_ORDER = DEFAULT_OVERVIEW_WIDGETS;

const SIZE_TO_COLS: Record<WidgetSize, string> = {
  sm: 'md:col-span-4',
  md: 'md:col-span-6',
  lg: 'md:col-span-8',
  full: 'md:col-span-12',
};

const DASHBOARD_LAYOUT_KEY = OVERVIEW_LAYOUT_KEY;

export default function Dashboard() {
  const { locations, activeLocations, isLoaded: locationsLoaded, refetch: refetchLocations } = useLocations();
  const { entries, isLoaded: entriesLoaded, refetch: refetchEntries } = useRevenueEntries();
  const { items: inventoryItems, isLoaded: inventoryLoaded, refetch: refetchInventory } = useInventory();
  const { routes, isLoaded: routesLoaded, refetch: refetchRoutes } = useRoutes();
  const { schedules, isLoaded: schedulesLoaded, refetch: refetchSchedules } = useUserSchedules();
  const { reports: maintenanceReports, isLoaded: maintenanceLoaded } = useMaintenanceReports();
  const { leads } = useLeadsDB();
  const permissions = useMyTeamPermissions();
  const { collections } = useMachineCollections();
  const { budgets } = useExpenseBudgets();
  
  const businessHealth = useBusinessHealth({
    entries: entries.map(e => ({ id: e.id, type: e.type, locationId: e.locationId, date: e.date instanceof Date ? e.date : new Date(e.date), amount: e.amount })),
    locations: activeLocations,
    collections: collections.map(c => ({ id: c.id, locationId: c.locationId, machineId: c.machineId, collectionDate: c.collectionDate, coinsInserted: c.coinsInserted, prizesWon: c.prizesWon })),
  });
  const { tasks: calendarTasks, isLoaded: calendarTasksLoaded } = useCalendarTasks();
  
  // Smart scheduler for calendar and reminders - now includes leads
  const { 
    tasksByDate: schedulerTasksByDate, 
    overdueRestocks, 
    dueTodayRestocks 
  } = useSmartScheduler({
    locations,
    routes,
    userSchedules: schedules,
    maintenanceReports: maintenanceReports.map(r => ({
      id: r.id,
      status: r.status,
      machineId: r.machine_id,
      description: r.description,
    })),
    leads: leads.map(l => ({
      id: l.id,
      business_name: l.business_name,
      next_follow_up: l.next_follow_up,
      status: l.status,
      priority: l.priority,
    })),
  });

  // Merge custom calendar tasks into tasksByDate
  const tasksByDate = useMemo(() => {
    const merged = new Map<string, ScheduledTask[]>();
    // Copy scheduler tasks
    schedulerTasksByDate.forEach((tasks, dateKey) => {
      merged.set(dateKey, tasks.filter(task => {
        if (permissions.isOwner) return true;
        if (task.type === 'maintenance') return permissions.canViewMaintenance;
        if (task.type === 'followup') return permissions.canViewLeads;
        if (task.type === 'restock') return permissions.canViewLocations;
        if (task.type === 'route') return permissions.canViewMileage;
        return true;
      }).map(task => {
        if (task.type !== 'maintenance') return task;
        const report = maintenanceReports.find(report => task.id === `maintenance-${report.id}`);
        return report ? { ...task, title: `Fix: ${report.machine_label || report.machine_type || 'Machine'} – ${report.location_name || 'Location'}` } : task;
      }));
    });
    // Add custom calendar tasks for the current week
    const today = startOfDay(new Date());
    const weekEnd = addDays(today, 6);
    calendarTasks
      .filter(ct => !ct.completed)
      .forEach(ct => {
        const taskDate = new Date(ct.taskDate);
        if (taskDate >= today && taskDate <= weekEnd) {
          const dateKey = ct.taskDate;
          const scheduled: ScheduledTask = {
            id: `custom-${ct.id}`,
            type: "custom",
            title: ct.title,
            subtitle: ct.description || undefined,
            dueDate: taskDate,
            status: "upcoming",
            priority: "medium",
            link: "/calendar",
            metadata: { isCustom: true },
          };
          const existing = merged.get(dateKey) || [];
          existing.push(scheduled);
          merged.set(dateKey, existing);
        }
      });
    return merged;
  }, [schedulerTasksByDate, calendarTasks, maintenanceReports, permissions]);

  const [widgets, setWidgets] = useState<WidgetConfig[]>(DEFAULT_WIDGET_ORDER);
  const [layoutLoaded, setLayoutLoaded] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [owedOpen, setOwedOpen] = useState(false);
  const [attentionOpen, setAttentionOpen] = useState(false);
  const navigation = useLocation();
  const [highlightedWidgetId, setHighlightedWidgetId] = useState<WidgetId | null>(null);
  
  const isMobile = useIsMobile();
  const { registerRefresh, unregisterRefresh } = useMobileRefresh();
  
  // Filter widgets based on permissions
  const filteredWidgets = useMemo(() => {
    return widgets.filter(widget => {
      if (permissions.isLoading) return true;
      if (permissions.isOwner) return true;
      
      // Permission-based filtering
      if (widget.id === 'leads') return permissions.canViewLeads;
      if (widget.id === 'reminders') return permissions.canViewLeads || permissions.canViewLocations;
      if (widget.id === 'maintenance') return permissions.canViewMaintenance;
      if (widget.id === 'collectionDue') return permissions.canViewLocations;
      if (widget.id === 'recentTransactions') return permissions.canViewRevenue;
      if (widget.id === 'allTimeSummary') return permissions.canViewRevenue;
      if (widget.id === 'topLocations') return permissions.canViewLocations && permissions.canViewRevenue;
      if (widget.id === 'lowStockAlerts') return permissions.canViewInventory;
      
      return true;
    });
  }, [widgets, permissions]);

  // Register mobile refresh callback
  useEffect(() => {
    if (isMobile) {
      const refreshAll = async () => {
        await Promise.all([
          refetchLocations(),
          refetchEntries(),
          refetchInventory(),
        ]);
      };
      registerRefresh("dashboard", refreshAll);
      return () => unregisterRefresh("dashboard");
    }
  }, [isMobile, registerRefresh, unregisterRefresh, refetchLocations, refetchEntries, refetchInventory]);

  // Load layout
  useEffect(() => {
    const saved = localStorage.getItem(DASHBOARD_LAYOUT_KEY);
    if (saved) {
      try {
        const savedWidgets = JSON.parse(saved);
        // Merge with defaults to handle new widgets
        const mergedWidgets = DEFAULT_WIDGET_ORDER.map(defaultWidget => {
          const savedWidget = savedWidgets.find((w: WidgetConfig) => w.id === defaultWidget.id);
          if (savedWidget) {
            return {
              ...defaultWidget,
              visible: savedWidget.visible,
              size: savedWidget.size || defaultWidget.size,
            };
          }
          return defaultWidget;
        });
        // Preserve order from saved
        const orderedWidgets = savedWidgets
          .filter((w: WidgetConfig) => DEFAULT_WIDGET_ORDER.some(d => d.id === w.id))
          .flatMap((w: WidgetConfig) => { const found = mergedWidgets.find(m => m.id === w.id); return found ? [found] : []; });
        // Add any new widgets at the end
        DEFAULT_WIDGET_ORDER.forEach(d => {
          if (!orderedWidgets.find((o: WidgetConfig) => o.id === d.id)) {
            const found = mergedWidgets.find(m => m.id === d.id);
            if (found) orderedWidgets.push(found);
          }
        });
        setWidgets(orderedWidgets);
      } catch (e) {
        console.error("Failed to load dashboard layout:", e);
      }
    }
    setLayoutLoaded(true);
  }, []);

  // Save layout
  useEffect(() => {
    if (layoutLoaded) {
      localStorage.setItem(DASHBOARD_LAYOUT_KEY, JSON.stringify(widgets));
    }
  }, [widgets, layoutLoaded]);

  const resetLayout = () => {
    setWidgets(DEFAULT_WIDGET_ORDER);
  };

  const resizeWidget = (id: WidgetId, size: WidgetSize) => {
    setWidgets(w => w.map(widget => widget.id === id ? { ...widget, size } : widget));
  };

  const toggleWidget = (id: WidgetId) => {
    setWidgets(w => w.map(widget => widget.id === id ? { ...widget, visible: !widget.visible } : widget));
  };

  const moveWidgetUp = (id: WidgetId) => {
    const idx = widgets.findIndex(w => w.id === id);
    if (idx > 0) {
      const newWidgets = [...widgets];
      [newWidgets[idx - 1], newWidgets[idx]] = [newWidgets[idx], newWidgets[idx - 1]];
      setWidgets(newWidgets);
    }
  };

  const moveWidgetDown = (id: WidgetId) => {
    const idx = widgets.findIndex(w => w.id === id);
    if (idx < widgets.length - 1) {
      const newWidgets = [...widgets];
      [newWidgets[idx], newWidgets[idx + 1]] = [newWidgets[idx + 1], newWidgets[idx]];
      setWidgets(newWidgets);
    }
  };

  const isLoaded = locationsLoaded && entriesLoaded && inventoryLoaded && layoutLoaded && routesLoaded && schedulesLoaded && maintenanceLoaded;

  const now = useMemo(() => new Date(), []);
  const currentMonth = useMemo(() => getMonthMetrics(entries, now), [entries, now]);
  const previousMonth = useMemo(() => getPreviousMonthMetrics(entries, now), [entries, now]);
  const thisMonthEntries = currentMonth.entries;
  const totalIncome = currentMonth.income;
  const totalExpenses = currentMonth.expenses;
  const netProfit = currentMonth.profit;
  const owedRows = useMemo(() => getOwedCommissionRows(locations), [locations]);
  const commissionOwed = getOwedCommissionTotal(owedRows);
  const attentionRows = useMemo(() => {
    const rows: AttentionRow[] = [];
    if (permissions.isOwner || permissions.canViewMaintenance) maintenanceReports
      .filter(report => report.status === 'open' || report.status === 'in_progress')
      .forEach(report => rows.push({ id: `maintenance-${report.id}`, kind: 'maintenance',
        title: `Fix: ${report.machine_label || report.machine_type || 'Machine'} – ${report.location_name || 'Location'}`,
        detail: report.description, link: '/maintenance',
        priority: ['high', 'critical', 'urgent'].includes(report.severity) ? 0 : 2 }));
    if (permissions.isOwner || permissions.canViewLocations) overdueRestocks.forEach(restock => rows.push({
      id: `restock-${restock.locationId}`, kind: 'restock', title: `Restock: ${restock.locationName}`,
      detail: `${restock.daysOverdue} days overdue`, link: '/locations?tab=locations', priority: 1,
    }));
    if (permissions.isOwner || permissions.canViewLeads) leads.filter(lead => {
      if (!lead.next_follow_up || lead.status === 'won' || lead.status === 'lost') return false;
      return startOfDay(new Date(lead.next_follow_up)) < startOfDay(now);
    }).forEach(lead => rows.push({ id: `followup-${lead.id}`, kind: 'followup', title: `Follow up: ${lead.business_name}`,
      detail: `Due ${format(new Date(lead.next_follow_up || ''), 'MMM d')}`, link: '/leads', priority: 3 }));
    if (permissions.isOwner || permissions.canViewInventory) inventoryItems.filter(item => item.quantity <= item.minStock)
      .forEach(item => rows.push({ id: `stock-${item.id}`, kind: 'stock', title: `Low stock: ${item.name}`,
        detail: `${item.quantity} remaining · minimum ${item.minStock}`, link: '/inventory', priority: 4 }));
    return sortAttentionRows(rows);
  }, [maintenanceReports, overdueRestocks, leads, inventoryItems, permissions, now]);

  // All-time totals
  const allTimeIncome = entries
    .filter(e => e.type === "income")
    .reduce((sum, e) => sum + e.amount, 0);

  const allTimeExpenses = entries
    .filter(e => e.type === "expense")
    .reduce((sum, e) => sum + e.amount, 0);

  // Inventory stats
  const lowStockItems = inventoryItems.filter(item => item.quantity <= item.minStock);

  // Recent entries
  const recentEntries = useMemo(() => [...entries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5), [entries]);

  // Top performing locations (by income)
  const locationIncomes = useMemo(() => activeLocations.map(loc => {
    const income = thisMonthEntries
      .filter(e => e.type === "income" && e.locationId === loc.id)
      .reduce((sum, e) => sum + e.amount, 0);
    return { ...loc, totalIncome: income };
  }).sort((a, b) => b.totalIncome - a.totalIncome).slice(0, 3), [activeLocations, thisMonthEntries]);

  // Widget render functions
  const renderPrimaryStats = () => {
    const showRevenue = permissions.isOwner || permissions.canViewRevenue;
    const showCommissions = permissions.isOwner || permissions.canViewDocuments;
    const comparisonHint = (value: number, previous: number) => {
      const comparison = getMonthComparison(value, previous);
      return comparison ? `${comparison} vs ${format(subMonths(now, 1), 'MMM')}` : undefined;
    };
    return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {showRevenue && <>
        <StatCard label="Income" value={formatCurrency(totalIncome, { cents: false })} hint={comparisonHint(totalIncome, previousMonth.income)} />
        <StatCard label="Expenses" value={formatCurrency(totalExpenses, { cents: false })} hint={comparisonHint(totalExpenses, previousMonth.expenses)} />
        <StatCard label="Net profit" value={formatCurrency(netProfit, { cents: false })} hint={comparisonHint(netProfit, previousMonth.profit)} />
      </>}
      {showCommissions && <StatCard label="Commissions owed" value={formatCurrency(commissionOwed, { cents: false })} hint={`${owedRows.length} unpaid statements`}>
        <Button variant="link" size="sm" className="mt-1 h-auto min-h-11 justify-start p-0 text-xs" onClick={() => setOwedOpen(true)}>View owed</Button>
      </StatCard>}
    </div>;
  };

  const renderAttentionRows = (expanded = false) => <div className="divide-y divide-border">
    {getVisibleAttentionRows(attentionRows, expanded).map(row => <Button asChild key={row.id} variant="ghost" className="h-auto min-h-14 w-full justify-start rounded-none px-0 py-3 hover:bg-muted/50">
      <Link to={row.link} onClick={() => setAttentionOpen(false)}>
        <span className="min-w-0 flex-1 text-left whitespace-normal"><span className="block text-sm font-medium line-clamp-2">{row.title}</span><span className="block text-xs text-muted-foreground line-clamp-1">{row.detail}</span></span>
        <ArrowRight className="text-muted-foreground" />
      </Link>
    </Button>)}
    {attentionRows.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nothing needs attention.</p>}
  </div>;

  const renderNeedsAttention = () => <Card>
    <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2"><CardTitle>Needs attention</CardTitle><Button variant="ghost" size="sm" onClick={() => setAttentionOpen(true)}>View all</Button></CardHeader>
    <CardContent>{renderAttentionRows()}</CardContent>
  </Card>;

  const renderAllTimeSummary = () => (
    <Card className="glass-card h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          All-time summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex justify-between items-center p-3 rounded-lg border border-border">
          <div className="flex items-center gap-3">
            <TrendingUp className="h-5 w-5 text-success" />
            <span className="text-sm font-medium">Total Revenue</span>
          </div>
          <span className="text-lg font-bold text-success">{formatCurrency(allTimeIncome)}</span>
        </div>
        <div className="flex justify-between items-center p-3 rounded-lg border border-border">
          <div className="flex items-center gap-3">
            <TrendingDown className="h-5 w-5 text-destructive" />
            <span className="text-sm font-medium">Total Expenses</span>
          </div>
          <span className="text-lg font-bold text-destructive">{formatCurrency(allTimeExpenses)}</span>
        </div>
        <div className="flex justify-between items-center p-3 rounded-lg border border-border">
          <div className="flex items-center gap-3">
            <Wallet className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium">All-Time Profit</span>
          </div>
          <span className={cn(
            "text-lg font-bold",
            (allTimeIncome - allTimeExpenses) >= 0 ? "text-primary" : "text-destructive"
          )}>
            {formatCurrency(allTimeIncome - allTimeExpenses)}
          </span>
        </div>
      </CardContent>
    </Card>
  );

  const renderTopLocations = () => (
    <Card className="glass-card h-full">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Top locations this month
        </CardTitle>
        <Link to="/locations">
          <Button variant="ghost" size="sm" className="gap-1 text-xs">
            View all <ArrowRight className="h-3 w-3" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        {locationIncomes.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            No location data yet
          </div>
        ) : (
          locationIncomes.map((loc, index) => (
            <div 
              key={loc.id} 
              className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="w-8 h-8 shrink-0 rounded-full bg-muted text-muted-foreground flex items-center justify-center font-bold text-sm">
                  #{index + 1}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-sm line-clamp-2">{loc.name}</p>
                  <p className="text-xs text-muted-foreground truncate max-w-[120px]">{loc.machines.reduce((sum, machine) => sum + machine.count, 0) || loc.machineCount} machines</p>
                </div>
              </div>
              <span className="shrink-0 ml-2 font-semibold tabular-nums">{formatCurrency(loc.totalIncome)}</span>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );

  const renderLowStockAlerts = () => (
    <Card className={cn(
      "glass-card h-full",
      lowStockItems.length > 0 && "border-warning/30"
    )}>
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <AlertTriangle className={cn(
            "h-5 w-5",
            lowStockItems.length > 0 ? "text-warning" : "text-muted-foreground"
          )} />
          Low Stock Alerts
        </CardTitle>
        <Link to="/inventory">
          <Button variant="ghost" size="sm" className="gap-1 text-xs">
            Manage <ArrowRight className="h-3 w-3" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        {lowStockItems.length === 0 ? (
          <div className="text-center py-6 text-success text-sm font-medium">
            ✓ All inventory items are well-stocked
          </div>
        ) : (
          lowStockItems.slice(0, 4).map(item => {
            const restockNeeded = item.minStock - item.quantity;
            const restockCost = restockNeeded > 0 && item.pricePerItem 
              ? restockNeeded * item.pricePerItem 
              : null;
            
            return (
              <div 
                key={item.id} 
                className="p-3 rounded-lg bg-warning/5 border border-warning/20 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} remaining (threshold: {item.minStock})
                    </p>
                  </div>
                  <Badge variant="destructive" className="text-xs">
                    {item.quantity} left
                  </Badge>
                </div>
                {(restockCost || item.supplierUrl) && (
                  <div className="flex items-center justify-between text-xs">
                    {restockCost ? (
                      <span className="text-muted-foreground">
                        Est. restock: {restockNeeded} × {formatCurrency(item.pricePerItem || 0)} ={" "}
                        <span className="font-medium text-foreground ml-1">{formatCurrency(restockCost)}</span>
                      </span>
                    ) : (
                      <span />
                    )}
                    {item.supplierUrl && isSafeHttpUrl(item.supplierUrl) && (
                      <a 
                        href={item.supplierUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {item.supplierName || "View Supplier"}
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
        {lowStockItems.length > 4 && (
          <p className="text-xs text-center text-muted-foreground">
            +{lowStockItems.length - 4} more items
          </p>
        )}
      </CardContent>
    </Card>
  );

  const renderRecentTransactions = () => (
    <Card className="glass-card h-full">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          Recent activity
        </CardTitle>
        <Link to="/revenue">
          <Button variant="ghost" size="sm" className="gap-1 text-xs">
            View all <ArrowRight className="h-3 w-3" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        {recentEntries.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <DollarSign className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No transactions yet</p>
            <Link to="/revenue">
              <Button variant="link" className="mt-2">
                Log your first entry
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recentEntries.map(entry => {
              const location = locations.find(l => l.id === entry.locationId);
              return (
                <div 
                  key={entry.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={cn(
                      "p-2 rounded-lg",
                      entry.type === "income" 
                        ? "bg-success/10 text-success" 
                        : "bg-destructive/10 text-destructive"
                    )}>
                      {entry.type === "income" ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : (
                        <TrendingDown className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm line-clamp-2">
                        {location?.name || "Unknown Location"}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {entry.notes || entry.category || entry.type}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <p className={cn(
                      "font-bold",
                      entry.type === "income" ? "text-success" : "text-destructive"
                    )}>
                      {entry.type === "income" ? "+" : "−"}{formatCurrency(entry.amount)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(entry.date), "MMM d")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );

  const renderQuickActions = () => {
    const actions = [];
    
    if (permissions.isOwner || permissions.canViewLocations) {
      actions.push(
        <Link key="locations" to="/locations?tab=locations&new=1">
          <Card className="cursor-pointer transition-colors hover:bg-muted/30 active:bg-muted/50">
            <CardContent className="p-3 sm:p-4 flex items-center gap-3">
              <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="font-medium text-sm">Add location</span>
            </CardContent>
          </Card>
        </Link>
      );
    }
    
    if (permissions.isOwner || permissions.canViewRevenue) {
      actions.push(
        <Link key="revenue" to="/revenue">
          <Card className="cursor-pointer transition-colors hover:bg-muted/30 active:bg-muted/50">
            <CardContent className="p-3 sm:p-4 flex items-center gap-3">
              <DollarSign className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="font-medium text-sm">Log revenue</span>
            </CardContent>
          </Card>
        </Link>
      );
    }
    
    if (permissions.isOwner || permissions.canViewDocuments) {
      actions.push(
        <Link key="commission" to="/locations?tab=commissions">
          <Card className="cursor-pointer transition-colors hover:bg-muted/30 active:bg-muted/50">
            <CardContent className="p-3 sm:p-4 flex items-center gap-3">
              <BarChart3 className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="font-medium text-sm">Commission</span>
            </CardContent>
          </Card>
        </Link>
      );
    }
    
    if (permissions.isOwner || permissions.canViewInventory) {
      actions.push(
        <Link key="inventory" to="/inventory">
          <Card className="cursor-pointer transition-colors hover:bg-muted/30 active:bg-muted/50">
            <CardContent className="p-3 sm:p-4 flex items-center gap-3">
              <Package className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="font-medium text-sm">Inventory</span>
            </CardContent>
          </Card>
        </Link>
      );
    }
    
    if (actions.length === 0) return null;
    
    return (
      <div className={cn(
        "grid gap-3 sm:gap-4",
        actions.length <= 2 ? "grid-cols-2" : "grid-cols-2 md:grid-cols-4"
      )}>
        {actions}
      </div>
    );
  };

  const renderMaintenance = () => <MaintenanceWidget />;

  const renderLeads = () => <LeadsWidget />;

  const renderWeeklyCalendar = () => <WeeklyCalendarWidget tasksByDate={tasksByDate} />;

  const renderCollectionDue = () => (
    <RestockDueWidget 
      overdueRestocks={overdueRestocks} 
      dueTodayRestocks={dueTodayRestocks} 
    />
  );

  const renderBusinessHealth = () => (
    <BusinessHealthWidget
      revenuePerMachineThisWeek={businessHealth.revenuePerMachineThisWeek}
      weekOverWeekChange={businessHealth.weekOverWeekChange}
      collectionStreak={businessHealth.collectionStreak}
      overallGrowth={businessHealth.overallGrowth}
      totalThisMonth={businessHealth.totalThisMonth}
      underperformers={businessHealth.underperformers}
      locationGrowth={businessHealth.locationGrowth}
    />
  );

  const renderBudgetTracking = () => (
    <BudgetTrackingWidget
      budgets={budgets}
      expenses={entries.map(e => ({ category: e.category, amount: e.amount, date: e.date instanceof Date ? e.date : new Date(e.date), type: e.type }))}
    />
  );

  const widgetRenderers: Record<WidgetId, () => JSX.Element> = {
    primaryStats: renderPrimaryStats,
    needsAttention: renderNeedsAttention,
    weeklyCalendar: renderWeeklyCalendar,
    businessHealth: renderBusinessHealth,
    budgetTracking: renderBudgetTracking,
    collectionDue: renderCollectionDue,
    maintenance: renderMaintenance,
    leads: renderLeads,
    reminders: () => <RemindersWidget />,
    allTimeSummary: renderAllTimeSummary,
    topLocations: renderTopLocations,
    lowStockAlerts: renderLowStockAlerts,
    recentTransactions: renderRecentTransactions,
    quickActions: renderQuickActions,
  };

  if (shouldOpenToday(isMobile, navigation.state?.showOverview === true)) return <Navigate to="/today" replace />;

  if (!isLoaded) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="space-y-1">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <SkeletonGrid columns={4} count={4} />
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 lg:col-span-8"><SkeletonWidget /></div>
          <div className="col-span-12 lg:col-span-4"><SkeletonWidget /></div>
          <div className="col-span-12 lg:col-span-6"><SkeletonWidget /></div>
          <div className="col-span-12 lg:col-span-6"><SkeletonWidget /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <PageHeader title="Overview" className="flex-row items-start justify-between" actions={<Button variant="ghost" className="min-h-11 -mr-3" onClick={() => setIsCustomizerOpen(true)}>Customize</Button>} />
        <p className="text-sm text-muted-foreground">{permissions.isOwner || permissions.canViewRevenue ? `${formatCurrency(totalIncome, { cents: false })} this month · ` : ''}{attentionRows.length} {attentionRows.length === 1 ? 'thing needs' : 'things need'} attention</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {format(now, "EEEE, MMMM d")}
        </p>
      </div>

      {/* First-time setup remains available when no locations exist. */}
      {locations.length === 0 && <OnboardingChecklist />}

      {/* Widgets Grid */}

      <div className="grid grid-cols-12 gap-4 sm:gap-5">
        {(() => {
          let visibleIdx = 0;
          return filteredWidgets.map((widget) => {
            if (!widget.visible) return null;
            visibleIdx++;
            const isHighlighted = isCustomizerOpen && highlightedWidgetId === widget.id;
            return (
              <div
                key={widget.id}
                className={cn(
                  "col-span-12 relative",
                  SIZE_TO_COLS[widget.size],
                  "transition-all duration-200",
                  isHighlighted && "ring-2 ring-primary rounded-lg scale-[1.01] z-10"
                )}
              >
                {isHighlighted && (
                  <div className="absolute -top-2 -left-2 z-20 flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold shadow-lg">
                    {visibleIdx}
                  </div>
                )}
                {widgetRenderers[widget.id]()}
              </div>
            );
          });
        })()}
      </div>

      {/* Customizer FAB + Drawer */}
      <Dialog open={owedOpen} onOpenChange={setOwedOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Commissions owed</DialogTitle></DialogHeader><CommissionsOwedList /></DialogContent></Dialog>
      <Dialog open={attentionOpen} onOpenChange={setAttentionOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Needs attention</DialogTitle></DialogHeader>{renderAttentionRows(true)}</DialogContent></Dialog>
      <DashboardCustomizerDrawer
        open={isCustomizerOpen}
        onOpenChange={(open) => {
          setIsCustomizerOpen(open);
          if (!open) setHighlightedWidgetId(null);
        }}
        widgets={filteredWidgets}
        onToggle={toggleWidget}
        onResize={resizeWidget}
        onMoveUp={moveWidgetUp}
        onMoveDown={moveWidgetDown}
        onReset={resetLayout}
        highlightedWidgetId={highlightedWidgetId}
        onHighlight={setHighlightedWidgetId}
      />
    </div>
  );
}
