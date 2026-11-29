import { Database, HardDrive, LucideIcon, Mail } from "lucide-react";

export const SYSTEM_PAGE = {
  title: "Sistema",
  subtitle:
    "Consumo y controles de los servicios externos de la plataforma: IA, almacenamiento, mails y base de datos.",
  pendingNotice:
    "Estas secciones todavía están en construcción. Sus datos van a aparecer acá cuando esté disponible la API de administración del sistema.",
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
 * AI block is built and lives in `SYSTEM_AI`.
 */
export const SYSTEM_SECTIONS: readonly SystemSection[] = [
  {
    key: "storage",
    title: "Almacenamiento",
    description:
      "Fotos y espacio ocupado contra el límite de 10 GB, total y por establecimiento, y limpieza de fotos antiguas.",
    icon: HardDrive,
  },
  {
    key: "mail",
    title: "Mails",
    description:
      "Si el servidor de correo responde y si el último envío salió bien, con una alerta cuando los mails dejan de salir.",
    icon: Mail,
  },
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
