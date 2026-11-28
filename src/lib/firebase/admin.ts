import "server-only";
import { getApps, initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { readAdminCredentials } from "./env";

function init() {
  if (getApps().length) return getApps()[0];
  const creds = readAdminCredentials(process.env);
  if (creds) return initializeApp({ credential: cert(creds) });
  // Emulator / application-default credentials (emulators need only a project id)
  return initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID, credential: process.env.FIRESTORE_EMULATOR_HOST ? undefined : applicationDefault() });
}
export const adminAuth = () => getAuth(init());
export const adminDb = () => getFirestore(init());
