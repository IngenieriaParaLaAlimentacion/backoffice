import {
  AlertBadge,
  AlertBadgeList,
  NORMAL_BADGE_CLASS,
  SEVERITY_BADGE_CLASS,
} from "@/components/AlertBadge";
import {
  ASSESSMENT_COPY,
  assessmentClassificationLabel,
} from "@/constants/measurements";
import { cn } from "@/lib/utils";
import type {
  AssessmentFields,
  AssessmentIndicator,
} from "@/types/measurement";

type Reading = AssessmentFields & {
  weight_kg: number;
  height_cm: number;
  bmi: number;
};

// Long labels wrap inside a narrow phone column instead of overflowing it.
const WRAP_CLASS = "max-w-full !whitespace-normal !rounded-md text-left";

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
  measurement: Reading;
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
  measurement: Reading;
  measure: Measure;
}) {
  // An API without assessments only reports BMI alerts.
  if (assessments == null) {
    return measure === "bmi" ? <AlertBadgeList alerts={alerts} /> : null;
  }
  const row = assessments.find(
    ({ indicator, status }) =>
      status !== "not_applicable" && INDICATORS[measure].includes(indicator),
  );
  if (!row) return null;
  if (row.status !== "evaluated") {
    return <Quiet>{ASSESSMENT_COPY.status[row.status]}</Quiet>;
  }
  const label = assessmentClassificationLabel(
    row.classification,
    row.classification_label,
  );
  if (!row.alert) {
    return <AlertBadge label={label} className={NORMAL_BADGE_CLASS} />;
  }
  return (
    <>
      <AlertBadge
        label={label}
        className={cn(SEVERITY_BADGE_CLASS[row.alert.severity], WRAP_CLASS)}
      />
      <span className="sr-only">
        {ASSESSMENT_COPY.severity[row.alert.severity]}
      </span>
    </>
  );
}

function Quiet({ children }: { children: React.ReactNode }) {
  return <span className="text-xs text-muted-foreground">{children}</span>;
}
