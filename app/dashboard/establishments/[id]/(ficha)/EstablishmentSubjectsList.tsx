"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useEstablishmentSubjects } from "@/hooks/useEstablishmentSubjects";
import { useCsvExport } from "@/hooks/useCsvExport";
import { exportEstablishmentSubjectsAction } from "@/services/establishment.service";
import ExportButton from "@/components/listings/ExportButton";
import ExportError from "@/components/listings/ExportError";
import { EXPORT, EXPORT_FILENAMES } from "@/constants/exports";
import {
  EstablishmentSubjectListItem,
  EstablishmentSubjectSortOrder,
} from "@/types/establishment";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/Pagination";
import SubjectDetailPanel from "@/components/subjects/SubjectDetailPanel";
import {
  SEVERITY_ROW_CLASS,
  topMeasurementSeverity,
} from "@/components/AlertBadge";
import {
  ESTABLISHMENT_DASHBOARD_PAGE as COPY,
  SUBJECT_SORT_OPTIONS,
} from "@/constants/establishments";
import { formatAgeMonths, formatTimestampDate } from "@/lib/format";
import {
  CARD_HOVER_CLASS,
  ChevronCell,
  ChevronHeaderCell,
  RowChevron,
  ROW_HOVER_CLASS,
  rowStateClass,
} from "@/components/listings/RowAffordance";
import { Loader2, Search } from "lucide-react";
import MeasurementAssessmentList from "@/components/MeasurementAssessmentList";
import { useEstablishmentDashboardContext } from "./layout";
import { SELECT_CLASS } from "@/constants/common";

import MeasurementAssessmentFilters from "@/components/listings/MeasurementAssessmentFilters";

