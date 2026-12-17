import { useCallback, useEffect, useRef } from "react";
import { useLocation, useSearchParams } from "@/lib/router-compat";

/** Keep a page's active tab in the URL while preserving unrelated parameters. */
export function useSyncedTab(defaultTab: string, validTabs: readonly string[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  // The page that owns these tabs. While navigating away the URL already points at the
  // next page, and writing the tab then would leak ?tab= onto it.
  const { pathname } = useLocation();
  const ownPath = useRef(pathname);
  const tabParam = searchParams.get("tab");
  const validTabsKey = validTabs.join("|");
  const activeTab = tabParam && validTabs.includes(tabParam) ? tabParam : defaultTab;

  useEffect(() => {
    if (pathname !== ownPath.current) return;
    if (tabParam === activeTab) return;
    const next = new URLSearchParams(searchParams);
    next.set("tab", activeTab);
    setSearchParams(next, { replace: true });
  }, [activeTab, tabParam, searchParams, setSearchParams, pathname]);

  const setActiveTab = useCallback((value: string) => {
    if (!validTabs.includes(value)) return;
    const next = new URLSearchParams(window.location.search);
    if (next.get("tab") === value) return;
    next.set("tab", value);
    setSearchParams(next);
  }, [setSearchParams, validTabsKey]);

  return [activeTab, setActiveTab] as const;
}
