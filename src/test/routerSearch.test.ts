import { describe, expect, it } from "vitest";
import { parseSearch, stringifySearch } from "../lib/routerSearch";

describe("legacy query-string navigation", () => {
  it("keeps Add location's new=1 flag unquoted", () => {
    const query = stringifySearch({ tab: "locations", new: "1" });
    expect(query).toBe("?tab=locations&new=1");
    expect(new URLSearchParams(query).get("new")).toBe("1");
  });

  it("keeps trial intent true through navigation and reload", () => {
    const query = stringifySearch({ tab: "signup", trial: "true" });
    expect(query).toBe("?tab=signup&trial=true");
    expect(parseSearch(query)["trial"]).toBe("true");
  });

  it("preserves checkout returns and unrelated values across tab changes", () => {
    const original = "?checkout=success&session_id=cs_test_123&trial=true&new=1&q=A%26B+%22quoted%22";
    let query = original;
    for (const tab of ["business", "account", "subscription"]) {
      query = stringifySearch({ ...parseSearch(query), tab });
      expect(parseSearch(query)).toEqual({
        ...parseSearch(original), tab,
      });
      expect(new URLSearchParams(query).get("new")).toBe("1");
      expect(new URLSearchParams(query).get("trial")).toBe("true");
    }
  });

  it("omits absent parameters and does not add an empty question mark", () => {
    expect(stringifySearch({ tab: undefined, q: null })).toBe("");
    expect(parseSearch("")).toEqual({});
  });
});