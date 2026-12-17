import { Dispatch, SetStateAction, useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

const STALE_TIME = 60_000;

/** Shared server-data cache with first-load-only pending state. */
export function useCachedData<T>(
  queryKey: readonly unknown[],
  queryFn: () => Promise<T>,
  enabled: boolean,
  onError?: ((error: Error) => void) | undefined,
) {
  const queryClient = useQueryClient();
  const query = useQuery<T, Error>({
    queryKey,
    queryFn,
    enabled,
    staleTime: STALE_TIME,
    gcTime: 30 * 60_000,
  });

  useEffect(() => {
    if (query.error) onError?.(query.error);
  }, [query.error]);

  const queryKeyString = JSON.stringify(queryKey);
  const setData: Dispatch<SetStateAction<T>> = useCallback((update) => {
    queryClient.setQueryData<T>(queryKey, (previous) => (
      typeof update === "function"
        ? (update as (previous: T) => T)((previous === undefined ? [] : previous) as T)
        : update
    ));
  }, [queryClient, queryKeyString]);

  const refetch = useCallback(async () => {
    if (enabled) await query.refetch();
  }, [enabled, query.refetch]);

  return {
    data: query.data,
    isLoaded: !enabled || !query.isLoading,
    isLoading: query.isLoading,
    error: query.error,
    setData,
    refetch,
  };
}
