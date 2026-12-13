import { useCallback } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { getStorageUsageAction } from "@/services/system.service";
import { StorageUsage } from "@/types/system";
import { ADMIN_STORAGE_ENDPOINT } from "@/constants/api";
import { SYSTEM_STORAGE } from "@/constants/system";
import { ApiError, ERROR_TYPES } from "@/lib/apiError";
import { getErrorMessage } from "@/lib/errorMessages";
import { SWR_CONFIG } from "@/lib/swr";

/**
 * Receipt photos in the bucket (`GET /admin/storage`). `unavailable` is the
 * bucket not answering (503 `storage/unavailable`): a state to show as "try
 * again later", not a failure of the screen. Call `refetch` after a cleanup.
 */
export function useStorageUsage() {
  const { makeAuthorizedRequest } = useAuth();
  const { data, error, isLoading, mutate } = useSWR<StorageUsage, unknown>(
    ADMIN_STORAGE_ENDPOINT,
    () => getStorageUsageAction(makeAuthorizedRequest),
    { ...SWR_CONFIG, shouldRetryOnError: false },
  );

  // Not `mutate` itself: as an `onClick` it would receive the click event as data.
  const refetch = useCallback(() => {
    void mutate();
  }, [mutate]);

  // A failed refresh keeps the figures already on screen.
  const failure = data ? undefined : error;
  const unavailable =
    failure instanceof ApiError &&
    failure.type === ERROR_TYPES.STORAGE_UNAVAILABLE;

  return {
    usage: data ?? null,
    isLoading,
    unavailable,
    error:
      failure && !unavailable
        ? getErrorMessage(failure, { fallback: SYSTEM_STORAGE.loadError })
        : null,
    refetch,
  };
}
