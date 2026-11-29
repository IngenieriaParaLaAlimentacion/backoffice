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

/** Which switch a `/errors/ai/disabled` refers to; `global` is checked first. */
export type AiDisabledScope = "global" | "establishment";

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
 * (other environments too), bucketed by UTC days. USD decimal strings; the
 * limit fields are null when the key has no limit.
 */
export type AiKeyStatus = {
  usage: string;
  usage_daily: string;
  usage_weekly: string;
  usage_monthly: string;
  limit: string | null;
  limit_remaining: string | null;
  /** How often the limit resets ("daily", "weekly", "monthly"); null if never. */
  limit_reset: string | null;
};
