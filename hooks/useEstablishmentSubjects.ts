import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { listEstablishmentSubjectsAction } from "@/services/establishment.service";
import {
  EstablishmentSubjectListItem,
  EstablishmentSubjectSortOrder,
} from "@/types/establishment";
import {
  ESTABLISHMENT_DASHBOARD_PAGE,
  FILTER_DEBOUNCE_MS,
  PAGE_SIZE,
} from "@/constants/establishments";
import { getErrorMessage } from "@/lib/errorMessages";

import { useAssessmentListing } from "@/hooks/useAssessmentListing";
import type { AssessmentFilter } from "@/types/measurement";

type Filters = { search: string; assessment: AssessmentFilter | null };
const EMPTY_FILTERS: Filters = { search: "", assessment: null };

export function useEstablishmentSubjects(establishmentId: string) {
  const { makeAuthorizedRequest } = useAuth();

  const [subjects, setSubjects] = useState<EstablishmentSubjectListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(EMPTY_FILTERS);
  const {
    assessmentOptions,
    startRequest,
    invalidateRequest,
    isCurrentRequest,
    acceptResponse,
    handleFilterError,
    canExport,
  } = useAssessmentListing<Filters, EstablishmentSubjectSortOrder>(setFilters);
  const [sortOrder, setSortOrder] =
    useState<EstablishmentSubjectSortOrder>("measured_at_desc");

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedFilters(filters);
      setPage(1);
    }, FILTER_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [filters]);

  const fetchSubjects = useCallback(
    async (
      currentPage: number,
      currentFilters: Filters,
      currentSortOrder: EstablishmentSubjectSortOrder,
    ) => {
      const request = startRequest();
      setIsLoading(true);
      setError(null);
      try {
        const data = await listEstablishmentSubjectsAction(
          makeAuthorizedRequest,
          establishmentId,
          {
            page: currentPage,
            page_size: PAGE_SIZE,
            search: currentFilters.search || undefined,
            assessment: currentFilters.assessment,
            sort_order: currentSortOrder,
          },
        );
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
        if (
          !isCurrentRequest(request) ||
          handleFilterError(currentFilters.assessment, err)
        )
          return;
        setError(
          getErrorMessage(err, {
            fallback: ESTABLISHMENT_DASHBOARD_PAGE.subjectsError,
          }),
        );
      } finally {
        if (isCurrentRequest(request)) setIsLoading(false);
      }
    },
    [
      makeAuthorizedRequest,
      establishmentId,
      startRequest,
      isCurrentRequest,
      acceptResponse,
      handleFilterError,
    ],
  );

  useEffect(() => {
    fetchSubjects(page, debouncedFilters, sortOrder);
    return invalidateRequest;
  }, [fetchSubjects, page, debouncedFilters, sortOrder, invalidateRequest]);

  const changeSortOrder = (next: EstablishmentSubjectSortOrder) => {
    setSortOrder(next);
    setPage(1);
  };

  return {
    subjects,
    total,
    page,
    totalPages,
    isLoading,
    error,
    setPage,
    search: filters.search,
    setSearch: (search: string) =>
      setFilters((previous) => ({ ...previous, search })),
    assessment: filters.assessment,
    setAssessment: (assessment: AssessmentFilter | null) =>
      setFilters((previous) => ({ ...previous, assessment })),
    assessmentOptions,
    canExport: canExport(filters, sortOrder, total, isLoading, error),
    exportFilters: {
      search: filters.search || undefined,
      assessment: filters.assessment,
      sort_order: sortOrder,
    },
    sortOrder,
    setSortOrder: changeSortOrder,
  };
}
