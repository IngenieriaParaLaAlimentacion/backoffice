import { ERROR_TYPES } from "@/lib/apiError";
import { NutritionReportSortOrder } from "@/types/nutritionReport";
import { AiDisabledScope } from "@/types/system";

/** Backend errors of the nutrition report screen, keyed by `type`. */
export const NUTRITION_REPORT_ERROR_MESSAGES: Record<string, string> = {
  [ERROR_TYPES.NUTRITION_REPORT_MONTH_NOT_OVER]:
    "Ese mes todavía no terminó. Elegí un mes ya cerrado para generar el reporte.",
  [ERROR_TYPES.NUTRITION_REPORT_NOT_FOUND]:
    "Todavía no se generó el reporte de ese mes.",
  [ERROR_TYPES.NUTRITION_REPORT_SUMMARY_UNAVAILABLE]:
    "El texto del reporte no está disponible, por eso no se puede descargar. Volvé a generar el reporte para que se redacte el texto.",
  [ERROR_TYPES.NUTRITION_REPORT_CONVERSION_UNAVAILABLE]:
    "No hay datos suficientes para calcular el reporte: ninguno de los alimentos recibidos en el mes se puede convertir a gramos.",
  [ERROR_TYPES.NUTRITION_REPORT_GENERATION_TIMEOUT]:
    "Generar el reporte tardó más de lo permitido y no se guardó nada. Podés volver a intentarlo.",
  // Only when `scope` is missing or unknown; see the per-scope copy below.
  [ERROR_TYPES.AI_DISABLED]:
    "Un administrador apagó la IA, así que por ahora no se pueden generar reportes nuevos ni volver a redactar su texto. Los reportes ya guardados se pueden seguir leyendo y descargando.",
};

/**
 * `/errors/ai/disabled` is an admin's decision, not a provider failure like
 * the quota: it says which switch is off, and waiting won't fix it.
 */
export const NUTRITION_REPORT_AI_DISABLED_MESSAGES: Record<
  AiDisabledScope,
  string
> = {
  global:
    "Un administrador apagó la IA en toda la plataforma, así que por ahora no se pueden generar reportes nuevos ni volver a redactar su texto. Los reportes ya guardados se pueden seguir leyendo y descargando.",
  establishment:
    "La IA está apagada para este establecimiento, así que por ahora no se pueden generar reportes nuevos ni volver a redactar su texto. Los reportes ya guardados se pueden seguir leyendo y descargando.",
};

/** The AI quota and the attempts limit read the same to the user. */
export const NUTRITION_REPORT_LIMIT_ERROR_TYPES: string[] = [
  ERROR_TYPES.AI_QUOTA_EXHAUSTED,
  ERROR_TYPES.RATE_LIMITED,
];

export const NUTRITION_REPORT_LIMIT_MESSAGE = (wait?: string) =>
  wait
    ? `Se alcanzó el límite de uso para generar reportes. Podés volver a intentarlo en ${wait}.`
    : "Se alcanzó el límite de uso para generar reportes. Volvé a intentar más tarde.";

export const NUTRITION_REPORT_FALLBACK_ERROR =
  "No se pudo completar la operación con el reporte nutricional. Volvé a intentar en unos minutos.";

/** A report month as the API writes it: "YYYY-MM", with a real month. */
export const REPORT_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Rows of the saved-reports list per page. */
export const NUTRITION_REPORT_LIST_PAGE_SIZE = 12;

/** Used only when the response carries no `Content-Disposition`. */
export const NUTRITION_REPORT_PDF_FALLBACK_FILENAME = (month: string) =>
  `reporte-nutricional-${month}.pdf`;

const NUTRITION_REPORT_TAB_PATH = "nutrition-report";

export const nutritionReportListHref = (establishmentId: string) =>
  `/dashboard/establishments/${establishmentId}/${NUTRITION_REPORT_TAB_PATH}`;

export const nutritionReportHref = (establishmentId: string, month: string) =>
  `${nutritionReportListHref(establishmentId)}/${month}`;

/** Wording the list, the dialog and the report screen all use. */
export const NUTRITION_REPORT_SHARED_COPY = {
  retry: "Reintentar",
  generating: "Generando…",
  viewReport: "Ver reporte",
  downloadPdf: "Descargar PDF",
  recalculate: "Volver a calcular",
  pdfBlockedHint:
    "El texto del reporte no está disponible: volvé a generarlo para poder descargar el PDF.",
} as const;

export const NUTRITION_REPORT_PAGE = {
  ...NUTRITION_REPORT_SHARED_COPY,
  subtitle: (total: number) =>
    total === 1 ? "1 reporte generado" : `${total} reportes generados`,
  newReport: "Generar nuevo reporte",
  empty:
    "Todavía no se generó ningún reporte para este comedor. Generá el primero con el botón de arriba.",
  createdAt: "Generado el",
  summaryStatus: {
    generated: "Completo",
    unavailable: "Sin texto",
    not_applicable: "Sin datos",
  },
  sortLabel: "Ordenar reportes",
  sortOptions: [
    { value: "month_desc", label: "Más recientes primero" },
    { value: "month_asc", label: "Más antiguos primero" },
  ] as { value: NutritionReportSortOrder; label: string }[],
  actionsMenuLabel: "Más acciones",
  recalculated: (month: string) => `Se completó el reporte de ${month}.`,
} as const;

