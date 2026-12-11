import { withSession } from "@/lib/auth/verify-session";

export const GET = withSession(async (session) => {
  const base = process.env.MAC_MINI_BRIDGE_URL;
  const secret = process.env.BRIDGE_API_SECRET;
  if (!base || !secret || session.role === "mentor") return { status: "unavailable" };
  try {
    const response = await fetch(new URL("health", base.endsWith("/") ? base : base + "/"), {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { Authorization: `Bearer ${secret}`, "X-User-Role": session.role, "X-User-Division": session.division }
    });
    return { status: response.ok ? "online" : "offline" };
  } catch {
    return { status: "offline" };
  }
});
