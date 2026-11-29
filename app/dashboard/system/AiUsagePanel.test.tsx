import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AiUsagePanel from "./AiUsagePanel";
import { renderWithProviders } from "@/test-utils";
import { server } from "@/mocks/server";
import { makeGetAiUsageHandler } from "@/mocks/handlers/system";
import { MOCK_ESTABLISHMENTS } from "@/mocks/fixtures/establishment";
import { AI_FEATURE_LABELS, SYSTEM_AI_USAGE } from "@/constants/system";
import { formatUsd } from "@/lib/format";

// Testing Library collapses the non-breaking space Intl puts after "US$".
const usd = (value: string) => formatUsd(value).replace(/\s/g, " ");

/** Records the query string of every usage request. */
function captureQueries() {
  const queries: URLSearchParams[] = [];
  server.use(
    makeGetAiUsageHandler({
      onRequest: (request) => {
        queries.push(new URL(request.url).searchParams);
      },
    }),
  );
  return queries;
}

const table = (name: string) =>
  screen.getByRole("heading", { name }).parentElement!;

describe("AiUsagePanel", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it("asks for the default period and shows totals and both breakdowns", async () => {
    const queries = captureQueries();
    await renderWithProviders(<AiUsagePanel />, { role: "admin" });

    // Totals of every fixture record: 32 calls, US$ 0,06435.
    expect(await screen.findByText("32")).toBeInTheDocument();
    expect(screen.getAllByText(usd("0.064350")).length).toBeGreaterThan(0);
    expect(queries[0].toString()).toBe("");

    const byFeature = table(SYSTEM_AI_USAGE.byFeature);
    for (const label of Object.values(AI_FEATURE_LABELS))
      expect(within(byFeature).getByText(label)).toBeInTheDocument();

    const byEstablishment = table(SYSTEM_AI_USAGE.byEstablishment);
    const rows = within(byEstablishment).getAllByRole("row").slice(1);
    // Costliest first; the deleted establishments' calls get a name.
    expect(rows[0]).toHaveTextContent(MOCK_ESTABLISHMENTS[0].name);
    expect(
      within(byEstablishment).getByText(SYSTEM_AI_USAGE.deletedEstablishment),
    ).toBeInTheDocument();
  });

  it("narrows everything to an establishment clicked in the table", async () => {
    const queries = captureQueries();
    const target = MOCK_ESTABLISHMENTS[1];
    await renderWithProviders(<AiUsagePanel />, { role: "admin" });

    await userEvent.click(
      await screen.findByRole("button", { name: target.name }),
    );

    await waitFor(() =>
      expect(queries.at(-1)?.get("establishment_id")).toBe(target.id),
    );
    expect(
      await screen.findByText(
        `${SYSTEM_AI_USAGE.filters.establishment}: ${target.name}`,
      ),
    ).toBeInTheDocument();

    const byEstablishment = table(SYSTEM_AI_USAGE.byEstablishment);
    await waitFor(() =>
      expect(within(byEstablishment).getAllByRole("row")).toHaveLength(2),
    );

    // Back to the unfiltered period, already cached: all of them again.
    await userEvent.click(
      screen.getByRole("button", {
        name: SYSTEM_AI_USAGE.filters.clearEstablishment,
      }),
    );
    await waitFor(() =>
      expect(
        within(table(SYSTEM_AI_USAGE.byEstablishment)).getAllByRole("row")
          .length,
      ).toBeGreaterThan(2),
    );
  });

  it("filters by feature", async () => {
    const queries = captureQueries();
    await renderWithProviders(<AiUsagePanel />, { role: "admin" });
    await screen.findByText("32");

    await userEvent.selectOptions(
      screen.getByLabelText(SYSTEM_AI_USAGE.filters.feature),
      "report",
    );

    await waitFor(() => expect(queries.at(-1)?.get("feature")).toBe("report"));
  });

  it("sends a chosen period and reports an inverted one without sending it", async () => {
    const queries = captureQueries();
    await renderWithProviders(<AiUsagePanel />, { role: "admin" });
    await screen.findByText("32");

    fireEvent.change(screen.getByLabelText(SYSTEM_AI_USAGE.filters.from), {
      target: { value: "2026-10-01" },
    });
    await waitFor(() =>
      expect(queries.at(-1)?.get("date_from")).toBe("2026-10-01"),
    );
    const sent = queries.length;

    fireEvent.change(screen.getByLabelText(SYSTEM_AI_USAGE.filters.to), {
      target: { value: "2026-09-01" },
    });

    expect(
      await screen.findByText(SYSTEM_AI_USAGE.fromAfterToError),
    ).toBeInTheDocument();
    expect(queries).toHaveLength(sent);
  });

  it("goes back to the default start when Desde is cleared", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-20T15:00:00Z"));
    const queries = captureQueries();
    await renderWithProviders(<AiUsagePanel />, { role: "admin" });
    await screen.findByText("32");
    const from = screen.getByLabelText(SYSTEM_AI_USAGE.filters.from);

    fireEvent.change(from, { target: { value: "2026-11-15" } });
    await waitFor(() =>
      expect(queries.at(-1)?.get("date_from")).toBe("2026-11-15"),
    );
    fireEvent.change(screen.getByLabelText(SYSTEM_AI_USAGE.filters.to), {
      target: { value: "2026-11-10" },
    });
    expect(
      await screen.findByText(SYSTEM_AI_USAGE.fromAfterToError),
    ).toBeInTheDocument();

    fireEvent.change(from, { target: { value: "" } });

    expect(from).toHaveValue("2026-11-01");
    expect(
      screen.queryByText(SYSTEM_AI_USAGE.fromAfterToError),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(queries.at(-1)?.toString()).toBe("date_to=2026-11-10"),
    );
  });

  it("says so when the period had no calls", async () => {
    server.use(makeGetAiUsageHandler({ records: [] }));
    await renderWithProviders(<AiUsagePanel />, { role: "admin" });

    expect(await screen.findByText(SYSTEM_AI_USAGE.empty)).toBeInTheDocument();
  });

  it("offers a retry when the usage can't be loaded", async () => {
    server.use(makeGetAiUsageHandler({ status: 500 }));
    await renderWithProviders(<AiUsagePanel />, { role: "admin" });

    expect(
      await screen.findByText(SYSTEM_AI_USAGE.loadError),
    ).toBeInTheDocument();
  });
});