/** How long a generation may take before the dialog explains the wait. */
export const NUTRITION_REPORT_SLOW_HINT_MS = 3000;

export const NUTRITION_REPORT_DIALOG = {
  ...NUTRITION_REPORT_SHARED_COPY,
  title: "Generar nuevo reporte",
  description: "Elegí el mes del que querés el reporte.",
  monthLabel: "Mes del reporte",
  generate: "Generar reporte",
  generated: "Reporte generado.",
  opening: "Abriendo reporte…",
  generatingHint:
    "Generar el reporte puede tardar un momento. No cierres esta pantalla.",
  cancel: "Cancelar",
  close: "Cerrar",
} as const;

export const NUTRITION_REPORT_DETAIL = {
  ...NUTRITION_REPORT_SHARED_COPY,
  back: "Volver a reportes",
  title: (month: string) => `Reporte nutricional de ${month}`,
  notGenerated: "Todavía no se generó el reporte de este mes.",
  regenerateText: "Regenerar texto",
  recalculating: "Calculando…",
  noDataHint:
    "Si se cargaron ingresos de alimentos después de generar este reporte, podés volver a calcularlo.",
  noData:
    "Sin datos: el comedor no tuvo ingresos de alimentos en este mes, por eso no hay déficits para mostrar.",
  summaryUnavailable:
    "El texto redactado por la IA no está disponible. Los datos calculados se muestran igual; podés volver a generar el texto.",
  downloading: "Descargando…",
  indicatorLabel: "Adecuación media del mes",
  energyLabel: "Energía total que ingresó",
  overviewTitle: "Resumen",
  conclusionTitle: "Conclusión",
} as const;

export const NUTRITION_REPORT_SECTIONS = {
  nutrients: {
    title: "Nutrientes",
    subtitle: (profile: string | null) =>
      `Aporte por cada 1.000 kcal de lo que llegó al comedor, frente a la referencia${profile ? ` para ${profile}` : ""}. Por debajo de 2/3 de la referencia, el nutriente está en riesgo.`,
    columns: {
      nutrient: "Nutriente",
      reference: "Referencia",
      minimum: "Mínimo (2/3)",
      amount: "Aporte",
      adequacy: "Adecuación",
      status: "Estado",
    },
    atRisk: "En riesgo",
    adequate: "Adecuado",
  },
  macros: {
    title: "Macronutrientes",
    subtitle: "Porcentaje de la energía que aporta cada uno.",
    columns: {
      macro: "Macronutriente",
      share: "% de la energía",
      range: "Rango recomendado",
      status: "Estado",
    },
    inRange: "Dentro del rango",
    outOfRange: "Fuera del rango",
    range: (min: string, max: string) => `${min} a ${max}`,
  },
  gapa: {
    title: "Grupos de alimentos (GAPA)",
    subtitle: "Porcentaje de la energía que aporta cada grupo.",
    columns: { group: "Grupo", share: "% de la energía", status: "Estado" },
    present: "Presente",
    missing: "Ausente",
    missingSummary: (groups: string[]) =>
      groups.length === 1
        ? `Grupo ausente: ${groups[0]}.`
        : `Grupos ausentes: ${groups.join(", ")}.`,
  },
  limits: {
    title: "Otros nutrientes",
    subtitle:
      "Aporte por cada 1.000 kcal de lo que llegó al comedor. Se muestran como información, sin valor de referencia.",
    columns: { nutrient: "Nutriente", amount: "Aporte por 1.000 kcal" },
  },
  suggested: {
    title: "Alimentos sugeridos",
    subtitle:
      "Los alimentos que mejor cubren cada nutriente en riesgo, por cada 100 kcal.",
    per100kcal: (amount: string) => `${amount} cada 100 kcal`,
  },
  excluded: {
    one: (name: string) =>
      `Un alimento quedó afuera del cálculo porque no se puede convertir a gramos: ${name}.`,
    many: (names: string[]) =>
      `Estos alimentos quedaron afuera del cálculo porque no se pueden convertir a gramos: ${names.join(", ")}.`,
  },
  limitations: {
    title: "Limitaciones de los datos",
  },
} as const;

/** The backend sends the code of the reference profile, not a name for it. */
const NUTRITION_REPORT_REFERENCE_PROFILES: Record<string, string> = {
  nino_7_9: "niños y niñas de 7 a 9 años",
};

/** Who a report's reference is for, or `null` for a code this screen doesn't know. */
export const nutritionReportReferenceProfile = (code: string) =>
  NUTRITION_REPORT_REFERENCE_PROFILES[code] ?? null;

/** Outcomes of calculating a month again, told in a dialog the user closes. */
export const NUTRITION_REPORT_NOTICE = {
  completedTitle: "Reporte completado",
  unchangedTitle: "Sin cambios",
  unchanged: (month: string) =>
    `${month} sigue sin ingresos de alimentos, así que el reporte no cambió.`,
  close: "Entendido",
} as const;
