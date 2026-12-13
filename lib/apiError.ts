import { ErrorResponse } from "@/lib/types";

/**
 * Error that preserves the RFC 7807 members the backend sends.
 *
 * `type` is the backend's contract; `title` and `detail` are explicitly not —
 * they are English prose that may be reworded at any time. Never render
 * `message` to the user: map `type` to Spanish copy via `getErrorMessage`
 * (`lib/errorMessages.ts`).
 */
export class ApiError extends Error {
  status: number;
  type?: string;
  /** Extension members, e.g. `user_id` on `admin/invite-already-pending`. */
  extensions: Record<string, unknown>;

  constructor(
    message: string,
    status: number,
    type?: string,
    extensions: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.type = type;
    this.extensions = extensions;
  }
}

const CANONICAL_MEMBERS = ["type", "title", "status", "detail", "instance"];

export function toApiError(
  data: unknown,
  status: number,
  headers?: Headers,
): ApiError {
  const body = (data ?? {}) as Partial<ErrorResponse> & Record<string, unknown>;
  // Everything outside the five canonical members is an RFC 7807 extension.
  const extensions = Object.fromEntries(
    Object.entries(body).filter(([key]) => !CANONICAL_MEMBERS.includes(key)),
  );
  // The backend repeats `retry_after` in the `Retry-After` header; the body
  // wins, the header covers a response whose body could not be read.
  const headerRetryAfter = Number(headers?.get("retry-after"));
  if (extensions.retry_after === undefined && headerRetryAfter > 0)
    extensions.retry_after = headerRetryAfter;
  return new ApiError(body.detail ?? "", status, body.type, extensions);
}

/** Seconds to wait before retrying, when the backend says so. */
export function getRetryAfterSeconds(error: ApiError): number | null {
  const value = error.extensions.retry_after;
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}

/**
 * The `type` slugs this app branches on, mirroring the backend's generated
 * catalog (`docs/errors.json` in the backend repo). That catalog is
 * additive-only, so a slug here stays valid; new ones can be added.
 */
export const ERROR_TYPES = {
  INVALID_CREDENTIALS: "/errors/invalid-credentials",
  ACCOUNT_PENDING_VALIDATION: "/errors/account-pending-validation",
  ROLE_NOT_ALLOWED: "/errors/role-not-allowed",
  /** The account was blocked by an admin: on login and on any request. */
  USER_BLOCKED: "/errors/user-blocked",
  MISSING_TOKEN: "/errors/auth/missing-token",
  UNAUTHORIZED: "/errors/unauthorized",
  INVALID_REFRESH_TOKEN: "/errors/auth/invalid-refresh-token",

  // The same confirm endpoint backs the recovery and the invitation flow.
  INVALID_RECOVERY_TOKEN: "/errors/auth/invalid-recovery-token",
  RECOVERY_TOKEN_USED: "/errors/auth/recovery-token-used",
  RECOVERY_TOKEN_EXPIRED: "/errors/auth/recovery-token-expired",
  INVALID_VERIFICATION_TOKEN: "/errors/auth/invalid-verification-token",
  VERIFICATION_TOKEN_USED: "/errors/auth/verification-token-used",
  VERIFICATION_TOKEN_EXPIRED: "/errors/auth/verification-token-expired",

  INVITE_ALREADY_PENDING: "/errors/admin/invite-already-pending",
  USER_ALREADY_EXISTS: "/errors/user-already-exists",
  USER_IS_NOT_PENDING: "/errors/user-is-not-pending",
  USER_IS_NOT_ACTIVE: "/errors/user-is-not-active",
  USER_NOT_FOUND: "/errors/user-not-found",
  EMAIL_DELIVERY_FAILED: "/errors/email-delivery-failed",

  SURVEY_LOCKED: "/errors/survey-locked",
  INVALID_SURVEY_STRUCTURE: "/errors/invalid-survey-structure",

  INVALID_AGE_RANGE: "/errors/invalid-age-range",
  INVALID_DATE_RANGE: "/errors/invalid-date-range",
  FILTER_NOT_APPLICABLE: "/errors/filter-not-applicable",

  /** Also answered for a movement that belongs to another comedor — the
   *  backend hides that distinction on purpose, so this is never a 403. */
  FOOD_MOVEMENT_NOT_FOUND: "/errors/food-movement-not-found",
  INSUFFICIENT_STOCK: "/errors/insufficient-stock",
  UNCONVERTIBLE_QUANTITY: "/errors/unconvertible-quantity",
  /** The address (its `place_id`) already belongs to another establishment. */
  ESTABLISHMENT_ALREADY_EXISTS: "/errors/establishment-already-exists",
  CONCURRENT_UPDATE: "/errors/concurrent-update",

  AI_QUOTA_EXHAUSTED: "/errors/ai/quota-exhausted",
  /** The AI provider didn't answer, or its key is not configured (503). */
  AI_UNAVAILABLE: "/errors/ai/unavailable",
  /** The storage bucket can't be reached (503). */
  STORAGE_UNAVAILABLE: "/errors/storage/unavailable",
  /** The mail server was checked while email is off in the backend config (409). */
  MAIL_DISABLED: "/errors/mail/disabled",
  RATE_LIMITED: "/errors/rate-limited",
  NUTRITION_REPORT_MONTH_NOT_OVER: "/errors/nutrition/report-month-not-over",
  NUTRITION_REPORT_NOT_FOUND: "/errors/nutrition/report-not-found",
  /** A PDF was asked for while the report's AI text is missing. */
  NUTRITION_REPORT_SUMMARY_UNAVAILABLE:
    "/errors/nutrition/report-summary-unavailable",
  /** None of the foods received in the month converts to grams. */
  NUTRITION_REPORT_CONVERSION_UNAVAILABLE:
    "/errors/nutrition/report-conversion-unavailable",
  NUTRITION_REPORT_GENERATION_TIMEOUT:
    "/errors/nutrition/report-generation-timeout",

  VALIDATION_FAILED: "/errors/validation-failed",
  INTERNAL_ERROR: "/errors/internal-error",
} as const;
