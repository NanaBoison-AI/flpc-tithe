import { apiFetch } from "@/lib/auth/AuthProvider";

/** Send (or retry) the SMS for one tithe. Returns a ready-to-show toast. */
export async function sendSmsFor(id: string): Promise<{ ok: boolean; text: string }> {
  const r = await apiFetch(`/api/tithes/${id}/send-sms`, { method: "POST" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, text: j.error ?? "Could not send SMS" };
  if (j.status === "sent") return { ok: true, text: "SMS sent" };
  if (j.status === "already_sent") return { ok: true, text: "SMS was already sent" };
  if (j.status === "in_progress") return { ok: false, text: "A send is already in progress" };
  return { ok: false, text: `SMS failed: ${j.error ?? "unknown error"}` };
}
