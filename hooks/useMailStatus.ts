import { useCallback, useState } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import {
  checkMailServerAction,
  getMailStatusAction,
} from "@/services/system.service";
import { MailCheck, MailStatus } from "@/types/system";
import { ADMIN_MAIL_ENDPOINT } from "@/constants/api";
import { SYSTEM_MAIL } from "@/constants/system";
import { ApiError, ERROR_TYPES } from "@/lib/apiError";
import { getErrorMessage } from "@/lib/errorMessages";
import { SWR_CONFIG } from "@/lib/swr";

/**
 * Email delivery (`GET /admin/mail`, fast: it never contacts the mail server)
 * and the live check of the server (`POST /admin/mail/check`, up to ~10 s).
 *
 * The check runs only on `check` ("Verificar conexión"), never on open nor
 * polled: each one logs in to the mail provider, and repeated logins with bad
 * credentials can get the account blocked. Its result lives only while the
 * screen is open.
 */
export function useMailStatus() {
  const { makeAuthorizedRequest } = useAuth();
  const { data, error, isLoading, mutate } = useSWR<MailStatus, unknown>(
    ADMIN_MAIL_ENDPOINT,
    () => getMailStatusAction(makeAuthorizedRequest),
    // The section offers its own "Reintentar"; retrying a 403 by itself is noise.
    { ...SWR_CONFIG, shouldRetryOnError: false },
  );

  const [lastCheck, setLastCheck] = useState<MailCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const check = useCallback(async () => {
    setChecking(true);
    setCheckError(null);
    try {
      setLastCheck(await checkMailServerAction(makeAuthorizedRequest));
      // The last deliveries may have changed since the screen opened.
      void mutate();
    } catch (err) {
      // An earlier result is no longer the current state.
      setLastCheck(null);
      if (err instanceof ApiError && err.type === ERROR_TYPES.MAIL_DISABLED) {
        // Turned off in the config since the screen loaded: show it as off,
        // which explains itself and hides the check.
        void mutate((current) => current && { ...current, enabled: false }, {
          revalidate: true,
        });
      } else {
        setCheckError(
          getErrorMessage(err, { fallback: SYSTEM_MAIL.checkError }),
        );
      }
    } finally {
      setChecking(false);
    }
  }, [makeAuthorizedRequest, mutate]);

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
        ? getErrorMessage(error, { fallback: SYSTEM_MAIL.loadError })
        : null,
    refetch,
    lastCheck,
    checking,
    checkError,
    check,
  };
}
