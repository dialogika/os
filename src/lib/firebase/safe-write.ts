import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { mayEdit, type LegacyCollection, type Session } from "@/lib/auth/rbac";
import { RequestError } from "@/lib/auth/verify-session";
import { database } from "./admin";
import { changedFields } from "./audit";
import { validLegacyPatch } from "@/lib/schemas/legacy";

// A null revision means create only. Updates must match the revision that the editor reviewed.
// For array-valued legacy fields, callers must retain unknown keys in individual array items.
export async function saveLegacyPatch(
  actor: Session, collection: LegacyCollection, id: string, patch: Record<string, unknown>, expectedRevision: string | null
) {
  if (!mayEdit(actor, collection)) throw new RequestError(403, "Anda tidak memiliki akses untuk menyimpan perubahan.");
  if (!id || id.includes("/") || id === "." || id === ".." || !validLegacyPatch(collection, patch, expectedRevision === null)) {
    throw new RequestError(400, "Kolom atau identitas dokumen tidak valid.");
  }
  const db = database();
  const doc = db.collection(collection).doc(id);
  const audit = db.collection("os_audit_logs").doc();
  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(doc);
    const version = snapshot.updateTime;
    const revision = version ? `${version.seconds}.${version.nanoseconds}` : null;
    if (revision !== expectedRevision) throw new RequestError(409, "Dokumen sudah berubah. Muat ulang sebelum menyimpan.");
    const previous = snapshot.data() ?? {};
    const delta = changedFields(previous, patch);
    if (!Object.keys(delta.after).length) return { changed: false };
    const now = Timestamp.now();
    const values = { ...delta.after };
    if (collection === "products") {
      values.updatedAt = now;
      if (!snapshot.exists) values.productId = id;
    }
    if (collection === "promo_classes") {
      Object.assign(values, { updated_at: now, updated_at_ms: now.toMillis(), updated_by: actor.uid });
      if (!snapshot.exists) Object.assign(values, { created_at: now, created_at_ms: now.toMillis(), created_by: actor.uid });
    }
    if (!snapshot.exists && collection === "class_planning") values.createdAt = now;
    if (!snapshot.exists && collection === "leads") Object.assign(values, { created_at: now, created_by: actor.uid });
    tx.set(doc, values, { merge: true });
    tx.create(audit, {
      actorUid: actor.uid, actorEmail: actor.email, collection, docId: id,
      action: snapshot.exists ? "update" : "create", ...changedFields(previous, values), createdAt: now
    });
    return { changed: true };
  });
}
