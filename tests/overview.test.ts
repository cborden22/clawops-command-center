import { describe, expect, test } from 'bun:test';
import { DEFAULT_OVERVIEW_WIDGETS, OVERVIEW_LAYOUT_KEY, shouldOpenToday, getMonthMetrics, getPreviousMonthMetrics, getMonthComparison, sortAttentionRows, getVisibleAttentionRows, type AttentionRow } from '../src/lib/overview';

describe('Overview defaults and navigation', () => {
  test('only the five operator widgets are visible by default', () => {
    expect(DEFAULT_OVERVIEW_WIDGETS.filter(w => w.visible).map(w => w.id)).toEqual(['primaryStats', 'needsAttention', 'weeklyCalendar', 'topLocations', 'recentTransactions']);
    expect(DEFAULT_OVERVIEW_WIDGETS.filter(w => !w.visible)).toHaveLength(9);
  });
  test('a fresh layout key does not reuse the previous saved layout', () => {
    expect(OVERVIEW_LAYOUT_KEY).not.toBe('clawops-dashboard-layout-v2');
  });
  test('phone root entry opens Today', () => {
    expect(shouldOpenToday(true, false)).toBe(true);
  });
  test('explicit phone Overview navigation keeps the root route', () => {
    expect(shouldOpenToday(true, true)).toBe(false);
  });
  test('desktop keeps Overview as its landing screen', () => {
    expect(shouldOpenToday(false, false)).toBe(false);
  });
});

describe('monthly KPI calculations', () => {
  const now = new Date(2026, 11, 4);
  const entries = [
    { type: 'income', amount: 1120, date: new Date(2026, 11, 1) },
    { type: 'expense', amount: 120, date: new Date(2026, 11, 4) },
    { type: 'income', amount: 1000, date: new Date(2026, 10, 30) },
    { type: 'expense', amount: 200, date: new Date(2026, 10, 1) },
    { type: 'income', amount: 9000, date: new Date(2026, 9, 31) },
  ];
  test('monthly KPIs and location ranking use this month only', () => {
    const month = getMonthMetrics(entries, now);
    expect([month.income, month.expenses, month.profit, month.entries.length]).toEqual([1120, 120, 1000, 2]);
  });
  test('comparison uses the previous calendar month', () => {
    const previous = getPreviousMonthMetrics(entries, now);
    expect(previous.income).toBe(1000);
    expect(getMonthComparison(1120, previous.income)).toBe('+12%');
  });
  test('no percentage appears without a previous-month baseline', () => {
    expect(getMonthComparison(100, 0)).toBeUndefined();
  });
});

describe('Needs attention', () => {
  const row = (id: string, priority: number): AttentionRow => ({ id, priority, kind: 'maintenance', title: id, detail: '', link: '/maintenance' });
  test('high-priority maintenance precedes other attention items', () => {
    expect(sortAttentionRows([row('normal', 2), row('stock', 4), row('high', 0), row('restock', 1)]).map(r => r.id)).toEqual(['high', 'restock', 'normal', 'stock']);
  });
  test('the dashboard shows at most six attention rows', () => {
    expect(getVisibleAttentionRows(Array.from({ length: 10 }, (_, i) => row(String(i), i)))).toHaveLength(6);
  });
  test('View all retains every attention item', () => {
    expect(getVisibleAttentionRows(Array.from({ length: 10 }, (_, i) => row(String(i), i)), true)).toHaveLength(10);
  });
});
