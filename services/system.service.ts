import { AuthDispatcher } from "@/context/AuthContext";
import {
  ADMIN_AI_ENDPOINT,
  ADMIN_AI_KEY_ENDPOINT,
  ADMIN_AI_USAGE_ENDPOINT,
  ADMIN_ESTABLISHMENT_AI_ENDPOINT,
  ADMIN_MAIL_CHECK_ENDPOINT,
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
  MailCheck,
  MailStatus,
  StorageCleanupFilters,
  StorageCleanupPreview,
  StorageCleanupRequest,
  StorageCleanupResult,
  StorageCleanupTarget,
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
 * Spending of the OpenRouter key. The backend asks OpenRouter on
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

/** Only the filters given, so an empty select or date is never sent. */
const definedFilters = (filters: StorageCleanupFilters) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, value]) => Boolean(value)),
  ) as StorageCleanupFilters;

/**
 * What a cleanup of `target` would delete. Deletes nothing. `"all"` previews
 * every photo: the preview takes no flag for it, just no filters.
 */
export const previewStorageCleanupAction = async (
  dispatcher: AuthDispatcher,
  target: StorageCleanupTarget,
) => {
  const query = new URLSearchParams(
    target === "all" ? {} : definedFilters(target),
  );
  const path = query.size
    ? `${ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT}?${query.toString()}`
    : ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT;

  const res = await dispatcher<undefined, StorageCleanupPreview>(path);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as StorageCleanupPreview;
};

/**
 * Deletes the photos `target` covers, irreversibly; their intakes stay,
 * without the photo. Every photo needs `"all"`, sent as `all: true`: filters
 * that end up empty are a 422, never "everything".
 */
export const cleanupStorageAction = async (
  dispatcher: AuthDispatcher,
  target: StorageCleanupTarget,
) => {
  const res = await dispatcher<StorageCleanupRequest, StorageCleanupResult>(
    ADMIN_STORAGE_CLEANUP_ENDPOINT,
    {
      method: "POST",
      body: target === "all" ? { all: true } : definedFilters(target),
    },
  );

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as StorageCleanupResult;
};

/** Email delivery: on or off, and the last deliveries. Fast: never contacts the mail server. */
export const getMailStatusAction = async (dispatcher: AuthDispatcher) => {
  const res = await dispatcher<undefined, MailStatus>(ADMIN_MAIL_ENDPOINT);

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as MailStatus;
};

/**
 * Connects and logs in to the mail server, sending nothing; up to ~10 s. An
 * unreachable server is a 200 with `reachable` false; email turned off in the
 * backend config is a 409 `mail/disabled`.
 */
export const checkMailServerAction = async (dispatcher: AuthDispatcher) => {
  const res = await dispatcher<undefined, MailCheck>(
    ADMIN_MAIL_CHECK_ENDPOINT,
    { method: "POST" },
  );

  if (!res.ok) throw toApiError(res.data, res.status);

  return res.data as MailCheck;
};
