import "server-only";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function adminApp() {
  const name = "dialogika-os";
  const existing = getApps().find((app) => app.name === name);
  if (existing) return existing;
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  if (!projectId || projectId !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
    throw new Error("Firebase project configuration mismatch");
  }
  const email = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const key = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!!email !== !!key) throw new Error("Incomplete Firebase service account configuration");
  const credential = email && key
    ? cert({ projectId, clientEmail: email, privateKey: key.replace(/\\n/g, "\n") })
    : applicationDefault();
  return initializeApp({ projectId, credential }, name);
}

export const adminAuth = () => getAuth(adminApp());
export const database = () => getFirestore(adminApp());
