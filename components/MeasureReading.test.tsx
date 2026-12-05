import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import {
  NO_DATA_BADGE_CLASS,
  NORMAL_BADGE_CLASS,
} from "@/components/AlertBadge";
import MeasureReading from "./MeasureReading";

const reading = (classification: string) => ({
  weight_kg: 20,
  height_cm: 110,
  bmi: 16.5,
  alerts: [],
  assessments: [
    {
      indicator: "bmi_for_age" as const,
      status: "evaluated" as const,
      classification,
      z_score: 0,
      reference_version: "synthetic-test",
      alert: null,
    },
  ],
});

it.each([
  ["normal", "Normal", NORMAL_BADGE_CLASS],
  ["new_band", "new band", NO_DATA_BADGE_CLASS],
])("paints only a normal result green (%s)", (code, label, expected) => {
  render(<MeasureReading measurement={reading(code)} measure="bmi" />);
  expect(screen.getByText(label)).toHaveClass(...expected.split(" "));
});
