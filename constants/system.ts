import { Database, LucideIcon } from "lucide-react";
import { AiFeature, MailErrorType } from "@/types/system";
import { ERROR_TYPES } from "@/lib/apiError";

export const SYSTEM_PAGE = {
  title: "Sistema",
  subtitle:
    "Consumo y controles de los servicios externos de la plataforma: IA, almacenamiento, mails y base de datos.",
  pendingNotice:
    "Esta sección todavía está en construcción. Sus datos van a aparecer acá cuando esté disponible la API de administración del sistema.",
  comingSoon: "Próximamente",
} as const;

export type SystemSection = {
  key: string;
  title: string;
  description: string;
  /** The icon component, not an element — keeps this file plain `.ts`. */
  icon: LucideIcon;
};

/**
 * The blocks still waiting for their API (issue #133), in display order. The
 * AI, storage and mail blocks are built: see `SYSTEM_AI`, `SYSTEM_STORAGE`
 * and `SYSTEM_MAIL`.
 */
export const SYSTEM_SECTIONS: readonly SystemSection[] = [
  {
    key: "database",
    title: "Base de datos",
    description: "Tamaño total de la base y de las tablas más grandes.",
    icon: Database,
  },
];

/** The AI block: the platform-wide switch and the per-establishment ones. */
export const SYSTEM_AI = {
  title: "IA",
  description:
    "La IA lee las fotos de los remitos, propone recetas y redacta el texto de los reportes nutricionales. Funciona solo donde están prendidos los dos interruptores: el de toda la plataforma y el del establecimiento. Los cambios se aplican en el próximo pedido.",
  unaffected:
    "Con la IA apagada siguen funcionando la carga manual de ingresos, los reportes ya guardados y sus PDF.",
  loadError: "No se pudo cargar el estado de la IA.",
  retry: "Reintentar",
  status: { on: "Encendida", off: "Apagada" },
  platform: {
    title: "Toda la plataforma",
    onDescription:
      "La IA funciona en todos los establecimientos que no la tengan apagada.",
    offDescription:
      "La IA no funciona en ningún establecimiento, aunque tenga su interruptor prendido.",
    turnOff: "Apagar IA",
    turnOn: "Prender IA",
    turningOn: "Prendiendo…",
    superadminOnly: "Solo superadmin",
    superadminOnlyHint:
      "Solo un superadmin puede prender o apagar la IA de toda la plataforma.",
    error: "No se pudo cambiar la IA de la plataforma. Volvé a intentar.",
    confirm: {
      title: "¿Apagar la IA en toda la plataforma?",
      description:
        "Deja de funcionar en todos los establecimientos desde el próximo pedido: la lectura de fotos de remitos, las propuestas de recetas y el texto de los reportes nutricionales. Se puede volver a prender en cualquier momento.",
      confirm: "Apagar IA",
      confirming: "Apagando…",
      cancel: "Cancelar",
    },
  },
  establishments: {
    title: "Establecimientos con la IA apagada",
    empty: "Ningún establecimiento tiene la IA apagada.",
    platformOffNote:
      "Siguen apagados aunque se vuelva a prender la IA de toda la plataforma.",
    turnOn: "Volver a prender",
    turnOnError: (name: string) =>
      `No se pudo volver a prender la IA en ${name}. Volvé a intentar.`,
    add: "Apagar en un establecimiento",
  },
  turnOffDialog: {
    title: "Apagar la IA en un establecimiento",
    description:
      "Buscá el establecimiento por nombre. El resto de la plataforma sigue usando la IA.",
    placeholder: "Nombre del establecimiento",
    search: "Buscar",
    hint: "Buscá un establecimiento para ver los resultados.",
    noResults: "No se encontraron establecimientos.",
    searchError: "No se pudieron buscar los establecimientos.",
    pick: "Elegir",
    alreadyOff: "Ya apagada",
    confirmTitle: (name: string) => `¿Apagar la IA en ${name}?`,
    confirmDescription:
      "Desde el próximo pedido, en este establecimiento dejan de funcionar la lectura de fotos de remitos, las propuestas de recetas y el texto de los reportes nutricionales. Se puede volver a prender en cualquier momento.",
    confirm: "Apagar IA",
    confirming: "Apagando…",
    back: "Volver",
    cancel: "Cancelar",
    error: "No se pudo apagar la IA en ese establecimiento. Volvé a intentar.",
  },
} as const;

