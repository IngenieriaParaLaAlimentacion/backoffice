import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import AiKeyCard from "./AiKeyCard";
import { renderWithProviders } from "@/test-utils";
import { server } from "@/mocks/server";
import { makeGetAiKeyHandler } from "@/mocks/handlers/system";
import { DEFAULT_AI_KEY_STATUS } from "@/mocks/fixtures/system";
import { SYSTEM_AI_KEY } from "@/constants/system";
import { ERROR_TYPES } from "@/lib/apiError";
import { formatUsd } from "@/lib/format";

// Testing Library collapses the non-breaking space Intl puts after "US$".
const usd = (value: string) => formatUsd(value).replace(/\s/g, " ");

describe("AiKeyCard", () => {
  beforeEach(() => localStorage.clear());

  it("shows what was spent this month, today and in total", async () => {
    await renderWithProviders(<AiKeyCard />, { role: "admin" });

    expect(
      await screen.findByText(usd(DEFAULT_AI_KEY_STATUS.usage_monthly)),
    ).toBeInTheDocument();
    expect(
      screen.getByText(usd(DEFAULT_AI_KEY_STATUS.usage)),
    ).toBeInTheDocument();
  });

  it("shows the provider as unreachable on a 503, with a retry", async () => {
    server.use(
      makeGetAiKeyHandler({
        status: 503,
        error: { type: ERROR_TYPES.AI_UNAVAILABLE, detail: "x" },
      }),
    );
    await renderWithProviders(<AiKeyCard />, { role: "admin" });

    expect(
      await screen.findByText(SYSTEM_AI_KEY.unavailable),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: SYSTEM_AI_KEY.retry }),
    ).toBeInTheDocument();
  });
});
