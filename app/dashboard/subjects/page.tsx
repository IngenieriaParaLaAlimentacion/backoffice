"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  exportSubjectsAction,
  listSubjectsAction,
  SubjectFilters,
} from "@/services/subject.service";
import { listEstablishmentsAction } from "@/services/establishment.service";
import { SubjectSortOrder, SubjectSummary } from "@/types/subject";
import { EstablishmentResponse } from "@/types/establishment";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import Pagination from "@/components/Pagination";
import ExportButton from "@/components/listings/ExportButton";
import ExportError from "@/components/listings/ExportError";
import { AlertBadgeList } from "@/components/AlertBadge";
import SubjectDetailPanel from "@/components/subjects/SubjectDetailPanel";
import { useCsvExport } from "@/hooks/useCsvExport";
import { EXPORT, EXPORT_FILENAMES } from "@/constants/exports";
import {
  ageInMonths,
  argentineToday,
  formatAgeMonths,
  formatDate,
  formatTimeSinceMeasurement,
  formatTimestampDate,
  EMPTY_VALUE,
} from "@/lib/format";
import { useRenderClock } from "@/hooks/useRenderClock";
import { RELATIVE_MEASUREMENT_TIME } from "@/constants/format";
import {
  CARD_HOVER_CLASS,
  ROW_HOVER_CLASS,
  rowStateClass,
} from "@/components/listings/RowAffordance";
import {
  FilterPanel,
  FiltersToggle,
} from "@/components/listings/FiltersToggle";
import { Loader2, RefreshCw, Search } from "lucide-react";
import {
  SUBJECT_DETAIL_PANEL,
  SUBJECT_INDIGENOUS_FILTER_LABELS,
  SUBJECT_RURAL_FILTER_LABELS,
  SUBJECT_SEX_FILTER_LABELS,
  SUBJECT_SORT_LABELS,
  SUBJECTS_PAGE,
} from "@/constants/subjects";
import { getErrorMessage } from "@/lib/errorMessages";
import { useAssessmentListing } from "@/hooks/useAssessmentListing";
import ViewDetailButton from "@/components/ViewDetailButton";
import { ASSESSMENT_COPY, MEASUREMENTS_PAGE } from "@/constants/measurements";
import MeasurementAssessmentFilters from "@/components/listings/MeasurementAssessmentFilters";
import type { AssessmentFilter } from "@/types/measurement";
import { SELECT_CLASS } from "@/constants/common";

const PAGE_SIZE = 20;

const FILTER_DEBOUNCE_MS = 300;
const ESTABLISHMENTS_PAGE_SIZE = 100;

const SORT_OPTIONS: { value: SubjectSortOrder; label: string }[] = (
  Object.keys(SUBJECT_SORT_LABELS) as SubjectSortOrder[]
).map((value) => ({ value, label: SUBJECT_SORT_LABELS[value] }));

const RURAL_OPTIONS: { value: "" | "true" | "false"; label: string }[] = (
  Object.keys(SUBJECT_RURAL_FILTER_LABELS) as ("" | "true" | "false")[]
).map((value) => ({ value, label: SUBJECT_RURAL_FILTER_LABELS[value] }));

const INDIGENOUS_OPTIONS: { value: "" | "true" | "false"; label: string }[] = (
  Object.keys(SUBJECT_INDIGENOUS_FILTER_LABELS) as ("" | "true" | "false")[]
).map((value) => ({ value, label: SUBJECT_INDIGENOUS_FILTER_LABELS[value] }));

const SEX_OPTIONS: { value: "" | "female" | "male"; label: string }[] = (
  Object.keys(SUBJECT_SEX_FILTER_LABELS) as ("" | "female" | "male")[]
).map((value) => ({ value, label: SUBJECT_SEX_FILTER_LABELS[value] }));

type Filters = {
  assessment: AssessmentFilter | null;
  search: string;
  birthDateFrom: string;
  birthDateTo: string;
  establishmentId: string;
  isRural: "" | "true" | "false";
  isIndigenous: "" | "true" | "false";
  sex: "" | "female" | "male";
};

