import { AlertBadgeList } from "@/components/AlertBadge";
import AssessmentBadge from "@/components/AssessmentBadge";
import {
  ASSESSMENT_COPY,
  assessmentClassificationLabel,
} from "@/constants/measurements";
import type { AssessmentIndicator, MeasuredReading } from "@/types/measurement";

export const MEASURES = ["weight", "height", "bmi"] as const;
export type Measure = (typeof MEASURES)[number];

// The indicators that read each measured value; age decides which one applies.
const INDICATORS: Record<Measure, AssessmentIndicator[]> = {
  weight: ["weight_for_age"],
  height: ["length_for_age", "height_for_age"],
  bmi: ["bmi_for_age", "adult_bmi"],
};

/** A measured value with the result of its assessment right below it. */
export default function MeasureReading({
  measurement,
  measure,
}: {
  measurement: MeasuredReading;
  measure: Measure;
}) {
  const value = {
    weight: `${measurement.weight_kg} kg`,
    height: `${measurement.height_cm} cm`,
    bmi: String(measurement.bmi),
  }[measure];
  return (
    <span className="flex flex-col items-start gap-1">
      <span className="whitespace-nowrap text-base font-semibold tabular-nums">
        {value}
      </span>
      <Result measurement={measurement} measure={measure} />
    </span>
  );
}

function Result({
  measurement: { assessments, alerts },
  measure,
}: {
  measurement: MeasuredReading;
  measure: Measure;
}) {
  // An API without assessments only reports BMI alerts.
  if (assessments == null) {
    return measure === "bmi" ? <AlertBadgeList alerts={alerts} wrap /> : null;
  }
  const row = assessments.find(
    ({ indicator, status }) =>
      status !== "not_applicable" && INDICATORS[measure].includes(indicator),
  );
  if (!row) return null;
  if (row.status !== "evaluated") {
    return <Quiet>{ASSESSMENT_COPY.status[row.status]}</Quiet>;
  }
  return (
    <AssessmentBadge
      label={assessmentClassificationLabel(
        row.classification,
        row.classification_label,
      )}
      classification={row.classification}
      severity={row.alert?.severity ?? null}
      wrap
    />
  );
}

function Quiet({ children }: { children: React.ReactNode }) {
  return <span className="text-xs text-muted-foreground">{children}</span>;
}
