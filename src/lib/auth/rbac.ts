export const divisions = ["Branding", "Closing", "Happy", "Rebuy", "Techno", "General"] as const;
export type Division = typeof divisions[number];
export type Role = "owner" | "staff" | "mentor";

export interface Session {
  uid: string;
  name: string;
  email: string;
  role: Role;
  division: Division | "Owner";
}

export function textField(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function divisionOf(...fields: unknown[]): Division | undefined {
  for (const field of fields) {
    const match = divisions.find((division) => division.toLowerCase() === textField(field).toLowerCase());
    if (match) return match;
  }
}

interface Identity {
  uid: string;
  role?: unknown;
  email?: string;
  email_verified?: boolean;
  name?: unknown;
}

export function resolveSession(identity: Identity, profile: Record<string, unknown> | undefined, ownerEmails: string): Session | null {
  const email = textField(identity.email).toLowerCase();
  const listed = !!email && identity.email_verified === true &&
    ownerEmails.split(",").some((entry) => entry.trim().toLowerCase() === email);
  const owner = listed || identity.role === "owner" || identity.role === "admin";
  const role = owner ? "owner" : identity.role;
  if (role !== "owner" && role !== "staff" && role !== "mentor") return null;
  if (!owner && !profile) return null;
  const employment = profile?.employment;
  const department = employment && typeof employment === "object" && "department" in employment ? employment.department : undefined;
  const division = divisionOf(department, profile?.department, profile?.division);
  if (role === "staff" && !division) return null;

  const name = [profile?.fullName, profile?.name, profile?.displayName, identity.name, email, profile?.email]
    .map(textField).find(Boolean) || "Pengguna";
  return { uid: identity.uid, role, division: owner ? "Owner" : division ?? "General", email, name };
}

export const legacyEditors = {
  products: ["Closing"], promo_classes: ["Closing"], promo_batches: ["Closing"],
  class_planning: ["Happy"], leads: ["Closing"]
} as const;
export type LegacyCollection = keyof typeof legacyEditors;

export function mayEdit(session: Session, collection: LegacyCollection) {
  return session.role === "owner" || (session.role === "staff" &&
    legacyEditors[collection].some((division) => division === session.division));
}
