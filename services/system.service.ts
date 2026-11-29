import { AuthDispatcher } from "@/context/AuthContext";
import {
  ADMIN_AI_ENDPOINT,
  ADMIN_AI_KEY_ENDPOINT,
  ADMIN_AI_USAGE_ENDPOINT,
  ADMIN_ESTABLISHMENT_AI_ENDPOINT,
} from "@/constants/api";
import { toApiError } from "@/lib/apiError";
import {
  AiKeyStatus,
  AiStatus,
  AiUsageParams,
  AiUsageResponse,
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

/**
 * Recorded AI calls for a period. Every parameter is optional: without dates
 * the backend uses the current month up to today (Argentine days).
 */
export const getAiUsageAction = async (
  dispatcher: AuthDispatcher,
  params: AiUsageParams = {},
) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value) query.set(key, value);

  const path = query.size
    ? `${ADMIN_AI_USAGE_ENDPOINT}?${query.toString()}`
    : ADMIN_AI_USAGE_ENDPOINT;

  const res = await dispatcher<undefined, AiUsageResponse>(path);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as AiUsageResponse;
};

/**
 * Spending and limit of the OpenRouter key. The backend asks OpenRouter on
 * every call and answers 503 `ai/unavailable` when it can't.
 */
export const getAiKeyAction = async (dispatcher: AuthDispatcher) => {
  const res = await dispatcher<undefined, AiKeyStatus>(ADMIN_AI_KEY_ENDPOINT);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as AiKeyStatus;
};
