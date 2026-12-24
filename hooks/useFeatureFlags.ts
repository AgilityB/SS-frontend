"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { requestJson } from "@/lib/api/request";

export type FlagEnvironment = "development" | "staging" | "production";

export interface FeatureFlagAuditEntry {
  id: string;
  author: string;
  note: string;
  action: "created" | "updated" | "killed";
  timestamp: string;
  summary?: string;
}

export interface FeatureFlag {
  key: string;
  name: string;
  description?: string;
  enabled: boolean;
  environment: FlagEnvironment;
  percentage: number;
  allowlist: string[];
  updatedAt: string;
  updatedBy: string;
  history: FeatureFlagAuditEntry[];
}

export interface UpdateFeatureFlagInput {
  key: string;
  name: string;
  description?: string;
  enabled: boolean;
  environment: FlagEnvironment;
  percentage: number;
  allowlist: string[];
  note: string;
  author?: string;
}

export interface KillFeatureFlagInput {
  key: string;
  note?: string;
  author?: string;
}

export const FEATURE_FLAGS_QUERY_KEY = ["admin", "feature-flags"] as const;

export function useFeatureFlags() {
  const { jwt, address } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery<FeatureFlag[]>({
    queryKey: FEATURE_FLAGS_QUERY_KEY,
    queryFn: ({ signal }) =>
      requestJson<FeatureFlag[]>("/admin/flags", {
        token: jwt ?? undefined,
        signal,
        errorMessage: "Failed to load feature flags",
      }),
    enabled: Boolean(jwt),
  });

  const updateMutation = useMutation<FeatureFlag, Error, UpdateFeatureFlagInput>({
    mutationFn: (input) =>
      requestJson<FeatureFlag>(`/admin/flags/${encodeURIComponent(input.key)}`, {
        method: "PUT",
        token: jwt ?? undefined,
        json: {
          ...input,
          author: input.author || address || "admin",
        },
        errorMessage: "Failed to save feature flag",
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData<FeatureFlag[]>(FEATURE_FLAGS_QUERY_KEY, (prev) => {
        if (!prev) return [updated];
        const exists = prev.some((f) => f.key === updated.key);
        return exists
          ? prev.map((f) => (f.key === updated.key ? updated : f))
          : [updated, ...prev];
      });
    },
  });

  const killMutation = useMutation<FeatureFlag, Error, KillFeatureFlagInput>({
    mutationFn: ({ key, note, author }) =>
      requestJson<FeatureFlag>(`/admin/flags/${encodeURIComponent(key)}/kill`, {
        method: "POST",
        token: jwt ?? undefined,
        json: {
          note: note?.trim() || "Emergency kill switch activated",
          author: author || address || "admin",
        },
        errorMessage: "Failed to disable feature flag",
      }),
    onSuccess: (killed) => {
      queryClient.setQueryData<FeatureFlag[]>(FEATURE_FLAGS_QUERY_KEY, (prev) =>
        prev ? prev.map((f) => (f.key === killed.key ? killed : f)) : [killed],
      );
    },
  });

  return {
    flags: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    updateFlag: updateMutation.mutate,
    updateFlagAsync: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    updateError: updateMutation.error,
    killFlag: killMutation.mutate,
    killFlagAsync: killMutation.mutateAsync,
    isKilling: killMutation.isPending,
    killError: killMutation.error,
  };
}
