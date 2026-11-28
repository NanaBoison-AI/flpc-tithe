import { describe, it, expect } from "vitest";
import { readAdminCredentials } from "@/lib/firebase/env";

const KEY = "-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n";
const base = { FIREBASE_PROJECT_ID: "proj", FIREBASE_CLIENT_EMAIL: "svc@proj.iam.gserviceaccount.com" };
const code = (fn: () => unknown) => { try { fn(); return "no error"; } catch (e: any) { return e.code; } };

describe("readAdminCredentials", () => {
  it("accepts real newlines", () => expect(readAdminCredentials({ ...base, FIREBASE_PRIVATE_KEY: KEY })?.privateKey).toContain("BEGIN PRIVATE KEY-----\nABC"));
  it("accepts literal \\n sequences", () => expect(readAdminCredentials({ ...base, FIREBASE_PRIVATE_KEY: KEY.replace(/\n/g, "\\n") })?.privateKey).toBe(KEY.trim()));
  it("strips wrapping quotes (a common Vercel paste mistake)", () => expect(readAdminCredentials({ ...base, FIREBASE_PRIVATE_KEY: `"${KEY.replace(/\n/g, "\\n")}"` })?.privateKey).toBe(KEY.trim()));
  it("accepts the whole service-account JSON pasted as the key", () => {
    const j = JSON.stringify({ project_id: "p2", client_email: "x@p2.iam.gserviceaccount.com", private_key: KEY });
    expect(readAdminCredentials({ FIREBASE_PRIVATE_KEY: j })).toMatchObject({ projectId: "p2", clientEmail: "x@p2.iam.gserviceaccount.com" });
  });
  it("falls back to the public project id", () => expect(readAdminCredentials({ NEXT_PUBLIC_FIREBASE_PROJECT_ID: "pub", FIREBASE_CLIENT_EMAIL: base.FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY: KEY })?.projectId).toBe("pub"));
  it("returns null when nothing is configured (emulator/ADC)", () => expect(readAdminCredentials({})).toBeNull());
  it("names the problem without revealing values", () => {
    expect(code(() => readAdminCredentials({ ...base, FIREBASE_PRIVATE_KEY: "" }))).toBe("env/missing-FIREBASE_PRIVATE_KEY");
    expect(code(() => readAdminCredentials({ FIREBASE_PRIVATE_KEY: KEY, FIREBASE_CLIENT_EMAIL: base.FIREBASE_CLIENT_EMAIL }))).toBe("env/missing-FIREBASE_PROJECT_ID");
    expect(code(() => readAdminCredentials({ FIREBASE_PROJECT_ID: "p", FIREBASE_PRIVATE_KEY: KEY }))).toBe("env/missing-FIREBASE_CLIENT_EMAIL");
    expect(code(() => readAdminCredentials({ ...base, FIREBASE_CLIENT_EMAIL: "not-an-email", FIREBASE_PRIVATE_KEY: KEY }))).toBe("env/bad-FIREBASE_CLIENT_EMAIL");
    expect(code(() => readAdminCredentials({ ...base, FIREBASE_PRIVATE_KEY: "MIIEvQ-just-the-base64" }))).toBe("env/bad-FIREBASE_PRIVATE_KEY-format");
  });
});
