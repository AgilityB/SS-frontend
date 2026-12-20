"use client";

import { useQuery, type UseQueryOptions, type UseQueryResult } from "@tanstack/react-query";

export interface UsePollingOptions<T> extends Omit<UseQueryOptions<T>, "queryKey" | "queryFn" | "refetchInterval"> {
  intervalMs?: number;
  backoffMultiplier?: number;
  maxIntervalMs?: number;
}

/**
 * Shared server-data polling built on React Query. Pauses while the tab is
 * hidden and backs off after errors.
 */
export function usePolling<T>(
  queryKey: unknown[],
  queryFn: () => Promise<T>,
  options: UsePollingOptions<T> = {}
): UseQueryResult<T, Error> {
  const {
    intervalMs = 30000,
    backoffMultiplier = 2,
    maxIntervalMs = 300000,
    ...rest
  } = options;

  return useQuery<T, Error>({
    queryKey,
    queryFn,
    ...rest,
    refetchInterval: (query) => {
      if (typeof document !== "undefined" && document.hidden) return false;
      if (query.state.status === "error") {
        const failures = query.state.fetchFailureCount || 1;
        return Math.min(intervalMs * Math.pow(backoffMultiplier, failures), maxIntervalMs);
      }
      return intervalMs;
    },
    refetchIntervalInBackground: false,
  });
}

export default usePolling;
