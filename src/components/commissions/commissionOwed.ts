import type { CommissionSummaryRecord, Location } from "@/hooks/useLocationsDB";

export interface OwedCommissionRow {
  summary: CommissionSummaryRecord;
  locationId: string;
  locationName: string;
}

interface OwedCommissionOptions {
  locationId?: string | undefined;
  searchQuery?: string | undefined;
  priorityLocationIds?: string[] | undefined;
}

/** Flatten the shared location cache into payable statements, oldest first. */
export function getOwedCommissionRows(
  locations: Location[],
  { locationId, searchQuery = "", priorityLocationIds = [] }: OwedCommissionOptions = {},
): OwedCommissionRow[] {
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const priority = new Map(priorityLocationIds.map((id, index) => [id, index]));

  return locations
    .filter((location) => !locationId || location.id === locationId)
    .filter((location) => !normalizedSearch || location.name.toLowerCase().includes(normalizedSearch))
    .flatMap((location) =>
      location.commissionSummaries
        .filter((summary) => !summary.commissionPaid && summary.commissionAmount > 0)
        .map((summary) => ({
          summary,
          locationId: location.id,
          locationName: location.name,
        })),
    )
    .sort((a, b) => {
      const aPriority = priority.get(a.locationId) ?? Number.MAX_SAFE_INTEGER;
      const bPriority = priority.get(b.locationId) ?? Number.MAX_SAFE_INTEGER;
      if (aPriority !== bPriority) return aPriority - bPriority;

      const periodOrder = a.summary.startDate.localeCompare(b.summary.startDate);
      if (periodOrder !== 0) return periodOrder;
      return a.summary.createdAt.localeCompare(b.summary.createdAt);
    });
}

export function getOwedCommissionTotal(rows: OwedCommissionRow[]): number {
  return rows.reduce((total, row) => total + row.summary.commissionAmount, 0);
}