export default function EstablishmentSubjectsList({
  establishmentId,
  establishmentName,
}: {
  establishmentId: string;
  /** Only feeds the fallback filename; the server normally names the file. */
  establishmentName?: string;
}) {
  const { makeAuthorizedDownload } = useAuth();
  const dashboard = useEstablishmentDashboardContext();
  const {
    subjects,
    total,
    page,
    totalPages,
    isLoading,
    error,
    setPage,
    search,
    setSearch,
    assessment,
    setAssessment,
    assessmentOptions,
    canExport,
    exportFilters,
    sortOrder,
    setSortOrder,
  } = useEstablishmentSubjects(establishmentId);

  const {
    isExporting,
    error: exportError,
    clearError: clearExportError,
    runExport,
  } = useCsvExport();

  const handleExport = () =>
    runExport(
      () =>
        exportEstablishmentSubjectsAction(
          makeAuthorizedDownload,
          establishmentId,
          exportFilters,
          assessmentOptions != null || dashboard?.assessment_summary != null,
        ),
      EXPORT_FILENAMES.establishmentSubjects(establishmentName),
    );

  // The row's `id` is the SUBJECT id — `latest_measurement.id` is a different
  // id and is not what the detail panel navigates with.
  const [selectedSubject, setSelectedSubject] =
    useState<EstablishmentSubjectListItem | null>(null);
  const selectedSubjectId = selectedSubject?.id ?? null;
  const selected =
    subjects.find((s) => s.id === selectedSubjectId) ?? selectedSubject;

  const columns = COPY.subjectColumns;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold">{COPY.subjectsTitle}</h2>
          <p className="text-muted-foreground text-sm">
            {COPY.subjectsSubtitle(total)}
          </p>
        </div>
        <ExportButton
          isExporting={isExporting}
          onClick={handleExport}
          disabled={!canExport}
          emptyHint={total === 0 ? EXPORT.empty : undefined}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label className="text-xs text-muted-foreground">{COPY.search}</label>
          <div className="relative w-full sm:w-64">
            <Search
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              size={16}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={COPY.subjectsSearchPlaceholder}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label className="text-xs text-muted-foreground">{COPY.sortBy}</label>
          <select
            value={sortOrder}
            onChange={(e) =>
              setSortOrder(e.target.value as EstablishmentSubjectSortOrder)
            }
            className={`${SELECT_CLASS} w-full sm:w-56`}
          >
            {SUBJECT_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        {assessmentOptions && (
          <MeasurementAssessmentFilters
            options={assessmentOptions}
            value={assessment}
            onChange={setAssessment}
          />
        )}
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {exportError && (
        <ExportError message={exportError} onDismiss={clearExportError} />
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="animate-spin text-muted-foreground" size={28} />
        </div>
      ) : subjects.length === 0 ? (
        <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
          {COPY.noSubjects}
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-border md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 text-muted-foreground text-left">
                  <th className="px-4 py-3 font-medium">{columns.name}</th>
                  <th className="px-4 py-3 font-medium">{columns.dni}</th>
                  <th className="px-4 py-3 font-medium">{columns.age}</th>
                  <th className="px-4 py-3 font-medium">
                    {columns.measuredAt}
                  </th>
                  <th className="px-4 py-3 font-medium">{columns.weight}</th>
                  <th className="px-4 py-3 font-medium">{columns.height}</th>
                  <th className="px-4 py-3 font-medium">{columns.bmi}</th>
                  <th className="px-4 py-3 font-medium">{columns.status}</th>
                  <ChevronHeaderCell />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {subjects.map((subject) => {
                  const severity = topMeasurementSeverity(
                    subject.latest_measurement,
                  );
                  const isSelected = selectedSubjectId === subject.id;
                  return (
                    <tr
                      key={subject.id}
                      onClick={() => setSelectedSubject(subject)}
                      className={`${ROW_HOVER_CLASS} ${rowStateClass(isSelected, severity ? SEVERITY_ROW_CLASS[severity] : undefined)}`}
                    >
                      <td className="px-4 py-3 font-medium">
                        {subject.name} {subject.last_name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {subject.dni}
                      </td>
                      <td className="px-4 py-3">
                        {formatAgeMonths(subject.age_months)}
                      </td>
                      <td className="px-4 py-3">
                        {formatTimestampDate(
                          subject.latest_measurement.measured_at,
                        )}
                        {subject.measurement_count > 1 && (
                          <span className="text-muted-foreground">
                            {" "}
                            ({subject.measurement_count})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {subject.latest_measurement.weight_kg} kg
                      </td>
                      <td className="px-4 py-3">
                        {subject.latest_measurement.height_cm} cm
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {subject.latest_measurement.bmi}
                      </td>
                      <td className="px-4 py-3">
                        <MeasurementAssessmentList
                          alerts={subject.latest_measurement.alerts}
                          assessments={subject.latest_measurement.assessments}
                          scopeLabel={COPY.subjectScopeLabel}
                        />
                      </td>
                      <ChevronCell />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2 md:hidden">
            {subjects.map((subject) => {
              const severity = topMeasurementSeverity(
                subject.latest_measurement,
              );
              const isSelected = selectedSubjectId === subject.id;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => setSelectedSubject(subject)}
                  className={`flex flex-col gap-2 rounded-lg border border-border p-3 text-left ${CARD_HOVER_CLASS} ${rowStateClass(isSelected, severity ? SEVERITY_ROW_CLASS[severity] : undefined)}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium">
                      {subject.name} {subject.last_name}
                      <span className="text-muted-foreground">
                        {" "}
                        ({subject.dni})
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
                      {formatTimestampDate(
                        subject.latest_measurement.measured_at,
                      )}
                      <RowChevron />
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{formatAgeMonths(subject.age_months)}</span>
                    <span>
                      <span className="font-medium text-foreground">
                        {subject.latest_measurement.weight_kg}
                      </span>{" "}
                      kg
                    </span>
                    <span>
                      <span className="font-medium text-foreground">
                        {subject.latest_measurement.height_cm}
                      </span>{" "}
                      cm
                    </span>
                    <span>
                      IMC{" "}
                      <span className="font-medium text-foreground">
                        {subject.latest_measurement.bmi}
                      </span>
                    </span>
                  </div>

                  <div className="w-fit">
                    <MeasurementAssessmentList
                      alerts={subject.latest_measurement.alerts}
                      assessments={subject.latest_measurement.assessments}
                      scopeLabel={COPY.subjectScopeLabel}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      <SubjectDetailPanel
        subjectId={selectedSubjectId}
        onClose={() => setSelectedSubject(null)}
        scopedMeasurement={selected?.latest_measurement ?? null}
        measurementScopeLabel={COPY.subjectScopeLabel}
      />
    </div>
  );
}
