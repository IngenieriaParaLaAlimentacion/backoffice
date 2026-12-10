import { ALERT_TYPE_LABELS } from "@/constants/measurements";
import { AlertSeverity, AssessmentFields } from "@/types/measurement";
import {
  PILL_CLASS,
  Tone,
  TONE_PILL_CLASS,
  TONE_ROW_CLASS,
} from "@/constants/theme";

export { NUTRITIONAL_STATUS_LABELS } from "@/constants/measurements";

// Risk styling keyed off the highest-priority alert severity in a row.
export const SEVERITY_RANK: Record<AlertSeverity, number> = {
  critical: 3,
  high: 2,
  medium: 1,
};

/**
 * The three severity tiers used to be red / orange / amber. The palette has no
 * orange, so `high` shares the brick hue with `critical` and separates from it
 * by weight (solid fill vs. tinted container) rather than by hue.
 */
export const SEVERITY_TONE: Record<AlertSeverity, Tone> = {
  critical: "critical",
  high: "danger",
  medium: "warning",
};

const bySeverity = (
  byTone: Record<Tone, string>,
): Record<AlertSeverity, string> => ({
  critical: byTone[SEVERITY_TONE.critical],
  high: byTone[SEVERITY_TONE.high],
  medium: byTone[SEVERITY_TONE.medium],
});

export const SEVERITY_BADGE_CLASS = bySeverity(TONE_PILL_CLASS);

export const SEVERITY_ROW_CLASS = bySeverity(TONE_ROW_CLASS);

/** "Measured and healthy" — never used for a subject without measurements. */
export const NORMAL_BADGE_CLASS = TONE_PILL_CLASS.success;

/** "Not measured" — visually distinct from `normal` on purpose. */
export const NO_DATA_BADGE_CLASS = TONE_PILL_CLASS.neutral;

export type BadgeResult = {
  classification: string;
  severity: AlertSeverity | null;
};

/** Green is reserved for `normal`: a result without a known severity is neutral. */
export function assessmentBadgeClass({
  classification,
  severity,
}: BadgeResult) {
  if (severity) return SEVERITY_BADGE_CLASS[severity];
  return classification === "normal" ? NORMAL_BADGE_CLASS : NO_DATA_BADGE_CLASS;
}

// Overrides the pill's single line, for labels that must fit a narrow column.
const WRAP_CLASS = "max-w-full !whitespace-normal !rounded-md !text-left";

function highestSeverity(alerts: readonly { severity: AlertSeverity }[]) {
  return alerts.reduce<AlertSeverity | null>(
    (highest, { severity }) =>
      highest === null || SEVERITY_RANK[severity] > SEVERITY_RANK[highest]
        ? severity
        : highest,
    null,
  );
}

export function topMeasurementSeverity({
  alerts,
  assessments,
}: AssessmentFields) {
  return assessments == null
    ? highestSeverity(alerts)
    : highestSeverity(
        assessments.flatMap(({ alert }) => (alert ? [alert] : [])),
      );
}

export function AlertBadge({
  label,
  className,
  title,
  wrap = false,
}: {
  label: string;
  className: string;
  title?: string;
  wrap?: boolean;
}) {
  return (
    <span
      className={`${PILL_CLASS} ${className} ${wrap ? WRAP_CLASS : ""}`}
      title={title}
    >
      {label}
    </span>
  );
}

type AlertBadgeListProps = {
  alerts: AssessmentFields["alerts"];
  /**
   * `false` renders "Sin datos" instead of the green "Normal" pill. A subject
   * with no measurements is not healthy, it is unknown — same distinction the
   * establishment metrics make with `has_data`.
   */
  hasMeasurement?: boolean;
  /**
   * Clarifies which measurement the badge reflects, e.g. "Último relevamiento
   * en este comedor" vs "Último relevamiento". The same subject can be `wasted`
   * at one establishment and `normal` globally; without this the difference
   * gets reported as a bug.
   */
  scopeLabel?: string;
  wrap?: boolean;
};

export function AlertBadgeList({
  alerts,
  hasMeasurement = true,
  scopeLabel,
  wrap,
}: AlertBadgeListProps) {
  if (!hasMeasurement) {
    return (
      <span className="flex flex-wrap gap-1">
        <AlertBadge
          label="Sin datos"
          className={NO_DATA_BADGE_CLASS}
          title="El sujeto no tiene mediciones registradas"
        />
      </span>
    );
  }

  if (alerts.length === 0) {
    return (
      <span className="flex flex-wrap gap-1">
        <AlertBadge
          label="Normal"
          className={NORMAL_BADGE_CLASS}
          title={scopeLabel}
          wrap={wrap}
        />
      </span>
    );
  }

  return (
    <span className="flex flex-wrap gap-1">
      {alerts.map((alert, index) => (
        <AlertBadge
          key={`${alert.alert_type}-${index}`}
          label={ALERT_TYPE_LABELS[alert.alert_type] ?? alert.alert_type}
          className={SEVERITY_BADGE_CLASS[alert.severity]}
          wrap={wrap}
          title={scopeLabel ? `${scopeLabel} — ${alert.detail}` : alert.detail}
        />
      ))}
    </span>
  );
}
