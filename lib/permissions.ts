import { UserRole } from "@/types/user";

/**
 * A named capability the UI can gate on. Only screens/actions that *some*
 * role loses need an entry here — anything absent from this union is
 * available to every authenticated user (home, usuarios, establecimientos,
 * sujetos, mediciones, encuestas), which keeps the list short and explicit.
 *
 * These are **UX guards only**: they hide what a role can't act on so the
 * screen doesn't offer dead buttons. The backend is the real authorization
 * boundary and still answers 403 to anything it shouldn't allow.
 */
export type Permission =
  /** The "Solicitudes" screen and its three tabs (user registrations,
   * establishment access and establishment creation requests). */
  | "requests.view"
  /** The "Usuarios" screen. The backend 403s non-admins on the listing
   * endpoints, so the screen has nothing to show without this. */
  | "users.view"
  /** Creating an establishment outright (button + `/establishments/create`). */
  | "establishments.create"
  /** Editing an establishment's name and address (`PATCH /establishments/{id}`
   * is admin-only, like creating one). */
  | "establishments.edit"
  /** Editing an establishment's profile (its characterization). */
  | "establishments.characterization.edit"
  /** The "Reporte nutricional" tab of an establishment: reading, generating
   * and downloading its monthly nutrition reports. */
  | "nutritionReports.view"
  /** Inviting admins/analysts from the Usuarios screen. */
  | "users.invite"
  /** Revoking a field worker's access to an establishment. */
  | "users.revokeAccess"
  /** Blocking and unblocking a user from the whole platform. */
  | "users.block"
  /** Deleting a survey. */
  | "surveys.delete"
  /** Requesting or withdrawing own establishment access (analyst). */
  | "establishments.requestAccess"
  /** Subscribing or unsubscribing from establishments (admin/superadmin). */
  | "establishments.subscribe"
  /** The "Sistema" screen: usage and controls of the platform's external
   * services */
  | "system.view"
  /** Turning the AI on or off for the whole platform (`PUT /admin/ai`).
   * Superadmin only; an admin sees the switch but can't use it. */
  | "system.ai.togglePlatform"
  /** Deleting every receipt photo in storage (a cleanup with no filter).
   * Superadmin only; an admin sees the action but can't use it. */
  | "system.storage.cleanAll";

const ALL_PERMISSIONS = [
  "requests.view",
  "users.view",
  "establishments.create",
  "establishments.edit",
  "establishments.characterization.edit",
  "nutritionReports.view",
  "users.invite",
  "users.revokeAccess",
  "users.block",
  "surveys.delete",
  "establishments.subscribe",
  "system.view",
] as const satisfies readonly Permission[];

/**
 * An analyst sees every screen except the ones that grant access or
 * permissions, and can do everything on the ones it does see except grant
 * access, create or edit establishments outright or delete surveys. It can
 * edit any establishment's profile, like a field worker can in the app.
 *
 * `field_worker` has no backoffice permissions yet — its access is scoped to
 * its own issue.
 */
const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  superadmin: [
    ...ALL_PERMISSIONS,
    "system.ai.togglePlatform",
    "system.storage.cleanAll",
  ],
  admin: ALL_PERMISSIONS,
  analyst: [
    "establishments.characterization.edit",
    "nutritionReports.view",
    "establishments.requestAccess",
  ],
  field_worker: [],
};

/** `null` (role not resolved yet, or unknown) grants nothing. */
export function can(role: UserRole | null, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/** The roles a role change may assign. `superadmin` is never offered. */
const ASSIGNABLE_ROLES = [
  "field_worker",
  "analyst",
  "admin",
] as const satisfies readonly UserRole[];

/**
 * Which users each actor may manage (change their role, block or unblock
 * them), by the target's current role. An admin can't act on another admin
 * (nor anyone it promoted to admin); nobody touches a superadmin.
 */
const MANAGEABLE_TARGETS: Record<UserRole, readonly UserRole[]> = {
  superadmin: ["field_worker", "analyst", "admin"],
  admin: ["field_worker", "analyst"],
  analyst: [],
  field_worker: [],
};

/**
 * The roles `actor` may move a `target`-role user to — empty when it may not
 * change that user's role at all. Lives outside `can()` because it depends on
 * two roles, not just the viewer's. The caller still has to rule out the
 * viewer's own profile. Like `can`, a UX guard: the backend answers 403.
 */
export function assignableRoles(
  actor: UserRole | null,
  target: UserRole | null | undefined,
): UserRole[] {
  if (!actor || !target) return [];
  if (!MANAGEABLE_TARGETS[actor]?.includes(target)) return [];
  return ASSIGNABLE_ROLES.filter((role) => role !== target);
}

/**
 * Whether `actor` may block or unblock a `target`-role user. Lives outside
 * `can()` for the same reason as `assignableRoles`; the caller still has to
 * rule out the viewer's own profile. A UX guard: the backend answers 403.
 */
export function canManageUser(
  actor: UserRole | null,
  target: UserRole | null | undefined,
): boolean {
  if (!actor || !target) return false;
  return MANAGEABLE_TARGETS[actor]?.includes(target) ?? false;
}
