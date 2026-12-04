import { describe, it, expect } from "vitest";
import { coinsToDollars, collectionsTotal } from "../src/lib/collectionSave";

describe("collection money rule", () => {
  it("counts each coin as a quarter", () => {
    expect(coinsToDollars(40)).toBe(10);
  });
  it("totals only collections with activity, lump sums included", () => {
    expect(collectionsTotal([
      { machineId: "a", coinsInserted: 8, prizesWon: 1 },
      { coinsInserted: 4, prizesWon: 0 },
      { machineId: "b", coinsInserted: 0, prizesWon: 0 },
    ])).toBe(3);
  });
});
