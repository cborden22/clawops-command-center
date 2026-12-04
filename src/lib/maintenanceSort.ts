const SEVERITY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

/** Maintenance lists show highest priority first, then the oldest report within a priority. */
export function sortByPriorityThenAge<T extends { severity: string; created_at: string }>(reports: T[]): T[] {
  return [...reports].sort((a, b) => {
    const rank = (SEVERITY_RANK[a.severity] ?? 3) - (SEVERITY_RANK[b.severity] ?? 3);
    if (rank !== 0) return rank;
    return a.created_at.localeCompare(b.created_at);
  });
}
