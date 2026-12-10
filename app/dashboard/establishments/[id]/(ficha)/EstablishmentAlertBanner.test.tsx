import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import type { EstablishmentAlertStatus } from "@/types/establishment";
import {
  NO_DATA_BADGE_CLASS,
  SEVERITY_BADGE_CLASS,
} from "@/components/AlertBadge";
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
              {
                classification: "normal",
                severity: null,
                count: 2,
                percentage: 50,
              },
              {
                classification: "stunted",
                severity: "high",
                classification_label: "Baja talla",
                count: 1,
                percentage: 25,
              },
              {
                classification: "severely_stunted",
                severity: "critical",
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
                severity: "high",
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
  expect(screen.getByRole("heading")).toHaveTextContent("Estado crítico");
  expect(
    screen.getByText("3 de 4 sujetos en riesgo (75%)"),
  ).toBeInTheDocument();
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

it("colors a group by the reported severity and never paints an unknown one green", () => {
  render(
    <EstablishmentAlertBanner
      alertStatus={critical}
      assessmentSummary={{
        at_risk_count: 1,
        at_risk_percentage: 25,
        indicators: [
          {
            indicator: "height_for_age",
            evaluated_count: 3,
            distribution: [
              {
                classification: "normal",
                severity: null,
                count: 1,
                percentage: 33,
              },
              {
                classification: "new_band",
                severity: null,
                count: 1,
                percentage: 33,
              },
              {
                classification: "other_band",
                severity: "critical",
                count: 1,
                percentage: 33,
              },
            ],
          },
        ],
      }}
    />,
  );
  expect(screen.getByText("new band 1 · 33%")).toHaveClass(
    ...NO_DATA_BADGE_CLASS.split(" "),
  );
  expect(screen.getByText("other band 1 · 33%")).toHaveClass(
    ...SEVERITY_BADGE_CLASS.critical.split(" "),
  );
});

it("shows subjects by status when there is no summary per indicator", () => {
  render(
    <EstablishmentAlertBanner
      alertStatus={{
        ...critical,
        distribution: [
          { status: "stunted", severity: "high", count: 3, percentage: 75 },
        ],
      }}
    />,
  );
  expect(screen.getByText("Baja talla 3 · 75%")).toBeInTheDocument();
});
