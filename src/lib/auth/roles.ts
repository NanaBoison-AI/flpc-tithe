// Single source of truth for who may do what. Pure (no server-only imports) so the UI and tests can share it.
export type Role = "admin" | "recorder" | "finance";
export const ROLES: readonly Role[] = ["admin", "recorder", "finance"];
export const isRole = (v: unknown): v is Role => ROLES.includes(v as Role);

/** Any signed-in staff member with a role. */
export const STAFF: Role[] = ["admin", "recorder", "finance"];
export const ADMIN_ONLY: Role[] = ["admin"];
/** Edit a member's details and deactivate/reactivate them. */
export const CAN_EDIT_MEMBER: Role[] = ["admin", "finance"];
export const CAN_VOID: Role[] = ["admin", "finance"];
/** Correct a tithe record (amount, date, method, reference, note). */
export const CAN_EDIT_RECORD: Role[] = ["admin", "finance"];
/** The "members who have not paid" report (finance is deliberately excluded). */
export const CAN_VIEW_UNPAID: Role[] = ["admin", "recorder"];
/** SMS templates and SMS logs. (Audit log, Settings and SMS balance stay admin-only.) */
export const CAN_MANAGE_SMS: Role[] = ["admin", "finance"];
/** Download any export (CSV / XLSX / PDF). Recorders can view records but not export them. */
export const CAN_EXPORT: Role[] = ["admin", "finance"];

export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", recorder: "Recorder", finance: "Finance" };
