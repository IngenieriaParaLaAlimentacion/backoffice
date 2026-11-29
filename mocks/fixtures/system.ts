import { AiStatus } from "@/types/system";
import { MOCK_ESTABLISHMENTS } from "@/mocks/fixtures/establishment";

/** Platform AI on, one establishment with its AI off. */
export const DEFAULT_AI_STATUS: AiStatus = {
  enabled: true,
  disabled_establishments: [
    { id: MOCK_ESTABLISHMENTS[2].id, name: MOCK_ESTABLISHMENTS[2].name },
  ],
};
