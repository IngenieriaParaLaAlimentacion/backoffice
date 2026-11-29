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
