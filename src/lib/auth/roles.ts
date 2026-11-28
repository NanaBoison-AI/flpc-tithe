// Single source of truth for who may do what. Pure (no server-only imports) so the UI and tests can share it.
export type Role = "admin" | "recorder" | "finance";
export const ROLES: readonly Role[] = ["admin", "recorder", "finance"];
export const isRole = (v: unknown): v is Role => ROLES.includes(v as Role);

/** Any signed-in staff member with a role. */
export const STAFF: Role[] = ["admin", "recorder", "finance"];
export const ADMIN_ONLY: Role[] = ["admin"];
/** Edit a member's details (finance may not deactivate/reactivate, see memberPatchAllowed). */
export const CAN_EDIT_MEMBER: Role[] = ["admin", "finance"];
export const CAN_VOID: Role[] = ["admin", "finance"];
/** The "members who have not paid" report (finance is deliberately excluded). */
export const CAN_VIEW_UNPAID: Role[] = ["admin", "recorder"];

/** Finance can edit name/phone/member number but only an admin can change a member's active/inactive status. */
export function memberPatchAllowed(role: Role, patch: { status?: unknown }): boolean {
  return patch.status === undefined || role === "admin";
}
