// Reads and sanity-checks the Admin SDK credentials from environment variables.
// Errors carry a short `code` only (never the values), so the cause is visible without leaking secrets.
export interface AdminCreds { projectId: string; clientEmail: string; privateKey: string }
const fail = (code: string): never => { const e: any = new Error(code); e.code = code; throw e; };
const unquote = (v: string) => { const t = v.trim(); return /^(".*"|'.*')$/s.test(t) ? t.slice(1, -1).trim() : t; };

export function readAdminCredentials(env: Record<string, string | undefined>): AdminCreds | null {
  let email = unquote(env.FIREBASE_CLIENT_EMAIL ?? "");
  let key = unquote(env.FIREBASE_PRIVATE_KEY ?? "");
  let projectId = unquote(env.FIREBASE_PROJECT_ID ?? "") || unquote(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "");

  // Someone pasted the whole service-account JSON into one variable: accept it.
  if (key.startsWith("{")) {
    try { const j = JSON.parse(key); key = j.private_key ?? ""; email = email || j.client_email || ""; projectId = projectId || j.project_id || ""; }
    catch { fail("env/private-key-is-broken-json"); }
  }
  if (!email && !key) return null; // emulator / application-default credentials
  if (!email) fail("env/missing-FIREBASE_CLIENT_EMAIL");
  if (!key) fail("env/missing-FIREBASE_PRIVATE_KEY");
  if (!projectId) fail("env/missing-FIREBASE_PROJECT_ID");
  if (!email.includes("@")) fail("env/bad-FIREBASE_CLIENT_EMAIL");
  key = key.replace(/\\n/g, "\n").trim();
  if (!key.includes("-----BEGIN PRIVATE KEY-----") || !key.includes("-----END PRIVATE KEY-----")) fail("env/bad-FIREBASE_PRIVATE_KEY-format");
  return { projectId, clientEmail: email, privateKey: key };
}
