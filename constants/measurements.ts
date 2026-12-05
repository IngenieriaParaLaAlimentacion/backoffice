import { NOT_AVAILABLE } from "@/constants/common";
import type {
  AlertSeverity,
  AlertType,
  AssessmentIndicator,
  NutritionalStatus,
  MeasurementSortOrder,
} from "@/types/measurement";

export const MEASUREMENT_SORT_LABELS: Record<MeasurementSortOrder, string> = {
  date_desc: "Fecha (más reciente)",
  date_asc: "Fecha (más antigua)",
  weight_desc: "Peso (mayor)",
  weight_asc: "Peso (menor)",
  height_desc: "Talla (mayor)",
  height_asc: "Talla (menor)",
};

/** Age bounds accepted by the measurements listing (backend: `ge=0, le=150`). */
export const MIN_AGE = 0;
export const MAX_AGE = 150;

export const MEASUREMENTS_PAGE = {
  title: "Mediciones antropométricas",
  subtitle: "Peso, talla y fecha de relevamiento de los sujetos",
  refresh: "Actualizar",
  sortLabel: "Ordenar por",
  noMeasurements: "No hay mediciones",
  listLabel: "Mediciones",
  noObservation: NOT_AVAILABLE,
  viewDetail: "Ver detalle",
  shortColumns: { weight: "Peso", height: "Talla", bmi: "IMC" },
  minAgeGreaterThanMaxError: "La edad mínima no puede ser mayor que la máxima.",
  invalidAgeError: `La edad debe ser un número entero entre ${MIN_AGE} y ${MAX_AGE}.`,
  measuredFromAfterToError:
    "La fecha desde no puede ser posterior a la fecha hasta.",
  loadError: "Error al cargar mediciones",
  evolutionError: "Error al cargar la evolución del sujeto",
  filters: {
    city: "Ciudad",
    province: "Provincia",
    measuredDate: "Fecha de relevamiento",
    from: "Desde",
    to: "Hasta",
    age: "Edad",
    min: "Mín.",
    max: "Máx.",
  },
  columns: {
    weight: "Peso (kg)",
    height: "Talla (cm)",
    bmi: "IMC",
    date: "Fecha",
    dateAndEstablishment: "Fecha y comedor",
    subject: "Sujeto",
    establishment: "Comedor",
    responsible: "Responsable",
    alerts: "Evaluación",
    observation: "Observación",
  },
  evolutionDefaultTitle: "Evolución",
  detail: {
    dni: "Documento de identidad",
    sex: "Sexo",
    sexMale: "Masculino",
    sexFemale: "Femenino",
    birthDate: "Fecha de nacimiento",
    age: "Edad",
    measurementsCount: "Mediciones",
    chartTitle: "Evolución de peso y talla",
    selectedMeasurement: "Medición seleccionada",
    historyTitle: "Historial de mediciones",
  },
} as const;

export const ASSESSMENT_INDICATOR_LABELS: Record<AssessmentIndicator, string> =
  {
    length_for_age: "Longitud para la edad",
    weight_for_age: "Peso para la edad",
    bmi_for_age: "IMC para la edad",
    height_for_age: "Talla para la edad",
    adult_bmi: "IMC adulto",
  };

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  severely_wasted: "Emaciación severa",
  wasted: "Emaciación",
  overweight: "Sobrepeso",
  obese: "Obesidad",
  severe_underweight: "Bajo peso severo",
  underweight: "Bajo peso",
  overweight_risk: "Posible riesgo de sobrepeso",
  severely_stunted: "Baja talla severa",
  stunted: "Baja talla",
  severely_low_weight_for_age: "Bajo peso severo para la edad",
  low_weight_for_age: "Bajo peso para la edad",
};

export const NUTRITIONAL_STATUS_LABELS: Record<NutritionalStatus, string> = {
  ...ALERT_TYPE_LABELS,
  normal: "Normal",
};

const CLASSIFICATION_LABELS = new Map(
  Object.entries({
    ...NUTRITIONAL_STATUS_LABELS,
    low: "Bajo",
    high: "Alto",
  }),
);

export function assessmentClassificationLabel(
  code: string,
  label?: string | null,
) {
  const known = CLASSIFICATION_LABELS.get(code);
  // A code named differently across ages arrives as "A / B"; one name is enough.
  if (label?.includes(" / ") && known) return known;
  return label ?? known ?? code.replaceAll("_", " ");
}

// The summary distribution carries no severity; this mirrors the backend's.
export const CLASSIFICATION_SEVERITY: Partial<Record<string, AlertSeverity>> = {
  severely_wasted: "critical",
  severely_stunted: "critical",
  severely_low_weight_for_age: "critical",
  severe_underweight: "critical",
  wasted: "high",
  stunted: "high",
  low_weight_for_age: "high",
  underweight: "high",
  obese: "high",
  overweight: "medium",
  overweight_risk: "medium",
};

export const ASSESSMENT_COPY = {
  indicatorFilter: "Indicador",
  classificationFilter: "Clasificación",
  allIndicators: "Todos los indicadores",
  allClassifications: "Todas las clasificaciones",
  empty: "Sin resultados de evaluación",
  status: {
    insufficient_data: "Sin datos suficientes",
    not_applicable: "No aplica",
  },
  severity: {
    critical: "Alerta crítica",
    high: "Alerta alta",
    medium: "Alerta media",
  },
  score: (value: string) => `Z ${value}`,
};
