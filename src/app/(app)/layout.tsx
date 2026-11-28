"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { CAN_VIEW_UNPAID, CAN_MANAGE_SMS, ROLE_LABEL } from "@/lib/auth/roles";
import { AppShell, type NavLink } from "@/components/AppShell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, role, roleError, loading, logout, refreshRole } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  if (loading || !user) return <p className="p-6">Loading…</p>;
  if (!role) return (
    <main className="mx-auto max-w-sm p-6 space-y-4">
      {roleError
        ? <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-900">Could not check your role. {roleError}</p>
        : <p>Your account has no role assigned yet. Ask an administrator to assign one, then tap &quot;Check again&quot;.</p>}
      <div className="flex gap-2"><button className="btn" onClick={refreshRole}>Check again</button><button className="btn-secondary" onClick={logout}>Sign out</button></div>
    </main>
  );
  const links: NavLink[] = [
    ["/dashboard", "Dashboard"], ["/record", "Record"], ["/records", "Records"],
    ...(CAN_VIEW_UNPAID.includes(role) ? ([["/reports/unpaid", "Not paid"]] as NavLink[]) : []),
    ["/members", "Members"],
    ...(CAN_MANAGE_SMS.includes(role) ? ([["/admin/templates", "SMS templates"], ["/admin/sms-logs", "SMS logs"]] as NavLink[]) : []),
    ...(role === "admin" ? ([["/admin/audit", "Audit log"], ["/admin/settings", "Settings"]] as NavLink[]) : []),
  ];
  return <AppShell links={links} email={user.email ?? undefined} roleLabel={ROLE_LABEL[role]} onSignOut={logout}>{children}</AppShell>;
}
