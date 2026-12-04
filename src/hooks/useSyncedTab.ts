import { useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

/** Keep a page's active tab in the URL while preserving unrelated parameters. */
export function useSyncedTab(defaultTab: string, validTabs: readonly string[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const validTabsKey = validTabs.join("|");
  const activeTab = tabParam && validTabs.includes(tabParam) ? tabParam : defaultTab;

  useEffect(() => {
    if (tabParam === activeTab) return;
    const next = new URLSearchParams(searchParams);
    next.set("tab", activeTab);
    setSearchParams(next, { replace: true });
  }, [activeTab, tabParam, searchParams, setSearchParams]);

  const setActiveTab = useCallback((value: string) => {
    if (!validTabs.includes(value)) return;
    const next = new URLSearchParams(window.location.search);
    if (next.get("tab") === value) return;
    next.set("tab", value);
    setSearchParams(next);
  }, [setSearchParams, validTabsKey]);

  return [activeTab, setActiveTab] as const;
}