const EMPTY_FILTERS: Filters = {
  assessment: null,
  search: "",
  birthDateFrom: "",
  birthDateTo: "",
  establishmentId: "",
  isRural: "",
  isIndigenous: "",
  sex: "",
};

/** Maps the page's string-valued filters onto the API's query params. */
function toSubjectFilters(
  filters: Filters,
  sortOrder: SubjectSortOrder,
): SubjectFilters {
  return {
    assessment: filters.assessment ?? undefined,
    search: filters.search || undefined,
    birth_date_from: filters.birthDateFrom || undefined,
    birth_date_to: filters.birthDateTo || undefined,
    establishment_id: filters.establishmentId || undefined,
    is_rural: filters.isRural === "" ? undefined : filters.isRural === "true",
    is_indigenous:
      filters.isIndigenous === "" ? undefined : filters.isIndigenous === "true",
    sex: filters.sex || undefined,
    sort_order: sortOrder,
  };
}

function LatestMeasurementDate({
  value,
  now,
}: {
  value?: string | null;
  now: Date;
}) {
  const elapsed = formatTimeSinceMeasurement(value, now);
  if (!value || elapsed === EMPTY_VALUE) {
    return <span className="text-muted-foreground">{EMPTY_VALUE}</span>;
  }
  return (
    <span className="flex flex-col gap-0.5">
      <span>{formatTimestampDate(value)}</span>
      {/* The date already says "today"; elapsed time only adds to older ones. */}
      {elapsed !== RELATIVE_MEASUREMENT_TIME.today && (
        <span className="text-xs text-muted-foreground">{elapsed}</span>
      )}
    </span>
  );
}

function sexLabel(sex: SubjectSummary["sex"]) {
  return sex === "male"
    ? SUBJECT_DETAIL_PANEL.fields.male
    : SUBJECT_DETAIL_PANEL.fields.female;
}

function LatestMeasurementPlace({
  measurement,
}: {
  measurement: SubjectSummary["latest_measurement"];
}) {
  if (!measurement?.establishment) return null;
  return (
    <span className="block text-xs text-muted-foreground">
      {measurement.establishment.name}
    </span>
  );
}

/** Only the outcome of the latest measurement; its values live in the detail. */
function SubjectStatus({
  measurement,
}: {
  measurement: SubjectSummary["latest_measurement"];
}) {
  if (!measurement) {
    return <AlertBadgeList alerts={[]} hasMeasurement={false} />;
  }
  const { alerts, assessments } = measurement;
  // Without any evaluated indicator, no alerts does not mean healthy.
  if (assessments?.every(({ status }) => status !== "evaluated")) {
    return (
      <span className="text-xs text-muted-foreground">
        {ASSESSMENT_COPY.status.insufficient_data}
      </span>
    );
  }
  return <AlertBadgeList alerts={alerts} />;
}

