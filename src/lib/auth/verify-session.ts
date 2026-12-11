import "server-only";
import { adminAuth, database } from "@/lib/firebase/admin";
import { resolveSession, type Session } from "./rbac";

export class RequestError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function verifySession(request: Request): Promise<Session> {
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) throw new RequestError(401, "Silakan masuk terlebih dahulu.");
  const identity = await adminAuth().verifyIdToken(token, true).catch((error: unknown) => {
    const code = error && typeof error === "object" && "code" in error ? error.code : "";
    if (["auth/argument-error", "auth/invalid-id-token", "auth/id-token-expired", "auth/id-token-revoked",
      "auth/user-disabled", "auth/user-not-found"].some((value) => value === code)) {
      throw new RequestError(401, "Sesi berakhir. Silakan masuk kembali.");
    }
    throw error;
  });
  const profile = await database().collection("users").doc(identity.uid).get();
  const session = resolveSession(identity, profile.data(), process.env.OWNER_EMAILS ?? "");
  if (!session) throw new RequestError(403, "Akun ini belum memiliki akses ke ruang kerja. Hubungi pengelola tim.");
  return session;
}

export function withSession(handler: (session: Session, request: Request) => Promise<unknown>) {
  return async (request: Request) => {
    const headers = { "Cache-Control": "private, no-store", Vary: "Authorization" };
    try {
      return Response.json(await handler(await verifySession(request), request), { headers });
    } catch (error) {
      if (!(error instanceof RequestError)) {
        console.error("Workspace request failed", new URL(request.url).pathname, error instanceof Error ? error.name : "UnknownError");
      }
      return Response.json({ error: error instanceof RequestError ? error.message : "Layanan ruang kerja belum dapat diakses. Coba lagi." },
        { status: error instanceof RequestError ? error.status : 503, headers });
    }
  };
}