/** What each billed AI feature is called on screen. */
export const AI_FEATURE_LABELS: Record<AiFeature, string> = {
  receipt: "Foto de remito",
  recipe: "Propuestas de recetas",
  report: "Resumen del informe mensual",
};

/** The AI usage panel: recorded calls, tokens and cost for a period. */
export const SYSTEM_AI_USAGE = {
  title: "Consumo",
  description:
    "Cuenta cada llamada cobrada, incluidos los reintentos, así que puede haber más llamadas que acciones de los usuarios. No se registra qué usuario hizo cada llamada.",
  period: (from: string, to: string) => `Del ${from} al ${to}`,
  filters: {
    from: "Desde",
    to: "Hasta",
    feature: "Función",
    allFeatures: "Todas",
    establishment: "Establecimiento",
    clearEstablishment: "Quitar el filtro de establecimiento",
  },
  fromAfterToError: "La fecha desde no puede ser posterior a la fecha hasta.",
  totals: {
    calls: "Llamadas",
    tokens: "Tokens",
    tokensDetail: (prompt: string, completion: string) =>
      `${prompt} de entrada · ${completion} de salida`,
    cost: "Costo",
  },
  byFeature: "Por función",
  byEstablishment: "Por establecimiento",
  columns: {
    feature: "Función",
    establishment: "Establecimiento",
    calls: "Llamadas",
    tokens: "Tokens",
    cost: "Costo",
  },
  filterByEstablishment: (name: string) => `Ver solo ${name}`,
  deletedEstablishment: "Establecimiento eliminado",
  empty: "No hubo consumo de IA en este período.",
  loadError: "No se pudo cargar el consumo de IA.",
  retry: "Reintentar",
} as const;

/** Share of the key's limit spent from which its bar turns warning, then danger. */
export const AI_KEY_LIMIT_WARNING_RATIO = 0.75;
export const AI_KEY_LIMIT_DANGER_RATIO = 0.9;

/** The OpenRouter key card: spending and limit, straight from the provider. */
export const SYSTEM_AI_KEY = {
  title: "Key de OpenRouter",
  note: "Lo informa OpenRouter, en días UTC, e incluye todo lo gastado con la key, también desde otros entornos. Por eso puede no coincidir con el consumo de abajo.",
  monthly: "Este mes",
  daily: "Hoy",
  total: "Total",
  limit: (spent: string, limit: string) => `${spent} de ${limit}`,
  limitLabel: "Uso del límite de la key",
  remaining: (amount: string) => `Quedan ${amount}`,
  noLimit: "La key no tiene límite de gasto.",
  /** Unknown periods say nothing rather than guess. */
  reset: {
    daily: "El límite se reinicia cada día.",
    weekly: "El límite se reinicia cada semana.",
    monthly: "El límite se reinicia cada mes.",
  } as Record<string, string>,
  neverResets: "El límite no se reinicia.",
  unavailable:
    "No se pudo consultar a OpenRouter. Puede que no responda o que la key no esté configurada.",
  loadError: "No se pudo cargar el estado de la key.",
  retry: "Reintentar",
} as const;

/** Share of the storage plan used from which its bar turns warning, then danger. */
export const STORAGE_WARNING_RATIO = 0.8;
export const STORAGE_DANGER_RATIO = 0.95;

/** The word a superadmin types to delete every photo. */
export const STORAGE_EMPTY_CONFIRM_WORD = "VACIAR";

/** The storage block: receipt photos in the bucket and their cleanup. */
export const SYSTEM_STORAGE = {
  title: "Almacenamiento",
  description:
    "Fotos de remitos guardadas, total y por establecimiento. Borrar fotos libera espacio y nunca borra los ingresos: quedan cargados, sin la foto.",
  used: (used: string, limit: string) => `${used} de ${limit}`,
  usedLabel: "Uso del almacenamiento",
  photos: (count: string) => `${count} fotos`,
  nearLimit:
    "El almacenamiento está cerca del límite del plan. Liberá espacio borrando fotos antiguas.",
  unavailable:
    "No se pudo acceder al almacenamiento. Volvé a intentar más tarde.",
  loadError: "No se pudo cargar el uso del almacenamiento.",
  retry: "Reintentar",
  byEstablishment: "Por establecimiento",
  empty: "No hay fotos guardadas.",
  columns: {
    establishment: "Establecimiento",
    photos: "Fotos",
    size: "Espacio",
  },
  deletedEstablishment: "Establecimiento eliminado",
  noEstablishment: "Sin establecimiento",
  freeSpace: "Liberar espacio",
  freeSpaceFor: (name: string) => `Liberar espacio: ${name}`,
  cleanup: "Limpiar fotos",
  emptyAll: "Vaciar todo",
  superadminOnly: "Solo superadmin",
  superadminOnlyHint:
    "Solo un superadmin puede borrar todas las fotos de una vez. Para liberar espacio, usá Limpiar fotos con un filtro.",
} as const;

