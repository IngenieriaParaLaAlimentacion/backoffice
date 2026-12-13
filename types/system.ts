/** An establishment whose AI switch is off, as `GET /admin/ai` lists it. */
export type AiDisabledEstablishment = {
  id: string;
  name: string;
};

/**
 * Both AI switches. AI runs only when the platform-wide one is on *and* the
 * establishment is not listed in `disabled_establishments` (ordered by name).
 * No establishment response carries its own flag: this list is the only source.
 */
export type AiStatus = {
  enabled: boolean;
  disabled_establishments: AiDisabledEstablishment[];
};

export type UpdateAiRequest = {
  enabled: boolean;
};

export type EstablishmentAiResponse = {
  establishment_id: string;
  enabled: boolean;
};

/** The AI features whose calls are recorded and billed. */
export type AiFeature = "receipt" | "recipe" | "report";

/** Totals of a set of AI calls. `cost` is USD as a decimal string. */
export type AiUsageTotals = {
  calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  cost: string;
};

export type AiFeatureUsage = AiUsageTotals & { feature: AiFeature };

/** `establishment_id` and `name` are null for the calls of deleted establishments, grouped together. */
export type AiEstablishmentUsage = AiUsageTotals & {
  establishment_id: string | null;
  name: string | null;
};

/**
 * `GET /admin/ai/usage`. The filters apply to the totals and both breakdowns,
 * which list only what had calls, costliest first. `date_from`/`date_to` are
 * the period actually applied (Argentine days), defaults included.
 */
export type AiUsageResponse = AiUsageTotals & {
  date_from: string;
  date_to: string;
  by_feature: AiFeatureUsage[];
  by_establishment: AiEstablishmentUsage[];
};

export type AiUsageParams = {
  date_from?: string;
  date_to?: string;
  establishment_id?: string;
  feature?: AiFeature;
};

/**
 * `GET /admin/ai/key`, straight from OpenRouter: everything spent with the key
 * (other environments too), bucketed by UTC days. USD decimal strings.
 */
export type AiKeyStatus = {
  usage: string;
  usage_daily: string;
  usage_weekly: string;
  usage_monthly: string;
};

/** Sizes are integers in bytes. */
export type StoragePhotos = {
  photos: number;
  bytes: number;
};

/**
 * One establishment's photos. `name` is null for a deleted establishment
 * (its photos are still there); both are null for photos stored under none.
 */
export type StorageEstablishmentUsage = StoragePhotos & {
  establishment_id: string | null;
  name: string | null;
};

/** `GET /admin/storage`, read from the bucket itself. */
export type StorageUsage = StoragePhotos & {
  /** Size of the storage plan. */
  limit_bytes: number;
  /** Largest first. */
  by_establishment: StorageEstablishmentUsage[];
};

/**
 * Which photos a cleanup deletes: both filters must match. At least one is
 * needed: deleting every photo is asked for explicitly, with `"all"`.
 */
export type StorageCleanupFilters = {
  /** "YYYY-MM-DD": photos uploaded before this Argentine day, exclusive. */
  uploaded_before?: string;
  establishment_id?: string;
};

/** What a cleanup covers: the photos some filters match, or every photo. */
export type StorageCleanupTarget = StorageCleanupFilters | "all";

/**
 * `POST /admin/storage/cleanup` body: filters, or `all: true`, never both nor
 * neither. Unknown fields are rejected, so a misspelled filter can't turn into
 * "every photo".
 */
export type StorageCleanupRequest = StorageCleanupFilters | { all: true };

/** What a cleanup with the given filters would delete. */
export type StorageCleanupPreview = StoragePhotos;

/** What a cleanup deleted. `failed` photos stay; the same cleanup retries them. */
export type StorageCleanupResult = StoragePhotos & {
  failed: number;
};

/** Why the mail server check or the last delivery failed. */
export type MailErrorType =
  | "authentication"
  | "timeout"
  | "rejected"
  | "connection"
  | "other";

/**
 * `POST /admin/mail/check`: a live connect-and-login to the mail server,
 * nothing sent. Up to ~10 s. An unreachable server is a 200 with `reachable`
 * false; email turned off in the config is a 409 `mail/disabled`.
 */
export type MailCheck = {
  /** The server answered and accepted the login. */
  reachable: boolean;
  checked_at: string;
  /** Null when `reachable` is true. */
  error_type: MailErrorType | null;
};

/**
 * The last email sent and the last one that failed. Independent: a success
 * doesn't clear the failure, the more recent of the two is the current state.
 */
export type MailLastDelivery = {
  last_success_at: string | null;
  last_failure_at: string | null;
  last_failure_type: MailErrorType | null;
};

/**
 * `GET /admin/mail`, which never contacts the mail server: the check is a
 * separate, on-demand `POST` (`MailCheck`). `enabled` false is the backend
 * config turning email off (a deploy setting): nothing is sent.
 */
export type MailStatus = {
  enabled: boolean;
  last_delivery: MailLastDelivery;
};
