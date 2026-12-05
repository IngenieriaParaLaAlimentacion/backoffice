import MeasureReading, { MEASURES } from "@/components/MeasureReading";
import ViewDetailButton from "@/components/ViewDetailButton";
import {
  CARD_HOVER_CLASS,
  ROW_HOVER_CLASS,
  rowStateClass,
} from "@/components/listings/RowAffordance";
import { MEASUREMENTS_PAGE } from "@/constants/measurements";
import { formatAgeMonths } from "@/lib/format";
import type { AssessmentFields } from "@/types/measurement";
import type { Sex } from "@/types/subject";

export type MeasurementRow = {
  key: string;
  name: string;
  /** Second line under the name: who was measured. */
  summary: string;
  reading: AssessmentFields & {
    weight_kg: number;
    height_cm: number;
    bmi: number;
  };
  date: string;
  /** Second line under the date, such as where it was taken. */
  dateDetail?: string;
  isSelected: boolean;
  onOpen: () => void;
};

export function subjectSummary(ageMonths: number | null, sex: Sex) {
  const label =
    sex === "male"
      ? MEASUREMENTS_PAGE.detail.sexMale
      : MEASUREMENTS_PAGE.detail.sexFemale;
  return `${formatAgeMonths(ageMonths)} · ${label}`;
}

/** Measurements with each result under its measure: a table, or cards on phones. */
export default function MeasurementTable({
  rows,
  dateColumn,
  label,
}: {
  rows: MeasurementRow[];
  dateColumn: string;
  label: string;
}) {
  return (
    <>
      <div className="hidden overflow-auto max-h-[70vh] rounded-lg border border-border md:block">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-muted text-muted-foreground text-left [&>th]:sticky [&>th]:top-0 [&>th]:whitespace-nowrap [&>th]:px-3 [&>th]:py-3 [&>th]:font-medium">
              <th>{MEASUREMENTS_PAGE.columns.subject}</th>
              {MEASURES.map((measure) => (
                <th key={measure}>{MEASUREMENTS_PAGE.shortColumns[measure]}</th>
              ))}
              <th>{dateColumn}</th>
              <th className="w-px">
                <span className="sr-only">{MEASUREMENTS_PAGE.viewDetail}</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr
                key={row.key}
                onClick={row.onOpen}
                className={`${ROW_HOVER_CLASS} ${rowStateClass(row.isSelected)} [&>td]:px-3 [&>td]:py-3 [&>td]:align-top`}
              >
                <td>
                  <span className="block font-medium">{row.name}</span>
                  <span className="block whitespace-nowrap text-xs text-muted-foreground">
                    {row.summary}
                  </span>
                </td>
                {MEASURES.map((measure) => (
                  <td key={measure}>
                    <MeasureReading
                      measurement={row.reading}
                      measure={measure}
                    />
                  </td>
                ))}
                <td>
                  <span className="block">{row.date}</span>
                  {row.dateDetail && (
                    <span className="block text-xs text-muted-foreground">
                      {row.dateDetail}
                    </span>
                  )}
                </td>
                <td className="w-px !align-middle">
                  <ViewDetailButton onClick={row.onOpen} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        role="list"
        aria-label={label}
        className="flex flex-col gap-2 md:hidden"
      >
        {rows.map((row) => (
          <div
            key={row.key}
            role="listitem"
            onClick={row.onOpen}
            className={`flex flex-col gap-3 rounded-lg border border-border p-3 ${CARD_HOVER_CLASS} ${rowStateClass(row.isSelected)}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-sm font-medium">{row.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {row.summary}
                </span>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">
                {row.date}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {MEASURES.map((measure) => (
                <div key={measure} className="min-w-0">
                  <span className="block text-[11px] text-muted-foreground">
                    {MEASUREMENTS_PAGE.shortColumns[measure]}
                  </span>
                  <MeasureReading measurement={row.reading} measure={measure} />
                </div>
              ))}
            </div>

            {row.dateDetail && (
              <div className="text-xs text-muted-foreground">
                {row.dateDetail}
              </div>
            )}

            <ViewDetailButton onClick={row.onOpen} className="w-full" />
          </div>
        ))}
      </div>
    </>
  );
}
