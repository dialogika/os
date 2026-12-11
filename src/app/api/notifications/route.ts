import { Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { textField } from "@/lib/auth/rbac";
import { RequestError, withSession } from "@/lib/auth/verify-session";
import { database } from "@/lib/firebase/admin";
import type { Inbox } from "@/types/workspace";

export const GET = withSession(async ({ uid }): Promise<Inbox> => {
  const query = database().collection("os_notifications").where("recipientUid", "==", uid);
  const [recent, unread] = await Promise.all([
    query.orderBy("createdAt", "desc").limit(30).get(), query.where("read", "==", false).count().get()
  ]);
  return {
    unread: unread.data().count,
    items: recent.docs.map((doc) => {
      const item = doc.data();
      return { id: doc.id, title: textField(item.title) || "Pemberitahuan", body: textField(item.body),
        createdAt: item.createdAt instanceof Timestamp ? item.createdAt.toMillis() : null, read: item.read === true };
    })
  };
});

export const PATCH = withSession(async ({ uid }, request) => {
  const payload = z.object({ id: z.string().min(1).max(1500).regex(/^[^/]+$/) }).strict()
    .safeParse(await request.json().catch(() => null));
  if (!payload.success) throw new RequestError(400, "Notifikasi tidak valid.");
  const db = database();
  const ref = db.collection("os_notifications").doc(payload.data.id);
  await db.runTransaction(async (tx) => {
    const item = await tx.get(ref);
    if (item.get("recipientUid") !== uid) throw new RequestError(404, "Notifikasi tidak ditemukan.");
    tx.update(ref, { read: true });
  });
  return { read: true };
});
