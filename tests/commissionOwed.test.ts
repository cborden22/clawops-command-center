import { describe, expect, test } from "bun:test";
import { getOwedCommissionRows, getOwedCommissionTotal } from "../src/components/commissions/commissionOwed";
import type { CommissionSummaryRecord, Location } from "../src/hooks/useLocationsDB";

const summary = (id: string, startDate: string, amount: number, paid = false): CommissionSummaryRecord => ({
  id,
  locationId: "location-a",
  startDate,
  endDate: "2026-11-30",
  totalRevenue: amount * 4,
  commissionPercentage: 25,
  commissionAmount: amount,
  machineCount: 1,
  notes: "",
  createdAt: `${startDate}T12:00:00Z`,
  commissionPaid: paid,
  commissionPaidAt: paid ? "2026-12-01T12:00:00Z" : null,
});

const location = (id: string, name: string, summaries: CommissionSummaryRecord[]): Location => ({
  id,
  name,
  address: "",
  contactPerson: "",
  contactPhone: "",
  contactEmail: "",
  machineCount: 1,
  machines: [],
  commissionRate: 25,
  notes: "",
  createdAt: "2026-01-01T00:00:00Z",
  isActive: true,
  commissionSummaries: summaries,
  agreements: [],
});

describe("getOwedCommissionRows", () => {
  test("includes only unpaid statements with an amount greater than zero", () => {
    const rows = getOwedCommissionRows([
      location("location-a", "Rocky Top Pizza Co.", [
        summary("owed", "2026-11-01", 264.46),
        summary("paid", "2026-10-01", 200, true),
        summary("zero", "2026-09-01", 0),
      ]),
    ]);

    expect(rows.map((row) => row.summary.id)).toEqual(["owed"]);
    expect(getOwedCommissionTotal(rows)).toBe(264.46);
  });

  test("sorts the oldest statement period first", () => {
    const rows = getOwedCommissionRows([
      location("location-a", "Rocky Top Pizza Co.", [
        summary("newer", "2026-11-01", 100),
        summary("oldest", "2026-09-01", 50),
        summary("older", "2026-10-01", 75),
      ]),
    ]);

    expect(rows.map((row) => row.summary.id)).toEqual(["oldest", "older", "newer"]);
  });

  test("prioritizes route locations before sorting the remaining statements by age", () => {
    const rows = getOwedCommissionRows(
      [
        location("location-a", "Alpha", [summary("alpha", "2026-09-01", 50)]),
        location("location-b", "Beta", [summary("beta", "2026-11-01", 75)]),
        location("location-c", "Charlie", [summary("charlie", "2026-10-01", 100)]),
      ],
      { priorityLocationIds: ["location-b"] },
    );

    expect(rows.map((row) => row.summary.id)).toEqual(["beta", "alpha", "charlie"]);
  });
});
