import { AuthDispatcher } from "@/context/AuthContext";
import {
  ADMIN_AI_ENDPOINT,
  ADMIN_AI_KEY_ENDPOINT,
  ADMIN_AI_USAGE_ENDPOINT,
  ADMIN_ESTABLISHMENT_AI_ENDPOINT,
  ADMIN_MAIL_ENDPOINT,
  ADMIN_STORAGE_CLEANUP_ENDPOINT,
  ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT,
  ADMIN_STORAGE_ENDPOINT,
} from "@/constants/api";
import { toApiError } from "@/lib/apiError";
import {
  AiKeyStatus,
  AiStatus,
  AiUsageParams,
  AiUsageResponse,
  EstablishmentAiResponse,
  MailStatus,
  StorageCleanupFilters,
  StorageCleanupPreview,
  StorageCleanupResult,
  StorageUsage,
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

/** Receipt photos in the bucket, total and by establishment. */
export const getStorageUsageAction = async (dispatcher: AuthDispatcher) => {
  const res = await dispatcher<undefined, StorageUsage>(ADMIN_STORAGE_ENDPOINT);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as StorageUsage;
};

/** Only the filters given: an empty one would mean "every photo". */
const definedFilters = (filters: StorageCleanupFilters) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => Boolean(value)),
  ) as StorageCleanupFilters;

/**
 * What a cleanup with `filters` would delete. Deletes nothing; with no
 * filters it previews deleting every photo.
 */
export const previewStorageCleanupAction = async (
  dispatcher: AuthDispatcher,
  filters: StorageCleanupFilters,
) => {
  const query = new URLSearchParams(definedFilters(filters));
  const path = query.size
    ? `${ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT}?${query.toString()}`
    : ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT;

  const res = await dispatcher<undefined, StorageCleanupPreview>(path);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as StorageCleanupPreview;
};

/**
 * Deletes the photos matching `filters`, irreversibly; their intakes stay,
 * without the photo. With no filters it deletes every photo, which only the
 * superadmin may do (an admin gets a 403).
 */
export const cleanupStorageAction = async (
  dispatcher: AuthDispatcher,
  filters: StorageCleanupFilters,
) => {
  const res = await dispatcher<StorageCleanupFilters, StorageCleanupResult>(
    ADMIN_STORAGE_CLEANUP_ENDPOINT,
    { method: "POST", body: definedFilters(filters) },
  );

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as StorageCleanupResult;
};

/**
 * Email delivery status. When email is enabled the backend connects and logs
 * in to the mail server on every call (sends nothing), so it can take up to
 * ~10 s. An unreachable server is a 200 with `check.reachable` false.
 */
export const getMailStatusAction = async (dispatcher: AuthDispatcher) => {
  const res = await dispatcher<undefined, MailStatus>(ADMIN_MAIL_ENDPOINT);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as MailStatus;
};
