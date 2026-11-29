import { http, HttpResponse } from "msw";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { renderWithProviders, screen, waitFor } from "@/test-utils";
import { server } from "@/mocks/server";
import {
  ESTABLISHMENT_SUBJECTS_ENDPOINT,
  ESTABLISHMENT_SUBJECTS_EXPORT_ENDPOINT,
} from "@/constants/api";
import { EXPORT } from "@/constants/exports";
import { DEFAULT_ESTABLISHMENT_SUBJECTS_RESPONSE } from "@/mocks/fixtures/establishment";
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
