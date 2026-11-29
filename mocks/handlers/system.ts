import { http, HttpResponse, PathParams } from "msw";
import { baseHandler, HandlerOptions } from "@/mocks/handlers/base";
import {
  ADMIN_AI_ENDPOINT,
  ADMIN_ESTABLISHMENT_AI_ENDPOINT,
} from "@/constants/api";
import {
  AiStatus,
  EstablishmentAiResponse,
  UpdateAiRequest,
} from "@/types/system";
import { DEFAULT_AI_STATUS } from "@/mocks/fixtures/system";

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
