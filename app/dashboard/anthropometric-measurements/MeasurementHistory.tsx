import MeasurementAssessmentList from "@/components/MeasurementAssessmentList";
import MeasurementEvolutionChart from "@/components/MeasurementEvolutionChart";
import { MEASUREMENTS_PAGE } from "@/constants/measurements";
import { formatTimestamp } from "@/lib/format";
import type { SubjectEvolutionResponse } from "@/types/measurement";
import MeasurementObservation from "@/components/MeasurementObservation";

/** The evolution chart and, with several measurements, each one, newest first. */
export default function MeasurementHistory({
  points,
}: {
  points: SubjectEvolutionResponse["points"];
}) {
  const newestFirst = [...points].sort(
    (a, b) => Date.parse(b.measured_at) - Date.parse(a.measured_at),
  );
  return (
    <section
      aria-label={MEASUREMENTS_PAGE.detail.historyTitle}
      className="flex flex-col gap-3"
    >
      <h2 className="text-sm font-medium">
        {MEASUREMENTS_PAGE.detail.historyTitle}
      </h2>
      <section
        aria-label={MEASUREMENTS_PAGE.detail.chartTitle}
        className="flex flex-col gap-2"
      >
        <span className="text-xs text-muted-foreground">
          {MEASUREMENTS_PAGE.detail.chartTitle}
        </span>
        <MeasurementEvolutionChart points={points} />
      </section>
      {points.length > 1 && (
        <ol className="flex flex-col divide-y divide-border">
          {newestFirst.map((point, index) => (
            <li
              key={point.id ?? `${point.measured_at}-${index}`}
              className="flex min-w-0 flex-col gap-1.5 py-3 text-sm"
            >
              <time className="font-medium" dateTime={point.measured_at}>
                {formatTimestamp(point.measured_at)}
              </time>
              <span className="text-xs text-muted-foreground">
                {point.weight_kg} kg · {point.height_cm} cm ·{" "}
                {MEASUREMENTS_PAGE.shortColumns.bmi} {point.bmi}
              </span>
              <MeasurementAssessmentList
                alerts={point.alerts}
                assessments={point.assessments}
              />
              {point.observation?.trim() && (
                <MeasurementObservation
                  observation={point.observation}
                  compact={false}
                />
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
