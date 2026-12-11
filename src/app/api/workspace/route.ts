import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { divisionOf, textField } from "@/lib/auth/rbac";
import { RequestError, withSession } from "@/lib/auth/verify-session";
import { database } from "@/lib/firebase/admin";
import type { Teammate } from "@/types/workspace";

export const POST = withSession(async (session) => {
  if (session.role === "mentor") throw new RequestError(403, "Daftar tim khusus staf internal.");
  await database().collection("os_presence").doc(session.uid).set({
    name: session.name, division: session.division, lastSeen: FieldValue.serverTimestamp()
  }, { merge: true });
  return { online: true };
});

export const GET = withSession(async (session): Promise<Teammate[]> => {
  if (session.role === "mentor") throw new RequestError(403, "Daftar tim khusus staf internal.");
  const cutoff = Timestamp.fromMillis(Date.now() - 3 * 60_000);
  const snapshot = await database().collection("os_presence").where("lastSeen", ">=", cutoff)
    .orderBy("lastSeen", "desc").limit(100).get();
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return { uid: doc.id, name: textField(data.name) || "Rekan tim",
      division: data.division === "Owner" ? "Owner" : divisionOf(data.division) || "General" };
  });
});
