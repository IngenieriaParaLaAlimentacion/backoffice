import { useCallback } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { getAiUsageAction } from "@/services/system.service";
import { AiUsageParams, AiUsageResponse } from "@/types/system";
import { ADMIN_AI_USAGE_ENDPOINT } from "@/constants/api";
import { SYSTEM_AI_USAGE } from "@/constants/system";
import { getErrorMessage } from "@/lib/errorMessages";
import { SWR_CONFIG } from "@/lib/swr";

/**
 * Recorded AI usage for the given filters. Each filter is its own part of the
 * key, so going back to a period already seen shows it without a request.
 */
export function useAiUsage(params: AiUsageParams) {
  const { makeAuthorizedRequest } = useAuth();
  const { date_from, date_to, establishment_id, feature } = params;
  const { data, error, isLoading, mutate } = useSWR<AiUsageResponse, unknown>(
    [ADMIN_AI_USAGE_ENDPOINT, date_from, date_to, establishment_id, feature],
    () =>
      getAiUsageAction(makeAuthorizedRequest, {
        date_from,
        date_to,
        establishment_id,
        feature,
      }),
    { ...SWR_CONFIG, shouldRetryOnError: false },
  );

  // Not `mutate` itself: as an `onClick` it would receive the click event as data.
  const refetch = useCallback(() => {
    void mutate();
  }, [mutate]);

  return {
    usage: data ?? null,
    isLoading,
    error: error
      ? getErrorMessage(error, { fallback: SYSTEM_AI_USAGE.loadError })
      : null,
    refetch,
  };
}
