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
    // A day's spending is fractions of a dollar: not rounded to "US$ 0,06".
    expect(screen.getByText(usd("0.064350"))).toBeInTheDocument();
    expect(
      screen.getByText(usd(DEFAULT_AI_KEY_STATUS.usage)),
    ).toBeInTheDocument();
  });

  it("shows how much of the limit is spent and when it resets", async () => {
    await renderWithProviders(<AiKeyCard />, { role: "admin" });

    const bar = await screen.findByRole("progressbar", {
      name: SYSTEM_AI_KEY.limitLabel,
    });
    expect(bar).toHaveAttribute("aria-valuenow", "26");
    expect(
      screen.getByText(SYSTEM_AI_KEY.limit(usd("74.5"), usd("100"))),
    ).toBeInTheDocument();
    expect(screen.getByText(SYSTEM_AI_KEY.reset.monthly)).toBeInTheDocument();
  });

  it("says the key has no limit instead of drawing a bar", async () => {
    server.use(
      makeGetAiKeyHandler({
        data: { limit: null, limit_remaining: null, limit_reset: null },
      }),
    );
    await renderWithProviders(<AiKeyCard />, { role: "admin" });

    expect(await screen.findByText(SYSTEM_AI_KEY.noLimit)).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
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
