import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/mocks/server";
import { SUBJECTS_ENDPOINT, SUBJECT_ENDPOINT } from "@/constants/api";
import { EXPORT } from "@/constants/exports";
import { renderWithProviders } from "@/test-utils";
import type { SubjectSummary } from "@/types/subject";
import { MOCK_MEASUREMENTS } from "@/mocks/fixtures/measurement";
import Page from "./page";

const subject: SubjectSummary = {
  ...MOCK_MEASUREMENTS[0].subject,
  birth_date: "2008-04-28",
  latest_measurement: {
    id: MOCK_MEASUREMENTS[0].id,
    measured_at: "2026-07-28T13:00:00Z",
    weight_kg: 32,
    height_cm: 140,
    bmi: 16.33,
    establishment: MOCK_MEASUREMENTS[0].establishment,
    alerts: [],
  },
};

function listHandler(items: SubjectSummary[]) {
  return http.get(SUBJECTS_ENDPOINT, () =>
    HttpResponse.json({
      items,
      total: items.length,
      page: 1,
      page_size: 20,
      total_pages: 1,
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-10-28T13:00:00Z"));
  server.use(
    listHandler([
      subject,
      { ...subject, id: "unmeasured", name: "Beto", latest_measurement: null },
    ]),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("shows current age and elapsed latest measurement in the table and cards", async () => {
  await renderWithProviders(<Page />);
  const table = await screen.findByRole("table");
  const row = within(table).getAllByRole("row")[1];
  expect(within(row).getByText("18a 6m")).toBeInTheDocument();
  expect(within(row).getByText("28/07/2026")).toBeInTheDocument();
  expect(within(row).getByText("hace 3 meses")).toBeInTheDocument();
  expect(within(row).getByText("nac. 28/04/2008")).toBeInTheDocument();
  expect(
    within(row).getByText(MOCK_MEASUREMENTS[0].establishment.name),
  ).toBeInTheDocument();
  // The listing is about the person: the measured values stay in the detail.
  expect(within(row).queryByText("32 kg")).not.toBeInTheDocument();
  const card = within(
    screen.getByRole("list", { name: "Sujetos" }),
  ).getAllByRole("listitem")[0];
  expect(within(card).getByText("18a 6m")).toBeInTheDocument();
  expect(within(card).getByText("28/07/2026")).toBeInTheDocument();
  expect(within(card).getByText("hace 3 meses")).toBeInTheDocument();
  expect(
    within(within(table).getAllByRole("row")[2]).getByText("—"),
  ).toBeInTheDocument();
});

it("shows only the date for a reading of today in Argentina", async () => {
  server.use(
    listHandler([
      {
        ...subject,
        latest_measurement: {
          ...subject.latest_measurement!,
          measured_at: "2026-10-29T02:59:59Z",
        },
      },
    ]),
  );
  await renderWithProviders(<Page />);
  const table = await screen.findByRole("table");
  const row = within(table).getAllByRole("row")[1];
  expect(within(row).getByText("28/10/2026")).toBeInTheDocument();
  expect(within(row).queryByText("hoy")).not.toBeInTheDocument();
});

it("shows placeholders for invalid demographics and readings on future days", async () => {
  server.use(
    listHandler([
      {
        ...subject,
        birth_date: "2026-02-30",
        latest_measurement: {
          ...subject.latest_measurement!,
          measured_at: "bad-date",
        },
      },
      {
        ...subject,
        id: "future",
        name: "Beto",
        birth_date: "2027-01-01",
        latest_measurement: {
          ...subject.latest_measurement!,
          measured_at: "2026-10-29T03:00:00Z",
        },
      },
    ]),
  );
  await renderWithProviders(<Page />);
  const rows = within(await screen.findByRole("table")).getAllByRole("row");
  expect(within(rows[1]).getAllByText("—")).toHaveLength(2);
  expect(within(rows[2]).getByText("0m")).toBeInTheDocument();
  expect(within(rows[2]).getByText("—")).toBeInTheDocument();
});

it("opens the shared detail panel with current age", async () => {
  server.use(
    http.get(SUBJECT_ENDPOINT(":subjectId"), () =>
      HttpResponse.json({
        ...subject,
        is_rural: false,
        is_indigenous: false,
        nutritional_status: "normal",
      }),
    ),
  );
  const user = userEvent.setup();
  await renderWithProviders(<Page />);
  await user.click(
    within(await screen.findByRole("table")).getAllByRole("row")[1],
  );
  const dialog = await screen.findByRole("dialog");
  const label = await within(dialog).findByText("Edad");
  expect(label.parentElement).toHaveTextContent("18a 6m");
});

it("saves the six-column CSV supplied by the server", async () => {
  const createObjectURL = vi.fn(() => "blob:mock");
  Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  try {
    const user = userEvent.setup();
    await renderWithProviders(<Page />);
    await screen.findByRole("table");
    await user.click(screen.getByRole("button", { name: EXPORT.label }));
    await waitFor(() => expect(createObjectURL).toHaveBeenCalledOnce());
    const csv = await (
      createObjectURL.mock.calls[0] as unknown as [Blob]
    )[0].text();
    expect(csv).toContain(
      "Nombre;Documento;Fecha de nacimiento;Edad;Último relevamiento;Tiempo desde el último relevamiento",
    );
    expect(csv).toContain("11a 5m;14/03/2026 07:30;hace 5 meses");
    expect(click).toHaveBeenCalledOnce();
  } finally {
    Reflect.deleteProperty(URL, "createObjectURL");
    Reflect.deleteProperty(URL, "revokeObjectURL");
  }
});

it("filters by the latest measurement assessment returned by the API", async () => {
  const olderMatch = {
    ...subject,
    id: "older-match",
    name: "Beto",
    latest_measurement: null,
  };
  const adult = {
    ...subject,
    latest_measurement: {
      id: "latest",
      measured_at: "2026-10-25T18:00:00Z",
      weight_kg: 55,
      height_cm: 168,
      bmi: 19.48,
      establishment: MOCK_MEASUREMENTS[0].establishment,
      alerts: [],
      assessments: [
        {
          indicator: "adult_bmi",
          status: "evaluated",
          classification: "normal",
          z_score: null,
          reference_version: "synthetic-adult-test",
          alert: null,
        },
      ],
    },
  } satisfies SubjectSummary;
  const calls: URLSearchParams[] = [];
  server.use(
    http.get(SUBJECTS_ENDPOINT, ({ request }) => {
      const params = new URL(request.url).searchParams;
      calls.push(params);
      const items = params.has("classification")
        ? [adult]
        : [adult, olderMatch];
      return HttpResponse.json({
        items,
        total: items.length,
        page: 1,
        page_size: 20,
        total_pages: 1,
        assessment_filters: {
          indicators: [{ indicator: "adult_bmi", classifications: ["normal"] }],
        },
      });
    }),
  );
  const user = userEvent.setup();
  await renderWithProviders(<Page />);
  let table = within(await screen.findByRole("table"));
  expect(table.getByText("Beto García")).toBeInTheDocument();
  expect(table.getByText("Normal")).toBeInTheDocument();
  expect(table.queryByText(/^Z /)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Filtros" }));
  await user.selectOptions(screen.getByLabelText("Indicador"), "adult_bmi");
  await user.selectOptions(screen.getByLabelText("Clasificación"), "normal");
  await waitFor(() => {
    expect(calls.at(-1)?.get("indicator")).toBe("adult_bmi");
    expect(calls.at(-1)?.get("classification")).toBe("normal");
  });
  table = within(await screen.findByRole("table"));
  expect(table.getByText("Ana García")).toBeInTheDocument();
  expect(table.queryByText("Beto García")).not.toBeInTheDocument();
});

it("does not report a reading without evaluated indicators as healthy", async () => {
  server.use(
    listHandler([
      {
        ...subject,
        latest_measurement: {
          ...subject.latest_measurement!,
          assessments: [
            {
              indicator: "bmi_for_age",
              status: "insufficient_data",
              classification: null,
              z_score: null,
              reference_version: null,
              alert: null,
            },
          ],
        },
      },
    ]),
  );
  await renderWithProviders(<Page />);
  const row = within(await screen.findByRole("table")).getAllByRole("row")[1];
  expect(within(row).getByText("Sin datos suficientes")).toBeInTheDocument();
  expect(within(row).queryByText("Normal")).not.toBeInTheDocument();
});

it("drops a classification the API rejects and lists the subjects again", async () => {
  const calls: URLSearchParams[] = [];
  server.use(
    http.get(SUBJECTS_ENDPOINT, ({ request }) => {
      const params = new URL(request.url).searchParams;
      calls.push(params);
      if (params.has("classification")) {
        return HttpResponse.json(
          { type: "/errors/filter-not-applicable" },
          { status: 400 },
        );
      }
      return HttpResponse.json({
        items: [subject],
        total: 1,
        page: 1,
        page_size: 20,
        total_pages: 1,
        assessment_filters: {
          indicators: [{ indicator: "adult_bmi", classifications: ["normal"] }],
        },
      });
    }),
  );
  const user = userEvent.setup();
  await renderWithProviders(<Page />);
  await screen.findByRole("table");
  await user.click(screen.getByRole("button", { name: "Filtros" }));
  await user.selectOptions(screen.getByLabelText("Indicador"), "adult_bmi");
  await user.selectOptions(screen.getByLabelText("Clasificación"), "normal");
  await waitFor(() => {
    expect(calls.some((call) => call.has("classification"))).toBe(true);
    expect(calls.at(-1)?.has("classification")).toBe(false);
  });
  expect(await screen.findByRole("table")).toBeInTheDocument();
  expect(screen.getByLabelText("Clasificación")).toHaveValue("");
  expect(
    screen.queryByText("Error al cargar los sujetos"),
  ).not.toBeInTheDocument();
});

it("ignores a response that arrives after a newer request", async () => {
  let releaseFirst = () => {};
  const firstReady = new Promise<void>((resolve) => (releaseFirst = resolve));
  let firstAnswered = false;
  server.use(
    http.get(SUBJECTS_ENDPOINT, async ({ request }) => {
      const sort = new URL(request.url).searchParams.get("sort_order");
      const isFirst = sort === "name_asc";
      if (isFirst) await firstReady;
      firstAnswered ||= isFirst;
      return HttpResponse.json({
        items: [{ ...subject, name: isFirst ? "Vieja" : "Nueva" }],
        total: 1,
        page: 1,
        page_size: 20,
        total_pages: 1,
      });
    }),
  );
  const user = userEvent.setup();
  await renderWithProviders(<Page />);
  await user.selectOptions(screen.getByLabelText("Ordenar por"), "name_desc");
  expect(await screen.findAllByText("Nueva García")).not.toHaveLength(0);
  releaseFirst();
  await waitFor(() => expect(firstAnswered).toBe(true));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.queryByText("Vieja García")).not.toBeInTheDocument();
});
