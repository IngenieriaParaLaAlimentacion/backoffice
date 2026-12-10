import {
  AlertBadge,
  assessmentBadgeClass,
  type BadgeResult,
} from "@/components/AlertBadge";
import { ASSESSMENT_COPY } from "@/constants/measurements";

/**
 * One classification, colored by its severity. Screen readers also get the
 * severity, which sighted users read from the color.
 */
export default function AssessmentBadge({
  label,
  title,
  wrap,
  ...result
}: BadgeResult & { label: string; title?: string; wrap?: boolean }) {
  return (
    <>
      <AlertBadge
        label={label}
        className={assessmentBadgeClass(result)}
        title={title}
        wrap={wrap}
      />
      {result.severity && (
        <span className="sr-only">
          {ASSESSMENT_COPY.severity[result.severity]}
        </span>
      )}
    </>
  );
}