export default function SubjectsPage() {
  const { makeAuthorizedRequest, makeAuthorizedDownload } = useAuth();

  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const now = useRenderClock(subjects);
  const today = argentineToday(now);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [debouncedFilters, setDebouncedFilters] =
    useState<Filters>(EMPTY_FILTERS);

  const [sortOrder, setSortOrder] = useState<SubjectSortOrder>("name_asc");

  const [establishments, setEstablishments] = useState<EstablishmentResponse[]>(
    [],
  );

  const [reloadKey, setReloadKey] = useState(0);
  const {
    assessmentOptions,
    startRequest,
    invalidateRequest,
    isCurrentRequest,
    acceptResponse,
    handleFilterError,
    canExport,
  } = useAssessmentListing<Filters, SubjectSortOrder>(setFilters);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const {
    isExporting,
    error: exportError,
    clearError: clearExportError,
    runExport,
  } = useCsvExport();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = [
    filters.assessment,
    filters.birthDateFrom,
    filters.birthDateTo,
    filters.establishmentId,
    filters.isRural,
    filters.isIndigenous,
    filters.sex,
  ].filter(Boolean).length;
  const hasActiveFilters =
    activeFilterCount > 0 || filters.search !== EMPTY_FILTERS.search;

  // Debounce filter changes and reset to the first page when they change.
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedFilters(filters);
      setPage(1);
    }, FILTER_DEBOUNCE_MS);

    return () => clearTimeout(timeout);
  }, [filters]);

  // Populate the "Establecimiento" filter once on mount.
  useEffect(() => {
    listEstablishmentsAction(makeAuthorizedRequest, {
      page: 1,
      page_size: ESTABLISHMENTS_PAGE_SIZE,
    })
      .then((data) => setEstablishments(data.items))
      .catch(() => setEstablishments([]));
  }, [makeAuthorizedRequest]);

  const fetchSubjects = useCallback(
    async (
      currentPage: number,
      currentFilters: Filters,
      currentSortOrder: SubjectSortOrder,
    ) => {
      const request = startRequest();

      // Guard an inconsistent range client-side (backend returns 400 otherwise).
      if (
        currentFilters.birthDateFrom &&
        currentFilters.birthDateTo &&
        currentFilters.birthDateFrom > currentFilters.birthDateTo
      ) {
        setSubjects([]);
        setError(SUBJECTS_PAGE.measuredFromAfterToError);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const data = await listSubjectsAction(makeAuthorizedRequest, {
          page: currentPage,
          page_size: PAGE_SIZE,
          ...toSubjectFilters(currentFilters, currentSortOrder),
        });
        if (!isCurrentRequest(request)) return;
        if (
          !acceptResponse(
            currentFilters,
            currentSortOrder,
            data.assessment_filters,
          )
        )
          return;
        setSubjects(data.items);
        setTotal(data.total);
        setTotalPages(data.total_pages);
      } catch (err) {
        if (!isCurrentRequest(request)) return;
        if (handleFilterError(currentFilters.assessment, err)) return;

        setError(getErrorMessage(err, { fallback: SUBJECTS_PAGE.loadError }));
      } finally {
        if (isCurrentRequest(request)) setIsLoading(false);
      }
    },
    [
      makeAuthorizedRequest,
      startRequest,
      isCurrentRequest,
      acceptResponse,
      handleFilterError,
    ],
  );

  useEffect(() => {
    fetchSubjects(page, debouncedFilters, sortOrder);
    return () => {
      invalidateRequest();
    };
  }, [
    fetchSubjects,
    page,
    debouncedFilters,
    sortOrder,
    reloadKey,
    invalidateRequest,
  ]);

  // Reflect changes made elsewhere when the user returns to the tab.
  useEffect(() => {
    const onFocus = () => setReloadKey((k) => k + 1);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const updateFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  // The export asks for exactly the rows the listing is showing.
  const exportFilters = useMemo(
    () => toSubjectFilters(debouncedFilters, sortOrder),
    [debouncedFilters, sortOrder],
  );

  const handleExport = () =>
    runExport(
      () =>
        exportSubjectsAction(
          makeAuthorizedDownload,
          exportFilters,
          assessmentOptions !== null,
        ),
      EXPORT_FILENAMES.subjects,
    );

  const closeDetail = () => {
    setSelectedId(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="flex flex-1 p-4">
      <Card className="flex-1 p-4 md:p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-semibold">{SUBJECTS_PAGE.title}</h1>
            <p className="text-muted-foreground text-sm">
              {SUBJECTS_PAGE.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            <ExportButton
              isExporting={isExporting}
              onClick={handleExport}
              disabled={!canExport(filters, sortOrder, total, isLoading, error)}
              emptyHint={total === 0 ? EXPORT.empty : undefined}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw size={14} />
              {SUBJECTS_PAGE.refresh}
            </Button>
          </div>
        </div>

        <Separator />

        {/* Search + sort (always visible) and collapsible filters (CA2) */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <label
                htmlFor="subjects-search"
                className="text-xs text-muted-foreground"
              >
                {SUBJECTS_PAGE.search}
              </label>
              <div className="relative w-full sm:w-64">
                <Search
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
                  size={16}
                />
                <Input
                  id="subjects-search"
                  value={filters.search}
                  onChange={(e) => updateFilter("search", e.target.value)}
                  placeholder={SUBJECTS_PAGE.searchPlaceholder}
                  className="pl-8"
                />
              </div>
            </div>

            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <label
                htmlFor="subjects-sortLabel"
                className="text-xs text-muted-foreground"
              >
                {SUBJECTS_PAGE.sortLabel}
              </label>
              <select
                id="subjects-sortLabel"
                value={sortOrder}
                onChange={(e) => {
                  setSortOrder(e.target.value as SubjectSortOrder);
                  setPage(1);
                }}
                className={`${SELECT_CLASS} w-full sm:w-56`}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <FiltersToggle
              open={filtersOpen}
              onToggle={() => setFiltersOpen((o) => !o)}
              activeCount={activeFilterCount}
              hasActiveFilters={hasActiveFilters}
              onClear={() => setFilters(EMPTY_FILTERS)}
            />
          </div>

          <FilterPanel open={filtersOpen}>
            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <span
                id="subjects-birthDate"
                className="text-xs text-muted-foreground"
              >
                {SUBJECTS_PAGE.filters.birthDate}
              </span>
              <div
                role="group"
                aria-labelledby="subjects-birthDate"
                className="flex items-center gap-2"
              >
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-muted-foreground">
                    {SUBJECTS_PAGE.filters.from}
                  </span>
                  <Input
                    type="date"
                    value={filters.birthDateFrom}
                    onChange={(e) =>
                      updateFilter("birthDateFrom", e.target.value)
                    }
                    className="w-full sm:w-36"
                  />
                </label>
                <span className="mt-3 text-muted-foreground">–</span>
                <label className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-muted-foreground">
                    {SUBJECTS_PAGE.filters.to}
                  </span>
                  <Input
                    type="date"
                    value={filters.birthDateTo}
                    onChange={(e) =>
                      updateFilter("birthDateTo", e.target.value)
                    }
                    className="w-full sm:w-36"
                  />
                </label>
              </div>
            </div>

            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <label
                htmlFor="subjects-establishment"
                className="text-xs text-muted-foreground"
              >
                {SUBJECTS_PAGE.filters.establishment}
              </label>
              <select
                id="subjects-establishment"
                value={filters.establishmentId}
                onChange={(e) =>
                  updateFilter("establishmentId", e.target.value)
                }
                className={`${SELECT_CLASS} w-full sm:w-48`}
              >
                <option value="">
                  {SUBJECTS_PAGE.filters.allEstablishments}
                </option>
                {establishments.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <label
                htmlFor="subjects-rural"
                className="text-xs text-muted-foreground"
              >
                {SUBJECTS_PAGE.filters.rural}
              </label>
              <select
                id="subjects-rural"
                value={filters.isRural}
                onChange={(e) =>
                  updateFilter("isRural", e.target.value as Filters["isRural"])
                }
                className={`${SELECT_CLASS} w-full sm:w-32`}
              >
                {RURAL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <label
                htmlFor="subjects-indigenous"
                className="text-xs text-muted-foreground"
              >
                {SUBJECTS_PAGE.filters.indigenous}
              </label>
              <select
                id="subjects-indigenous"
                value={filters.isIndigenous}
                onChange={(e) =>
                  updateFilter(
                    "isIndigenous",
                    e.target.value as Filters["isIndigenous"],
                  )
                }
                className={`${SELECT_CLASS} w-full sm:w-32`}
              >
                {INDIGENOUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex w-full flex-col gap-1 sm:w-auto">
              <label
                htmlFor="subjects-sex"
                className="text-xs text-muted-foreground"
              >
                {SUBJECTS_PAGE.filters.sex}
              </label>
              <select
                id="subjects-sex"
                value={filters.sex}
                onChange={(e) =>
                  updateFilter("sex", e.target.value as Filters["sex"])
                }
                className={`${SELECT_CLASS} w-full sm:w-32`}
              >
                {SEX_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            {assessmentOptions && (
              <MeasurementAssessmentFilters
                options={assessmentOptions}
                value={filters.assessment}
                onChange={(assessment) =>
                  updateFilter("assessment", assessment)
                }
              />
            )}
          </FilterPanel>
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
            {SUBJECTS_PAGE.noSubjects}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto rounded-lg border border-border md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 text-muted-foreground text-left [&>th]:whitespace-nowrap [&>th]:px-2 xl:[&>th]:px-3 [&>th]:py-3 [&>th]:font-medium">
                    <th className="w-[24%]">{SUBJECTS_PAGE.columns.subject}</th>
                    <th className="w-[17%]">{SUBJECTS_PAGE.columns.age}</th>
                    <th className="w-[13%]">{SUBJECTS_PAGE.columns.sex}</th>
                    <th className="w-[23%]">
                      {SUBJECTS_PAGE.columns.lastMeasurement}
                    </th>
                    <th className="w-[23%]">{SUBJECTS_PAGE.columns.status}</th>
                    {/* `w-px` leaves this column only what its button needs. */}
                    <th className="w-px">
                      <span className="sr-only">
                        {MEASUREMENTS_PAGE.viewDetail}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {subjects.map((subject) => (
                    <tr
                      key={subject.id}
                      onClick={() => setSelectedId(subject.id)}
                      className={`${ROW_HOVER_CLASS} ${rowStateClass(selectedId === subject.id)} [&>td]:px-2 xl:[&>td]:px-3 [&>td]:py-3 [&>td]:align-top`}
                    >
                      <td>
                        <span className="block font-medium">
                          {subject.name} {subject.last_name}
                        </span>
                        <span className="block whitespace-nowrap text-xs text-muted-foreground">
                          {SUBJECTS_PAGE.dni} {subject.dni}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        <span className="block">
                          {formatAgeMonths(
                            ageInMonths(subject.birth_date, today),
                          )}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {SUBJECTS_PAGE.born} {formatDate(subject.birth_date)}
                        </span>
                      </td>
                      <td>{sexLabel(subject.sex)}</td>
                      <td>
                        <LatestMeasurementDate
                          value={subject.latest_measurement?.measured_at}
                          now={now}
                        />
                        <LatestMeasurementPlace
                          measurement={subject.latest_measurement}
                        />
                      </td>
                      {/* Long labels wrap rather than push the table sideways. */}
                      <td className="[&_span]:!justify-start [&_span]:!whitespace-normal [&_span]:!rounded-md [&_span]:!text-left">
                        <SubjectStatus
                          measurement={subject.latest_measurement}
                        />
                      </td>
                      <td className="w-px !align-middle">
                        <ViewDetailButton
                          onClick={() => setSelectedId(subject.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              role="list"
              aria-label={SUBJECTS_PAGE.title}
              className="flex flex-col gap-2 md:hidden"
            >
              {subjects.map((subject) => (
                <div
                  key={subject.id}
                  role="listitem"
                  onClick={() => setSelectedId(subject.id)}
                  className={`flex flex-col gap-3 rounded-lg border border-border p-3 ${CARD_HOVER_CLASS} ${rowStateClass(selectedId === subject.id)}`}
                >
                  <div>
                    <span className="block text-sm font-medium">
                      {subject.name} {subject.last_name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      <span>
                        {formatAgeMonths(
                          ageInMonths(subject.birth_date, today),
                        )}
                      </span>
                      {` · ${sexLabel(subject.sex)} · ${SUBJECTS_PAGE.dni} ${subject.dni}`}
                    </span>
                  </div>
                  <SubjectStatus measurement={subject.latest_measurement} />
                  <div className="text-sm">
                    <span className="block text-xs text-muted-foreground">
                      {SUBJECTS_PAGE.columns.lastMeasurement}
                    </span>
                    <LatestMeasurementDate
                      value={subject.latest_measurement?.measured_at}
                      now={now}
                    />
                    <LatestMeasurementPlace
                      measurement={subject.latest_measurement}
                    />
                  </div>
                  <ViewDetailButton
                    onClick={() => setSelectedId(subject.id)}
                    className="w-full"
                  />
                </div>
              ))}
            </div>

            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      {/* Detail panel (CA4). No scoped alerts are passed here: the panel reads
          the subject's global latest measurement from GET /subjects/{id}. */}
      <SubjectDetailPanel subjectId={selectedId} onClose={closeDetail} />
    </div>
  );
}
