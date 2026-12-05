import type { z } from "zod";
import type {
  assessmentFieldsSchema,
  assessmentFiltersSchema,
  assessmentIndicatorSchema,
  assessmentSummarySchema,
} from "@/schemas/measurement-assessment.schema";
import { Sex } from "@/types/subject";

export type AlertSeverity = "critical" | "high" | "medium";

export type AlertType =
  | "severely_wasted"
  | "wasted"
  | "overweight"
  | "obese"
  | "severe_underweight"
  | "underweight"
  | "overweight_risk"
  | "severely_stunted"
  | "stunted"
  | "severely_low_weight_for_age"
  | "low_weight_for_age";

// `underweight` / `severe_underweight` only occur for adults; the rest come from
// the WHO pediatric indicators.
export type NutritionalStatus = "normal" | AlertType;

export type MeasurementAlert = {
  alert_type: AlertType;
  severity: AlertSeverity;
  detail: string;
};

export type AssessmentIndicator = z.infer<typeof assessmentIndicatorSchema>;
export type AssessmentFields = z.infer<typeof assessmentFieldsSchema> & {
  alerts: MeasurementAlert[];
};
export type AssessmentFilters = NonNullable<
  z.infer<typeof assessmentFiltersSchema>
>;
export type AssessmentSummary = NonNullable<
  z.infer<typeof assessmentSummarySchema>
>;
export type AssessmentFilter = {
  indicator: AssessmentIndicator;
  classification?: string;
};

/** Measured values with their results. */
export type MeasuredReading = AssessmentFields & {
  weight_kg: number;
  height_cm: number;
  bmi: number;
};

/** A subject's most recent measurement, in whatever scope the endpoint defines. */
export type LatestMeasurement = AssessmentFields & {
  id: string;
  observation?: string | null;
  measured_at: string;
  weight_kg: number;
  height_cm: number;
  bmi: number;
  establishment: MeasurementEstablishment;
};

export type MeasurementSubject = {
  id: string;
  dni: number;
  sex: Sex;
  name: string;
  last_name: string;
  birth_date: string;
};

export type MeasurementEstablishment = {
  id: string;
  name: string;
  city: string;
  province: string;
};

export type MeasurementResponsible = {
  id: string;
  name: string;
  last_name: string;
};

export type MeasurementListItem = AssessmentFields & {
  id: string;
  measured_at: string;
  weight_kg: number;
  height_cm: number;
  bmi: number;
  subject: MeasurementSubject;
  establishment: MeasurementEstablishment;
  responsible: MeasurementResponsible;
  observation: string | null;
};

export type PaginatedMeasurementsResponse = {
  items: MeasurementListItem[];
  assessment_filters?: AssessmentFilters | null;
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type MeasurementSortOrder =
  | "date_desc"
  | "date_asc"
  | "weight_desc"
  | "weight_asc"
  | "height_desc"
  | "height_asc";

export type EvolutionPoint = AssessmentFields & {
  id?: string;
  measured_at: string;
  weight_kg: number;
  height_cm: number;
  bmi: number;
  // Older API deployments do not expose observations in evolution yet.
  observation?: string | null;
};

export type SubjectEvolutionResponse = {
  subject: MeasurementSubject;
  points: EvolutionPoint[];
};
