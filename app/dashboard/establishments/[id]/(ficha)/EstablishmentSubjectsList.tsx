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
  ESTABLISHMENT_DASHBOARD_PAGE as COPY,
  SUBJECT_SORT_OPTIONS,
} from "@/constants/establishments";
import { ageInMonths, argentineToday, formatTimestampDate } from "@/lib/format";
import MeasurementTable, {
  subjectSummary,
} from "@/components/MeasurementTable";
import { Loader2, Search } from "lucide-react";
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
          <label
            htmlFor="roster-search"
            className="text-xs text-muted-foreground"
          >
            {COPY.search}
          </label>
          <div className="relative w-full sm:w-64">
            <Search
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              size={16}
            />
            <Input
              id="roster-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={COPY.subjectsSearchPlaceholder}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex w-full flex-col gap-1 sm:w-auto">
          <label
            htmlFor="roster-sortBy"
            className="text-xs text-muted-foreground"
          >
            {COPY.sortBy}
          </label>
          <select
            id="roster-sortBy"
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
          <MeasurementTable
            label={COPY.subjectsTitle}
            dateColumn={COPY.subjectColumns.measuredAt}
            rows={subjects.map((subject) => ({
              key: subject.id,
              name: `${subject.name} ${subject.last_name}`,
              // Age when measured, which is what decided the indicators.
              summary: subjectSummary(
                ageInMonths(
                  subject.birth_date,
                  argentineToday(
                    new Date(subject.latest_measurement.measured_at),
                  ),
                ),
                subject.sex,
              ),
              reading: subject.latest_measurement,
              date: formatTimestampDate(subject.latest_measurement.measured_at),
              dateDetail:
                subject.measurement_count > 1
                  ? COPY.measurementCount(subject.measurement_count)
                  : undefined,
              isSelected: selectedSubjectId === subject.id,
              onOpen: () => setSelectedSubject(subject),
            }))}
          />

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
