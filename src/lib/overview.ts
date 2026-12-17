import { endOfMonth, startOfMonth, subMonths } from 'date-fns';
import type { WidgetSize } from '@/hooks/useUserPreferences';

export type WidgetId = 'primaryStats' | 'needsAttention' | 'weeklyCalendar' | 'collectionDue' | 'allTimeSummary' | 'topLocations' | 'lowStockAlerts' | 'recentTransactions' | 'quickActions' | 'maintenance' | 'leads' | 'businessHealth' | 'budgetTracking' | 'reminders';
export interface WidgetConfig { id: WidgetId; label: string; visible: boolean; size: WidgetSize }
export const OVERVIEW_LAYOUT_KEY = 'clawops-dashboard-layout-v3';
export const DEFAULT_OVERVIEW_WIDGETS: WidgetConfig[] = [
  { id: 'primaryStats', label: 'Month KPIs', visible: true, size: 'full' },
  { id: 'needsAttention', label: 'Needs attention', visible: true, size: 'full' },
  { id: 'weeklyCalendar', label: 'This week', visible: true, size: 'full' },
  { id: 'topLocations', label: 'Top locations this month', visible: true, size: 'md' },
  { id: 'recentTransactions', label: 'Recent activity', visible: true, size: 'md' },
  { id: 'businessHealth', label: 'Business health', visible: false, size: 'md' },
  { id: 'budgetTracking', label: 'Budgets', visible: false, size: 'md' },
  { id: 'leads', label: 'Leads pipeline', visible: false, size: 'md' },
  { id: 'allTimeSummary', label: 'All-time summary', visible: false, size: 'sm' },
  { id: 'quickActions', label: 'Quick actions', visible: false, size: 'full' },
  { id: 'reminders', label: 'Reminders', visible: false, size: 'md' },
  { id: 'collectionDue', label: 'Restock reminders', visible: false, size: 'md' },
  { id: 'lowStockAlerts', label: 'Low stock', visible: false, size: 'sm' },
  { id: 'maintenance', label: 'Maintenance', visible: false, size: 'md' },
];

export function shouldOpenToday(isMobile: boolean, showOverview: boolean) {
  return isMobile && !showOverview;
}

interface RevenueInput { type: string; amount: number; date: Date | string; locationId?: string | undefined }
export function getMonthMetrics(entries: RevenueInput[], now: Date) {
  const start = startOfMonth(now).getTime();
  const end = endOfMonth(now).getTime();
  const monthEntries = entries.filter(e => {
    const date = new Date(e.date).getTime();
    return date >= start && date <= end;
  });
  const income = monthEntries.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
  const expenses = monthEntries.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);
  return { entries: monthEntries, income, expenses, profit: income - expenses };
}
export function getMonthComparison(value: number, previous: number) {
  if (previous === 0) return undefined;
  const percentage = (value - previous) / Math.abs(previous) * 100;
  return `${percentage >= 0 ? '+' : '−'}${Math.abs(percentage).toFixed(0)}%`;
}
export function getPreviousMonthMetrics(entries: RevenueInput[], now: Date) {
  return getMonthMetrics(entries, subMonths(now, 1));
}

export interface AttentionRow { id: string; title: string; detail: string; link: string; kind: 'maintenance' | 'restock' | 'followup' | 'stock'; priority: number }
export function sortAttentionRows(rows: AttentionRow[]) {
  return [...rows].sort((a, b) => a.priority - b.priority);
}
export function getVisibleAttentionRows(rows: AttentionRow[], expanded = false) {
  return expanded ? rows : rows.slice(0, 6);
}
