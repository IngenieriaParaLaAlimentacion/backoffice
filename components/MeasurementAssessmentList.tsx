import {
  AlertBadge,
  AlertBadgeList,
  NO_DATA_BADGE_CLASS,
  NORMAL_BADGE_CLASS,
  SEVERITY_BADGE_CLASS,
} from "@/components/AlertBadge";
import {
  ASSESSMENT_COPY,
  ASSESSMENT_INDICATOR_LABELS,
  assessmentClassificationLabel,
} from "@/constants/measurements";
import { formatZScore } from "@/lib/format";
import type { AssessmentFields } from "@/types/measurement";

export default function MeasurementAssessmentList({
  assessments,
  alerts,
  scopeLabel,
}: AssessmentFields & { scopeLabel?: string }) {
  if (assessments == null) {
    return <AlertBadgeList alerts={alerts} scopeLabel={scopeLabel} />;
  }
  const applicable = assessments.filter(
    (row) => row.status !== "not_applicable",
  );
  if (!applicable.length) {
    return (
      <span className="text-sm text-muted-foreground">
        {ASSESSMENT_COPY.empty}
      </span>
    );
  }
  return (
    <span
      role="list"
      className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-x-4 gap-y-2"
    >
      {applicable.map((row) => (
        <span
          role="listitem"
          key={row.indicator}
          className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs"
        >
          <span className="basis-full font-semibold">
            {ASSESSMENT_INDICATOR_LABELS[row.indicator]}
          </span>
          {row.status === "evaluated" ? (
            <>
              <AlertBadge
                label={assessmentClassificationLabel(
                  row.classification,
                  row.classification_label,
                )}
                className={
                  row.alert
                    ? SEVERITY_BADGE_CLASS[row.alert.severity]
                    : row.classification === "normal"
                      ? NORMAL_BADGE_CLASS
                      : NO_DATA_BADGE_CLASS
                }
                title={row.alert?.detail}
              />
              {row.alert && (
                <span className="sr-only">
                  {ASSESSMENT_COPY.severity[row.alert.severity]}
                </span>
              )}
              {row.z_score !== null && (
                <span className="font-mono">
                  {ASSESSMENT_COPY.score(formatZScore(row.z_score))}
                </span>
              )}
            </>
          ) : (
            <AlertBadge
              label={ASSESSMENT_COPY.status[row.status]}
              className={NO_DATA_BADGE_CLASS}
            />
          )}
        </span>
      ))}
    </span>
  );
}
