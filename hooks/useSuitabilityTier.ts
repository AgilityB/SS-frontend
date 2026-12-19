"use client";

import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchSuitabilityAssessment,
  submitSuitabilityAssessment,
} from "@/lib/api/suitability";
import {
  isAssessmentExpired,
  type Answers,
  type SuitabilityAssessment,
} from "@/lib/suitability";

export const SUITABILITY_QUERY_KEY = ["suitability"] as const;

/**
 * Investor suitability tier, read from the account API (#828).
 *
 * The scored result lives on the server so it follows the account and cannot
 * be edited in the browser. `expired` is true once the assessment passes its
 * expiry, which blocks investment until the questionnaire is retaken.
 */
export function useSuitabilityTier() {
  const queryClient = useQueryClient();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const query = useQuery<SuitabilityAssessment | null>({
    queryKey: SUITABILITY_QUERY_KEY,
    queryFn: fetchSuitabilityAssessment,
    staleTime: 60_000,
  });

  const assessment = query.data ?? null;
  const expired = isAssessmentExpired(assessment);

  const mutation = useMutation({
    mutationFn: submitSuitabilityAssessment,
    onSuccess: (result) => {
      setSubmitError(null);
      queryClient.setQueryData(SUITABILITY_QUERY_KEY, result);
    },
    onError: () => {
      setSubmitError("Could not save your risk profile. Try again.");
    },
  });

  const submitAssessment = useCallback(
    (answers: Answers) => mutation.mutateAsync(answers),
    [mutation],
  );

  return {
    /** Server-scored tier, or null before the first assessment. */
    tier: assessment?.tier ?? null,
    assessment,
    expired,
    isLoading: query.isLoading,
    submitAssessment,
    isSubmitting: mutation.isPending,
    submitError,
  };
}
