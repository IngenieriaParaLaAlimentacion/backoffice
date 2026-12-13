import { useCallback } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { getAiKeyAction } from "@/services/system.service";
import { AiKeyStatus } from "@/types/system";
import { ADMIN_AI_KEY_ENDPOINT } from "@/constants/api";
import { SYSTEM_AI_KEY } from "@/constants/system";
import { ApiError, ERROR_TYPES } from "@/lib/apiError";
import { getErrorMessage } from "@/lib/errorMessages";
import { SWR_CONFIG } from "@/lib/swr";

/**
 * The OpenRouter key's spending and limit. Every request makes the backend ask
 * OpenRouter, so it is fetched once when the screen opens (and reused within
 * the cache window), never polled.
 *
 * `unavailable` is the provider not answering (503 `ai/unavailable`): a state
 * of the provider to show as such, not a failure of the screen.
 */
export function useAiKey() {
  const { makeAuthorizedRequest } = useAuth();
  const { data, error, isLoading, mutate } = useSWR<AiKeyStatus, unknown>(
    ADMIN_AI_KEY_ENDPOINT,
    () => getAiKeyAction(makeAuthorizedRequest),
    { ...SWR_CONFIG, shouldRetryOnError: false },
  );

  const refetch = useCallback(() => {
    void mutate();
  }, [mutate]);

  const unavailable =
    error instanceof ApiError && error.type === ERROR_TYPES.AI_UNAVAILABLE;

  return {
    key: data ?? null,
    isLoading,
    unavailable,
    error:
      error && !unavailable
        ? getErrorMessage(error, { fallback: SYSTEM_AI_KEY.loadError })
        : null,
    refetch,
  };
}
