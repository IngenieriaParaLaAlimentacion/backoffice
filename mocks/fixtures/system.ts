import {
  AiFeature,
  AiKeyStatus,
  AiStatus,
  MailStatus,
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

/** One establishment × feature bucket of recorded calls; cost in millionths of a dollar. */
export type AiUsageRecord = {
  establishment_id: string | null;
  name: string | null;
  feature: AiFeature;
  calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  costMicros: number;
};

/** Recorded calls the usage mock aggregates; the null row is a deleted establishment. */
export const AI_USAGE_RECORDS: AiUsageRecord[] = [
  {
    establishment_id: MOCK_ESTABLISHMENTS[0].id,
    name: MOCK_ESTABLISHMENTS[0].name,
    feature: "recipe",
    calls: 14,
    prompt_tokens: 63000,
    completion_tokens: 8400,
    costMicros: 35000,
  },
  {
    establishment_id: MOCK_ESTABLISHMENTS[0].id,
    name: MOCK_ESTABLISHMENTS[0].name,
    feature: "receipt",
    calls: 9,
    prompt_tokens: 27000,
    completion_tokens: 2700,
    costMicros: 9000,
  },
  {
    establishment_id: MOCK_ESTABLISHMENTS[1].id,
    name: MOCK_ESTABLISHMENTS[1].name,
    feature: "recipe",
    calls: 6,
    prompt_tokens: 27000,
    completion_tokens: 3600,
    costMicros: 15000,
  },
  {
    establishment_id: MOCK_ESTABLISHMENTS[1].id,
    name: MOCK_ESTABLISHMENTS[1].name,
    feature: "report",
    calls: 2,
    prompt_tokens: 9000,
    completion_tokens: 2400,
    costMicros: 4500,
  },
  {
    establishment_id: null,
    name: null,
    feature: "receipt",
    calls: 1,
    prompt_tokens: 3000,
    completion_tokens: 300,
    costMicros: 850,
  },
];

export const DEFAULT_AI_KEY_STATUS: AiKeyStatus = {
  usage: "25.50",
  usage_daily: "0.064350",
  usage_weekly: "1.25",
  usage_monthly: "6.80",
  limit: "100",
  limit_remaining: "74.5",
  limit_reset: "monthly",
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

/** Email on and the server reachable; an older timeout since recovered from. */
export const DEFAULT_MAIL_STATUS: MailStatus = {
  enabled: true,
  check: {
    reachable: true,
    checked_at: "2026-11-29T23:05:12.345678Z",
    error_type: null,
  },
  last_delivery: {
    last_success_at: "2026-11-29T20:01:00Z",
    last_failure_at: "2026-11-28T14:30:00Z",
    last_failure_type: "timeout",
  },
};
