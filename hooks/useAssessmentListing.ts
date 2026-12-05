import {
  useCallback,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { assessmentFilterSupported } from "@/components/listings/MeasurementAssessmentFilters";
import { ApiError, ERROR_TYPES } from "@/lib/apiError";
import type { AssessmentFilter, AssessmentFilters } from "@/types/measurement";

export function useAssessmentListing<
  Filters extends { assessment: AssessmentFilter | null },
  SortOrder,
>(setFilters: Dispatch<SetStateAction<Filters>>) {
  const requestSequence = useRef(0);
  const [assessmentOptions, setAssessmentOptions] =
    useState<AssessmentFilters | null>(null);
  const [visibleQuery, setVisibleQuery] = useState<{
    filters: Filters;
    sortOrder: SortOrder;
  } | null>(null);

  const startRequest = useCallback(() => ++requestSequence.current, []);
  const invalidateRequest = useCallback(() => {
    requestSequence.current += 1;
  }, []);
  const isCurrentRequest = useCallback(
    (request: number) => request === requestSequence.current,
    [],
  );

  const clearStaleAssessment = useCallback(
    (filter: AssessmentFilter) => {
      setFilters((previous) =>
        previous.assessment === filter
          ? { ...previous, assessment: null }
          : previous,
      );
    },
    [setFilters],
  );

  const acceptResponse = useCallback(
    (
      filters: Filters,
      sortOrder: SortOrder,
      options: AssessmentFilters | null | undefined,
    ) => {
      setAssessmentOptions(options ?? null);
      if (
        filters.assessment &&
        !assessmentFilterSupported(filters.assessment, options)
      ) {
        clearStaleAssessment(filters.assessment);
        return false;
      }
      setVisibleQuery({ filters, sortOrder });
      return true;
    },
    [clearStaleAssessment],
  );

  const handleFilterError = useCallback(
    (filter: AssessmentFilter | null, error: unknown) => {
      if (
        filter &&
        error instanceof ApiError &&
        error.type === ERROR_TYPES.FILTER_NOT_APPLICABLE
      ) {
        clearStaleAssessment(filter);
        return true;
      }
      return false;
    },
    [clearStaleAssessment],
  );

  const canExport = (
    filters: Filters,
    sortOrder: SortOrder,
    total: number,
    loading: boolean,
    error: string | null,
  ) =>
    !loading &&
    !error &&
    total > 0 &&
    visibleQuery?.filters === filters &&
    visibleQuery.sortOrder === sortOrder;

  return {
    assessmentOptions,
    startRequest,
    invalidateRequest,
    isCurrentRequest,
    acceptResponse,
    handleFilterError,
    canExport,
  };
}
