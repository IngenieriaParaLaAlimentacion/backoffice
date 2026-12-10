import { http, HttpResponse, PathParams } from "msw";
import { baseHandler, HandlerOptions } from "@/mocks/handlers/base";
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
import {
  AiKeyStatus,
  AiStatus,
  AiUsageResponse,
  EstablishmentAiResponse,
  MailCheck,
  MailStatus,
  StorageCleanupPreview,
  StorageCleanupResult,
  StorageUsage,
  UpdateAiRequest,
} from "@/types/system";
import {
  DEFAULT_AI_KEY_STATUS,
  DEFAULT_AI_STATUS,
  DEFAULT_AI_USAGE,
  DEFAULT_MAIL_CHECK,
  DEFAULT_MAIL_STATUS,
  DEFAULT_STORAGE_CLEANUP,
  DEFAULT_STORAGE_USAGE,
} from "@/mocks/fixtures/system";

export function makeGetAiStatusHandler(options?: HandlerOptions<AiStatus>) {
  return baseHandler(ADMIN_AI_ENDPOINT, {
    ...options,
    method: "get",
    data: { ...DEFAULT_AI_STATUS, ...options?.data },
  });
}

/** Answers with both switches, the platform one set as the body asked. */
export function makeSetPlatformAiHandler(options?: HandlerOptions<AiStatus>) {
  if (options?.status && options.status !== 200)
    return baseHandler(ADMIN_AI_ENDPOINT, { ...options, method: "put" });
  return http.put(
    ADMIN_AI_ENDPOINT,
    async ({ request }) => {
      await options?.onRequest?.(request.clone());
      const { enabled } = (await request.json()) as UpdateAiRequest;
      return HttpResponse.json<AiStatus>({
        ...DEFAULT_AI_STATUS,
        ...options?.data,
        enabled,
      });
    },
    { once: options?.once },
  );
}

/** Echoes the establishment and the state the body asked for. */
export function makeSetEstablishmentAiHandler(
  options?: HandlerOptions<EstablishmentAiResponse>,
) {
  if (options?.status && options.status !== 200)
    return baseHandler(ADMIN_ESTABLISHMENT_AI_ENDPOINT(":id"), {
      ...options,
      method: "put",
    });
  return http.put<PathParams>(
    ADMIN_ESTABLISHMENT_AI_ENDPOINT(":id"),
    async ({ request, params }) => {
      await options?.onRequest?.(request.clone());
      const { enabled } = (await request.json()) as UpdateAiRequest;
      return HttpResponse.json<EstablishmentAiResponse>({
        establishment_id: String(params.id),
        enabled,
      });
    },
    { once: options?.once },
  );
}

export function makeGetAiUsageHandler(
  options?: HandlerOptions<AiUsageResponse>,
) {
  return baseHandler(ADMIN_AI_USAGE_ENDPOINT, {
    ...options,
    method: "get",
    data: { ...DEFAULT_AI_USAGE, ...options?.data },
  });
}

export function makeGetAiKeyHandler(options?: HandlerOptions<AiKeyStatus>) {
  return baseHandler(ADMIN_AI_KEY_ENDPOINT, {
    ...options,
    method: "get",
    data: { ...DEFAULT_AI_KEY_STATUS, ...options?.data },
  });
}

export function makeGetStorageUsageHandler(
  options?: HandlerOptions<StorageUsage>,
) {
  return baseHandler(ADMIN_STORAGE_ENDPOINT, {
    ...options,
    method: "get",
    data: { ...DEFAULT_STORAGE_USAGE, ...options?.data },
  });
}

export function makeStorageCleanupPreviewHandler(
  options?: HandlerOptions<StorageCleanupPreview>,
) {
  return baseHandler(ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT, {
    ...options,
    method: "get",
    data: { ...DEFAULT_STORAGE_CLEANUP, ...options?.data },
  });
}

/** Deletes nothing: answers with the fixture's photos, `failed` 0 by default. */
export function makeStorageCleanupHandler(
  options?: HandlerOptions<StorageCleanupResult>,
) {
  return baseHandler(ADMIN_STORAGE_CLEANUP_ENDPOINT, {
    ...options,
    method: "post",
    data: { ...DEFAULT_STORAGE_CLEANUP, failed: 0, ...options?.data },
  });
}

export function makeGetMailStatusHandler(options?: HandlerOptions<MailStatus>) {
  return baseHandler(ADMIN_MAIL_ENDPOINT, {
    ...options,
    method: "get",
    data: { ...DEFAULT_MAIL_STATUS, ...options?.data },
  });
}

export function makeCheckMailServerHandler(
  options?: HandlerOptions<MailCheck>,
) {
  return baseHandler(ADMIN_MAIL_CHECK_ENDPOINT, {
    ...options,
    method: "post",
    data: { ...DEFAULT_MAIL_CHECK, ...options?.data },
  });
}