/** The cleanup dialog: filters, preview and confirmation, result. */
export const STORAGE_CLEANUP = {
  title: "Limpiar fotos",
  emptyTitle: "Vaciar todo el almacenamiento",
  filtersDescription:
    "Elegí qué fotos borrar. Antes de borrar vas a ver cuántas son y cuánto espacio liberan.",
  uploadedBefore: "Subidas antes de",
  establishment: "Establecimiento",
  allEstablishments: "Todos los establecimientos",
  needsFilter: "Elegí al menos un filtro.",
  preview: "Ver qué se borra",
  previewing: "Calculando…",
  summary: (photos: string, size: string) =>
    `Se van a borrar ${photos} fotos (${size}).`,
  appliedFilters: {
    uploadedBefore: (date: string) => `Subidas antes del ${date}`,
    establishment: (name: string) => `De ${name}`,
    all: "Todas las fotos, de todos los establecimientos",
  },
  keepsIntakes: "Los ingresos se conservan sin foto.",
  irreversible: "El borrado es irreversible: las fotos no se pueden recuperar.",
  nothingToDelete: "Ninguna foto coincide con estos filtros.",
  typeToConfirm: (word: string) => `Escribí ${word} para confirmar.`,
  confirm: "Borrar fotos",
  confirming: "Borrando…",
  back: "Volver",
  cancel: "Cancelar",
  close: "Cerrar",
  result: (photos: string, size: string) =>
    `Se borraron ${photos} fotos y se liberaron ${size}.`,
  failed: (count: string) =>
    `No se pudieron borrar ${count} fotos. Podés reintentar: se vuelve a calcular qué fotos quedan y tenés que confirmar de nuevo.`,
  retry: "Reintentar",
  previewError: "No se pudo calcular qué fotos se borran. Volvé a intentar.",
  cleanupError: "No se pudieron borrar las fotos. Volvé a intentar.",
} as const;

/** Errors of the storage endpoints with copy of their own, keyed by `type`. */
export const STORAGE_ERROR_MESSAGES: Record<string, string> = {
  [ERROR_TYPES.STORAGE_UNAVAILABLE]: SYSTEM_STORAGE.unavailable,
};

/** What each mail failure is called on screen. */
export const MAIL_ERROR_LABELS: Record<MailErrorType, string> = {
  authentication: "Credenciales rechazadas",
  timeout: "El servidor no respondió a tiempo",
  rejected: "El servidor rechazó el envío",
  connection: "No se pudo conectar",
  other: "Error desconocido",
};

/** The mail block: whether the platform can send email, and its last results. */
export const SYSTEM_MAIL = {
  title: "Correo",
  description:
    "Si la plataforma puede enviar correos: invitaciones, recuperación de contraseña, verificación de email y otros. Solo se guarda el último envío exitoso y el último fallo, no cuántos correos salieron ni a quién.",
  status: {
    disabled: "Envío de correo desactivado",
    ok: "Servidor de correo OK",
    down: "No se puede conectar al servidor de correo",
  },
  disabledNote:
    "El envío de correo está apagado en la configuración del backend: no sale ningún correo. Se cambia en el despliegue, no desde este panel.",
  checkedAt: (time: string) => `Verificado a las ${time}`,
  lastSuccess: "Último envío exitoso",
  lastFailure: "Último fallo",
  failure: (at: string, reason: string) => `${at} (${reason})`,
  failureIsLatest: "Posterior al último envío exitoso",
  none: "—",
  checking: "Conectando con el servidor de correo. Puede tardar unos segundos…",
  recheck: "Verificar ahora",
  rechecking: "Verificando…",
  loadError: "No se pudo verificar el estado del correo.",
  retry: "Reintentar",
} as const;
