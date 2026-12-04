import { describe, expect, it } from "bun:test";
import { sortByPriorityThenAge } from "../src/lib/maintenanceSort";

describe("maintenance sorting", () => {
  it("puts higher priority first, then oldest within a priority", () => {
    const r = sortByPriorityThenAge([
      { id: "low-old", severity: "low", created_at: "2026-01-01" },
      { id: "high-new", severity: "high", created_at: "2026-03-01" },
      { id: "med", severity: "medium", created_at: "2026-02-01" },
      { id: "high-old", severity: "high", created_at: "2026-01-15" },
    ]);
    expect(r.map((x) => x.id)).toEqual(["high-old", "high-new", "med", "low-old"]);
  });
});
