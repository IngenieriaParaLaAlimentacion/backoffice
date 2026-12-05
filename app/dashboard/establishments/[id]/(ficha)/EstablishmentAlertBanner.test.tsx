import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import type { EstablishmentAlertStatus } from "@/types/establishment";
import EstablishmentAlertBanner from "./EstablishmentAlertBanner";

const critical: EstablishmentAlertStatus = {
  severity: "critical",
  dominant_status: "severely_stunted",
  total_evaluated: 4,
  at_risk_count: 3,
  at_risk_percentage: 75,
  distribution: [],
};

it("headlines the worst severity and lists each evaluated indicator", () => {
  render(
    <EstablishmentAlertBanner
      alertStatus={critical}
      assessmentSummary={{
        at_risk_count: 3,
        at_risk_percentage: 75,
        indicators: [
          { indicator: "adult_bmi", evaluated_count: 0, distribution: [] },
          {
            indicator: "height_for_age",
            evaluated_count: 4,
            distribution: [
              { classification: "normal", count: 2, percentage: 50 },
              {
                classification: "stunted",
                classification_label: "Baja talla",
                count: 1,
                percentage: 25,
              },
              {
                classification: "severely_stunted",
                classification_label: "Baja talla severa",
                count: 1,
                percentage: 25,
              },
            ],
          },
          {
            indicator: "bmi_for_age",
            evaluated_count: 1,
            distribution: [
              {
                classification: "obese",
                classification_label: "Obeso / Obesidad",
                count: 1,
                percentage: 100,
              },
            ],
          },
        ],
      }}
    />,
  );
  expect(screen.getByRole("heading")).toHaveTextContent(
    "Estado crítico · 3 de 4 sujetos en riesgo (75%)",
  );
  const [bmi, height] = screen.getAllByRole("listitem");
  expect(within(bmi).getByText("Obesidad 1 · 100%")).toBeInTheDocument();
  // The most severe category goes first.
  expect(height.textContent).toMatch(/Baja talla severa 1.*Baja talla 1/);
  expect(within(height).getByText("2 · 50%")).toBeInTheDocument();
  expect(screen.queryByText("IMC adulto")).not.toBeInTheDocument();
});

it("reports an establishment without alerts as normal", () => {
  render(
    <EstablishmentAlertBanner
      alertStatus={{
        ...critical,
        severity: null,
        at_risk_count: 0,
        at_risk_percentage: 0,
      }}
    />,
  );
  expect(screen.getByRole("heading")).toHaveTextContent("Sin alertas");
});
