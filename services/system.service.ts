import { AuthDispatcher } from "@/context/AuthContext";
import {
  ADMIN_AI_ENDPOINT,
  ADMIN_ESTABLISHMENT_AI_ENDPOINT,
} from "@/constants/api";
import { toApiError } from "@/lib/apiError";
import {
  AiStatus,
  EstablishmentAiResponse,
  UpdateAiRequest,
} from "@/types/system";

/** Both AI switches. Admin and superadmin. */
export const getAiStatusAction = async (dispatcher: AuthDispatcher) => {
  const res = await dispatcher<undefined, AiStatus>(ADMIN_AI_ENDPOINT);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as AiStatus;
};

/**
 * Turns the platform-wide AI switch on or off and returns both switches as
 * they are now. Superadmin only: an admin gets a 403.
 */
export const setPlatformAiAction = async (
  dispatcher: AuthDispatcher,
  enabled: boolean,
) => {
  const res = await dispatcher<UpdateAiRequest, AiStatus>(ADMIN_AI_ENDPOINT, {
    method: "PUT",
    body: { enabled },
  });

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as AiStatus;
};

/** Turns one establishment's AI switch on or off. Admin and superadmin. */
export const setEstablishmentAiAction = async (
  dispatcher: AuthDispatcher,
  establishmentId: string,
  enabled: boolean,
) => {
  const res = await dispatcher<UpdateAiRequest, EstablishmentAiResponse>(
    ADMIN_ESTABLISHMENT_AI_ENDPOINT(establishmentId),
    { method: "PUT", body: { enabled } },
  );

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as EstablishmentAiResponse;
};
