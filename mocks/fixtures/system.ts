import {
  AiKeyStatus,
  AiStatus,
  AiUsageResponse,
  MailCheck,
  MailStatus,
  StorageCleanupPreview,
  StorageUsage,
} from "@/types/system";
import { MOCK_ESTABLISHMENTS } from "@/mocks/fixtures/establishment";

/** Platform AI on, one establishment with its AI off. */
export const DEFAULT_AI_STATUS: AiStatus = {
  enabled: true,
  disabled_establishments: [
    { id: MOCK_ESTABLISHMENTS[2].id, name: MOCK_ESTABLISHMENTS[2].name },
  ],
};

/** A month of recorded calls, costliest first; the null row is a deleted establishment. */
export const DEFAULT_AI_USAGE: AiUsageResponse = {
  date_from: "2026-11-01",
  date_to: "2026-11-29",
  calls: 32,
  prompt_tokens: 129000,
  completion_tokens: 17400,
  cost: "0.064350",
  by_feature: [
    {
      feature: "recipe",
      calls: 20,
      prompt_tokens: 90000,
      completion_tokens: 12000,
      cost: "0.050000",
    },
    {
      feature: "receipt",
      calls: 10,
      prompt_tokens: 30000,
      completion_tokens: 3000,
      cost: "0.009850",
    },
    {
      feature: "report",
      calls: 2,
      prompt_tokens: 9000,
      completion_tokens: 2400,
      cost: "0.004500",
    },
  ],
  by_establishment: [
    {
      establishment_id: MOCK_ESTABLISHMENTS[0].id,
      name: MOCK_ESTABLISHMENTS[0].name,
      calls: 23,
      prompt_tokens: 90000,
      completion_tokens: 11100,
      cost: "0.044000",
    },
    {
      establishment_id: MOCK_ESTABLISHMENTS[1].id,
      name: MOCK_ESTABLISHMENTS[1].name,
      calls: 8,
      prompt_tokens: 36000,
      completion_tokens: 6000,
      cost: "0.019500",
    },
    {
      establishment_id: null,
      name: null,
      calls: 1,
      prompt_tokens: 3000,
      completion_tokens: 300,
      cost: "0.000850",
    },
  ],
};

export const DEFAULT_AI_KEY_STATUS: AiKeyStatus = {
  usage: "25.50",
  usage_daily: "0.064350",
  usage_weekly: "1.25",
  usage_monthly: "6.80",
};

const MB = 1024 * 1024;

/** ~700 MB of a 10 GB plan; one deleted establishment and photos under none. */
export const DEFAULT_STORAGE_USAGE: StorageUsage = {
  photos: 1520,
  bytes: 700 * MB,
  limit_bytes: 10 * 1024 * MB,
  by_establishment: [
    {
      establishment_id: MOCK_ESTABLISHMENTS[0].id,
      name: MOCK_ESTABLISHMENTS[0].name,
      photos: 820,
      bytes: 380 * MB,
    },
    {
      establishment_id: MOCK_ESTABLISHMENTS[1].id,
      name: MOCK_ESTABLISHMENTS[1].name,
      photos: 480,
      bytes: 220 * MB,
    },
    {
      establishment_id: "e1000000-0000-0000-0000-00000000dead",
      name: null,
      photos: 180,
      bytes: 80 * MB,
    },
    { establishment_id: null, name: null, photos: 40, bytes: 20 * MB },
  ],
};

/** What any cleanup filter matches in the mocks: the second establishment's photos. */
export const DEFAULT_STORAGE_CLEANUP: StorageCleanupPreview = {
  photos: 480,
  bytes: 220 * MB,
};

/** Email on; an older timeout since recovered from. */
export const DEFAULT_MAIL_STATUS: MailStatus = {
  enabled: true,
  last_delivery: {
    last_success_at: "2026-11-29T20:01:00Z",
    last_failure_at: "2026-11-28T14:30:00Z",
    last_failure_type: "timeout",
  },
};

/** The mail server answered and accepted the login. */
export const DEFAULT_MAIL_CHECK: MailCheck = {
  reachable: true,
  checked_at: "2026-11-29T23:05:12.345678Z",
  error_type: null,
};
