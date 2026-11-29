import { http, HttpResponse, PathParams } from "msw";
import { baseHandler, HandlerOptions } from "@/mocks/handlers/base";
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
import {
  AiEstablishmentUsage,
  AiFeatureUsage,
  AiKeyStatus,
  AiStatus,
  AiUsageResponse,
  AiUsageTotals,
  EstablishmentAiResponse,
  MailStatus,
  StorageCleanupFilters,
  StorageCleanupPreview,
  StorageCleanupResult,
  StoragePhotos,
  StorageUsage,
  UpdateAiRequest,
} from "@/types/system";
import {
  AI_USAGE_RECORDS,
  AiUsageRecord,
  DEFAULT_AI_KEY_STATUS,
  DEFAULT_AI_STATUS,
  DEFAULT_MAIL_STATUS,
  DEFAULT_STORAGE_USAGE,
} from "@/mocks/fixtures/system";
import { argentineToday } from "@/lib/format";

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

/** Sums records into totals, with the cost as the decimal string the API sends. */
function totalsOf(records: AiUsageRecord[]): AiUsageTotals {
  const micros = records.reduce((sum, r) => sum + r.costMicros, 0);
  return {
    calls: records.reduce((sum, r) => sum + r.calls, 0),
    prompt_tokens: records.reduce((sum, r) => sum + r.prompt_tokens, 0),
    completion_tokens: records.reduce((sum, r) => sum + r.completion_tokens, 0),
    cost: micros === 0 ? "0" : (micros / 1_000_000).toFixed(6),
  };
}

/** Groups records by `keyOf`, costliest group first. */
function groupBy<T>(
  records: AiUsageRecord[],
  keyOf: (record: AiUsageRecord) => string,
  build: (first: AiUsageRecord, totals: AiUsageTotals) => T & AiUsageTotals,
) {
  const groups = new Map<string, AiUsageRecord[]>();
  for (const record of records)
    groups.set(keyOf(record), [...(groups.get(keyOf(record)) ?? []), record]);
  return [...groups.values()]
    .map((group) => build(group[0], totalsOf(group)))
    .sort((a, b) => Number(b.cost) - Number(a.cost));
}

/**
 * Aggregates `records` the way the backend does, honouring the feature and
 * establishment filters. Dates are only echoed: the fixture has no days. With
 * none sent, the period is the current month up to today.
 */
export function makeGetAiUsageHandler(
  options?: HandlerOptions<AiUsageResponse> & { records?: AiUsageRecord[] },
) {
  if (options?.status && options.status !== 200)
    return baseHandler(ADMIN_AI_USAGE_ENDPOINT, { ...options, method: "get" });
  return http.get(
    ADMIN_AI_USAGE_ENDPOINT,
    async ({ request }) => {
      await options?.onRequest?.(request.clone());
      const query = new URL(request.url).searchParams;
      const today = argentineToday();
      const feature = query.get("feature");
      const establishmentId = query.get("establishment_id");
      const records = (options?.records ?? AI_USAGE_RECORDS).filter(
        (r) =>
          (!feature || r.feature === feature) &&
          (!establishmentId || r.establishment_id === establishmentId),
      );
      return HttpResponse.json<AiUsageResponse>({
        date_from: query.get("date_from") ?? `${today.slice(0, 8)}01`,
        date_to: query.get("date_to") ?? today,
        ...totalsOf(records),
        by_feature: groupBy<Omit<AiFeatureUsage, keyof AiUsageTotals>>(
          records,
          (r) => r.feature,
          (r, totals) => ({ feature: r.feature, ...totals }),
        ),
        by_establishment: groupBy<
          Omit<AiEstablishmentUsage, keyof AiUsageTotals>
        >(
          records,
          (r) => r.establishment_id ?? "deleted",
          (r, totals) => ({
            establishment_id: r.establishment_id,
            name: r.name,
            ...totals,
          }),
        ),
        ...options?.data,
      });
    },
    { once: options?.once },
  );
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

/**
 * What the filters match in the fixture: an establishment's row, or every
 * photo; `uploaded_before` keeps half of it (the fixture has no dates).
 */
function matchingPhotos(filters: StorageCleanupFilters): StoragePhotos {
  const base = filters.establishment_id
    ? (DEFAULT_STORAGE_USAGE.by_establishment.find(
        (row) => row.establishment_id === filters.establishment_id,
      ) ?? { photos: 0, bytes: 0 })
    : DEFAULT_STORAGE_USAGE;
  return filters.uploaded_before
    ? { photos: Math.floor(base.photos / 2), bytes: Math.floor(base.bytes / 2) }
    : { photos: base.photos, bytes: base.bytes };
}

export function makeStorageCleanupPreviewHandler(
  options?: HandlerOptions<StorageCleanupPreview>,
) {
  if (options?.status && options.status !== 200)
    return baseHandler(ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT, {
      ...options,
      method: "get",
    });
  return http.get(
    ADMIN_STORAGE_CLEANUP_PREVIEW_ENDPOINT,
    async ({ request }) => {
      await options?.onRequest?.(request.clone());
      const query = new URL(request.url).searchParams;
      return HttpResponse.json<StorageCleanupPreview>({
        ...matchingPhotos({
          uploaded_before: query.get("uploaded_before") ?? undefined,
          establishment_id: query.get("establishment_id") ?? undefined,
        }),
        ...options?.data,
      });
    },
    { once: options?.once },
  );
}

/** Deletes nothing: answers with what the filters match, `failed` 0 by default. */
export function makeStorageCleanupHandler(
  options?: HandlerOptions<StorageCleanupResult>,
) {
  if (options?.status && options.status !== 200)
    return baseHandler(ADMIN_STORAGE_CLEANUP_ENDPOINT, {
      ...options,
      method: "post",
    });
  return http.post(
    ADMIN_STORAGE_CLEANUP_ENDPOINT,
    async ({ request }) => {
      await options?.onRequest?.(request.clone());
      const filters = (await request.json()) as StorageCleanupFilters;
      return HttpResponse.json<StorageCleanupResult>({
        ...matchingPhotos(filters),
        failed: 0,
        ...options?.data,
      });
    },
    { once: options?.once },
  );
}

export function makeGetMailStatusHandler(options?: HandlerOptions<MailStatus>) {
  return baseHandler(ADMIN_MAIL_ENDPOINT, {
    ...options,
    method: "get",
    data: { ...DEFAULT_MAIL_STATUS, ...options?.data },
  });
}
