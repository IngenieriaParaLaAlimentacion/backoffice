import { useCallback } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import {
  getAiStatusAction,
  setEstablishmentAiAction,
  setPlatformAiAction,
} from "@/services/system.service";
import { AiDisabledEstablishment, AiStatus } from "@/types/system";
import { ADMIN_AI_ENDPOINT } from "@/constants/api";
import { SYSTEM_AI } from "@/constants/system";
import { getErrorMessage } from "@/lib/errorMessages";
import { SWR_CONFIG } from "@/lib/swr";

/** The disabled list with `establishment` added or removed, kept by name. */
function withEstablishment(
  status: AiStatus,
  establishment: AiDisabledEstablishment,
  enabled: boolean,
): AiStatus {
  const others = status.disabled_establishments.filter(
    ({ id }) => id !== establishment.id,
  );
  const disabled = enabled
    ? others
    : [...others, establishment].sort((a, b) =>
        a.name.localeCompare(b.name, "es"),
      );
  return { ...status, disabled_establishments: disabled };
}

/**
 * Both AI switches (`GET /admin/ai`) and the calls that flip them. The setters
 * throw the `ApiError` so the control that called them can show it; on success
 * they write the new state into the cache without fetching it again.
 */
export function useAiSwitches() {
  const { makeAuthorizedRequest } = useAuth();
  const { data, error, isLoading, mutate } = useSWR<AiStatus, unknown>(
    ADMIN_AI_ENDPOINT,
    () => getAiStatusAction(makeAuthorizedRequest),
    // The section offers its own "Reintentar"; retrying a 403 by itself is noise.
    { ...SWR_CONFIG, shouldRetryOnError: false },
  );

  const setPlatform = useCallback(
    async (enabled: boolean) => {
      const next = await setPlatformAiAction(makeAuthorizedRequest, enabled);
      await mutate(next, { revalidate: false });
    },
    [makeAuthorizedRequest, mutate],
  );

  // The response only echoes the establishment, so the list is updated here
  // with the name the caller already has.
  const setEstablishment = useCallback(
    async (establishment: AiDisabledEstablishment, enabled: boolean) => {
      await setEstablishmentAiAction(
        makeAuthorizedRequest,
        establishment.id,
        enabled,
      );
      await mutate(
        (current) =>
          current && withEstablishment(current, establishment, enabled),
        { revalidate: false },
      );
    },
    [makeAuthorizedRequest, mutate],
  );

  // Not `mutate` itself: as an `onClick` it would receive the click event as data.
  const refetch = useCallback(() => {
    void mutate();
  }, [mutate]);

  return {
    status: data ?? null,
    isLoading,
    // A failed refresh keeps the state already on screen.
    error:
      error && !data
        ? getErrorMessage(error, { fallback: SYSTEM_AI.loadError })
        : null,
    refetch,
    setPlatform,
    setEstablishment,
  };
}
