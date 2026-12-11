import { withSession } from "@/lib/auth/verify-session";

export const GET = withSession(async (session) => session);
