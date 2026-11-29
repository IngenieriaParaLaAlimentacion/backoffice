import { useCallback } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { getMailStatusAction } from "@/services/system.service";
import { MailStatus } from "@/types/system";
import { ADMIN_MAIL_ENDPOINT } from "@/constants/api";
import { SYSTEM_MAIL } from "@/constants/system";
import { getErrorMessage } from "@/lib/errorMessages";
import { SWR_CONFIG } from "@/lib/swr";

/**
 * Email delivery status (`GET /admin/mail`). Each request makes the backend
 * log in to the mail server, which can take ~10 s, so it is checked when the
 * screen opens and again only on `recheck` ("Verificar ahora"), never polled.
 *
 * `checking` covers a re-check too, while the previous result stays on screen.
 */
export function useMailStatus() {
  const { makeAuthorizedRequest } = useAuth();
  const { data, error, isLoading, isValidating, mutate } = useSWR<
    MailStatus,
    unknown
  >(ADMIN_MAIL_ENDPOINT, () => getMailStatusAction(makeAuthorizedRequest), {
    ...SWR_CONFIG,
    shouldRetryOnError: false,
  });

  // Not `mutate` itself: as an `onClick` it would receive the click event as data.
  const recheck = useCallback(() => {
    void mutate();
  }, [mutate]);

  return {
    status: data ?? null,
    isLoading,
    checking: isValidating,
    // Shown even over an earlier result: that one is no longer a fresh check.
    error: error
      ? getErrorMessage(error, { fallback: SYSTEM_MAIL.loadError })
      : null,
    recheck,
  };
}
