import { http, HttpResponse } from "msw";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { renderWithProviders, screen, waitFor, within } from "@/test-utils";
import { server } from "@/mocks/server";
import {
  ESTABLISHMENT_SUBJECTS_ENDPOINT,
  ESTABLISHMENT_SUBJECTS_EXPORT_ENDPOINT,
} from "@/constants/api";
import { EXPORT } from "@/constants/exports";
import {
  DEFAULT_ESTABLISHMENT_SUBJECTS_RESPONSE,
  MOCK_ESTABLISHMENTS,
} from "@/mocks/fixtures/establishment";
import EstablishmentSubjectsList from "./EstablishmentSubjectsList";

it("keeps the roster and CSV on the same classification and uses the API label", async () => {
  const id = "roster-assessments";
  const listing: URLSearchParams[] = [];
  const downloads: URLSearchParams[] = [];
  server.use(
    http.get(ESTABLISHMENT_SUBJECTS_ENDPOINT(id), ({ request }) => {
      listing.push(new URL(request.url).searchParams);
      return HttpResponse.json({
        ...DEFAULT_ESTABLISHMENT_SUBJECTS_RESPONSE,
        assessment_filters: {
          indicators: [
            { indicator: "weight_for_height" },
            {
              indicator: "weight_for_age",
              classifications: ["new_band"],
              classification_labels: { new_band: "Peso muy alto" },
            },
          ],
        },
      });
    }),
    http.get(ESTABLISHMENT_SUBJECTS_EXPORT_ENDPOINT(id), ({ request }) => {
      downloads.push(new URL(request.url).searchParams);
      return new HttpResponse("Nombre;Peso\nAna;20\n", {
        headers: { "Content-Type": "text/csv" },
      });
    }),
  );

  const create = vi.fn(() => "blob:roster");
  vi.stubGlobal(
    "URL",
    Object.assign(class extends URL {}, {
      createObjectURL: create,
      revokeObjectURL: vi.fn(),
    }),
  );
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  try {
    await renderWithProviders(
      <EstablishmentSubjectsList establishmentId={id} />,
    );
    const user = userEvent.setup();
    const indicator = await screen.findByLabelText("Indicador");
    expect(
      screen.queryByRole("option", { name: "weight_for_height" }),
    ).not.toBeInTheDocument();
    await user.selectOptions(indicator, "weight_for_age");
    await user.selectOptions(
      screen.getByLabelText("Clasificación"),
      screen.getByRole("option", { name: "Peso muy alto" }),
    );
    const exportButton = screen.getByRole("button", { name: EXPORT.label });
    expect(exportButton).toBeDisabled();
    await waitFor(() => expect(exportButton).toBeEnabled());
    await user.click(exportButton);
    await waitFor(() => expect(create).toHaveBeenCalledOnce());

    expect(listing.at(-1)?.get("classification")).toBe("new_band");
    expect(downloads[0].get("classification")).toBe("new_band");
    expect(downloads[0].get("indicator")).toBe("weight_for_age");
    expect(downloads[0].get("assessment_fields")).toBe("true");
  } finally {
    vi.unstubAllGlobals();
    click.mockRestore();
  }
});

it("lists the roster of an API without assessments", async () => {
  await renderWithProviders(
    <EstablishmentSubjectsList establishmentId={MOCK_ESTABLISHMENTS[0].id} />,
  );
  const row = within(await screen.findByRole("table")).getAllByRole("row")[1];
  expect(within(row).getByText("Ana Gómez")).toBeInTheDocument();
  expect(within(row).getByText("21 kg")).toBeInTheDocument();
  expect(within(row).getByText("4 mediciones")).toBeInTheDocument();
  expect(within(row).getByText("Emaciación")).toBeInTheDocument();
  expect(screen.queryByLabelText("Indicador")).not.toBeInTheDocument();
});

it("drops a classification the API no longer offers and reloads the roster", async () => {
  const calls: URLSearchParams[] = [];
  server.use(
    http.get(
      ESTABLISHMENT_SUBJECTS_ENDPOINT("withdrawn-filter"),
      ({ request }) => {
        const params = new URL(request.url).searchParams;
        calls.push(params);
        const withdrawn = calls.some((call) => call.has("classification"));
        return HttpResponse.json({
          ...DEFAULT_ESTABLISHMENT_SUBJECTS_RESPONSE,
          assessment_filters: {
            indicators: [
              {
                indicator: "weight_for_age",
                classifications: withdrawn
                  ? ["normal"]
                  : ["normal", "new_band"],
              },
            ],
          },
        });
      },
    ),
  );
  const user = userEvent.setup();
  await renderWithProviders(
    <EstablishmentSubjectsList establishmentId="withdrawn-filter" />,
  );
  await user.selectOptions(
    await screen.findByLabelText("Indicador"),
    "weight_for_age",
  );
  await user.selectOptions(screen.getByLabelText("Clasificación"), "new_band");
  await waitFor(() => {
    expect(calls.some((call) => call.has("classification"))).toBe(true);
    expect(calls.at(-1)?.has("classification")).toBe(false);
  });
  expect(await screen.findByRole("table")).toBeInTheDocument();
  expect(screen.getByLabelText("Clasificación")).toHaveValue("");
});
