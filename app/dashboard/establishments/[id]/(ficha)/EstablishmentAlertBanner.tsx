import type { AssessmentSummary } from "@/types/measurement";
import {
  ALERT_TYPE_LABELS,
  ASSESSMENT_INDICATOR_LABELS,
  CLASSIFICATION_SEVERITY,
  assessmentClassificationLabel,
} from "@/constants/measurements";
import { EstablishmentAlertStatus } from "@/types/establishment";
import {
  AlertBadge,
  NORMAL_BADGE_CLASS,
  NUTRITIONAL_STATUS_LABELS,
  SEVERITY_BADGE_CLASS,
  SEVERITY_RANK,
  SEVERITY_TONE,
} from "@/components/AlertBadge";
import { TONE_BANNER_CLASS } from "@/constants/theme";
import { ESTABLISHMENT_DASHBOARD_PAGE as COPY } from "@/constants/establishments";
import { EMPTY_VALUE, formatPercentage } from "@/lib/format";
import { CircleCheck, TriangleAlert } from "lucide-react";

const INDICATOR_ORDER = Object.keys(ASSESSMENT_INDICATOR_LABELS);
const COLUMNS_CLASS = "sm:grid sm:grid-cols-[14rem_7rem_8rem_1fr] sm:gap-3";

type Indicator = AssessmentSummary["indicators"][number];
type Bucket = Indicator["distribution"][number];

const severityOf = ({ classification }: Bucket) =>
  CLASSIFICATION_SEVERITY[classification] ?? null;

function bucketLabel({ classification, classification_label }: Bucket) {
  // A code named differently across ages arrives as "A / B"; one name is enough.
  const label = classification_label?.includes(" / ")
    ? ALERT_TYPE_LABELS[classification as keyof typeof ALERT_TYPE_LABELS]
    : classification_label;
  return assessmentClassificationLabel(classification, label);
}

const amount = ({ count, percentage }: Bucket) =>
  `${count} · ${formatPercentage(percentage)}`;

function IndicatorRow({ indicator, evaluated_count, distribution }: Indicator) {
  const normal = distribution.find((item) => item.classification === "normal");
  const alerting = distribution
    .filter((item) => item !== normal)
    .sort((a, b) => {
      const rank = (item: Bucket) => {
        const severity = severityOf(item);
        return severity ? SEVERITY_RANK[severity] : 0;
      };
      return rank(b) - rank(a);
    });
  const cell = "flex gap-2 sm:block";
  const phoneLabel = "text-muted-foreground sm:hidden";
  return (
    <li className={`flex flex-col gap-1 py-3 text-sm ${COLUMNS_CLASS}`}>
      <span className="font-medium">
        {ASSESSMENT_INDICATOR_LABELS[indicator]}
      </span>
      <span className={cell}>
        <span className={phoneLabel}>{COPY.summaryColumns.evaluated}</span>
        <span>{evaluated_count}</span>
      </span>
      <span className={cell}>
        <span className={phoneLabel}>{COPY.summaryColumns.normal}</span>
        <span>{normal ? amount(normal) : EMPTY_VALUE}</span>
      </span>
      <span className="flex flex-wrap items-start gap-1">
        {alerting.length === 0 && (
          <span className="text-muted-foreground">{EMPTY_VALUE}</span>
        )}
        {alerting.map((item) => {
          const severity = severityOf(item);
          return (
            <AlertBadge
              key={item.classification}
              label={`${bucketLabel(item)} ${amount(item)}`}
              className={
                severity ? SEVERITY_BADGE_CLASS[severity] : NORMAL_BADGE_CLASS
              }
            />
          );
        })}
      </span>
    </li>
  );
}

/**
 * The establishment's state: a headline colored like its map pin, and the
 * distribution of each indicator below it.
 *
 * `severity` is the worst severity present among the subjects — not an average
 * and not a prevalence threshold. One critical case sets the headline to
 * critical even if 98% of subjects are normal, so it is never shown without the
 * counts. Any thresholding is a backend change; do not reimplement it here.
 */
export default function EstablishmentAlertBanner({
  alertStatus,
  assessmentSummary,
}: {
  alertStatus: EstablishmentAlertStatus;
  assessmentSummary?: AssessmentSummary | null;
}) {
  const { severity, total_evaluated, at_risk_count, at_risk_percentage } =
    alertStatus;
  if (total_evaluated === 0) return null;

  const indicators = (assessmentSummary?.indicators ?? [])
    .filter(({ evaluated_count }) => evaluated_count > 0)
    .sort(
      (a, b) =>
        INDICATOR_ORDER.indexOf(a.indicator) -
        INDICATOR_ORDER.indexOf(b.indicator),
    );
  const Icon = severity ? TriangleAlert : CircleCheck;
  const risk =
    COPY.atRisk(at_risk_count, total_evaluated) +
    (at_risk_percentage === null
      ? ""
      : ` (${formatPercentage(at_risk_percentage)})`);

  return (
    <section
      aria-label={COPY.assessmentsTitle}
      className="overflow-hidden rounded-lg border border-border"
    >
      <div
        className={`flex items-start gap-3 border-b px-4 py-3 ${TONE_BANNER_CLASS[severity ? SEVERITY_TONE[severity] : "success"]}`}
      >
        <Icon size={18} className="mt-0.5 shrink-0" />
        <h2 className="text-sm font-medium">
          {severity ? COPY.severityTitles[severity] : COPY.noAlerts}
          {" · "}
          {severity ? risk : COPY.allNormal(total_evaluated)}
        </h2>
      </div>

      {indicators.length > 0 ? (
        <div className="px-4">
          <div
            aria-hidden
            className={`hidden border-b border-border py-2 text-xs text-muted-foreground ${COLUMNS_CLASS}`}
          >
            <span>{COPY.summaryColumns.indicator}</span>
            <span>{COPY.summaryColumns.evaluated}</span>
            <span>{COPY.summaryColumns.normal}</span>
            <span>{COPY.summaryColumns.alerting}</span>
          </div>
          <ul className="divide-y divide-border">
            {indicators.map((item) => (
              <IndicatorRow key={item.indicator} {...item} />
            ))}
          </ul>
        </div>
      ) : (
        // Without a per-indicator summary, show the subjects by their status.
        <div className="flex flex-wrap gap-1 px-4 py-3">
          {alertStatus.distribution.map((item) => (
            <AlertBadge
              key={item.status}
              label={`${NUTRITIONAL_STATUS_LABELS[item.status]} ${item.count} · ${formatPercentage(item.percentage)}`}
              className={
                item.severity
                  ? SEVERITY_BADGE_CLASS[item.severity]
                  : NORMAL_BADGE_CLASS
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
