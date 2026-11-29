import { Database, HardDrive, LucideIcon, Mail, Sparkles } from "lucide-react";

export const SYSTEM_PAGE = {
  title: "Sistema",
  subtitle:
    "Consumo y controles de los servicios externos de la plataforma: IA, almacenamiento, mails y base de datos.",
  pendingNotice:
    "Esta sección todavía está en construcción. Los datos van a aparecer acá cuando esté disponible la API de administración del sistema.",
  comingSoon: "Próximamente",
} as const;

export type SystemSection = {
  key: string;
  title: string;
  description: string;
  /** The icon component, not an element — keeps this file plain `.ts`. */
  icon: LucideIcon;
};

/** The blocks the screen is made of, in display order (issue #133). */
export const SYSTEM_SECTIONS: readonly SystemSection[] = [
  {
    key: "ai",
    title: "IA",
    description:
      "Interruptor global y por establecimiento, consumo de tokens y costo por función, y el saldo de la key de OpenRouter.",
    icon: Sparkles,
  },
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
