import { z } from "zod";
import type { LegacyCollection } from "@/lib/auth/rbac";

const short = z.string().max(2000);
const notes = z.string().max(60000);
const textList = z.array(short).max(500);
const date = z.iso.date();
const mode = z.enum(["Online", "Offline"]);
const url = z.string().max(4000).url().refine((value) => /^https?:\/\//i.test(value));
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);

const fields = {
  products: z.strictObject({
    name: short.min(1), description: notes, type: mode, basePrice: z.number().nonnegative(), currency: z.literal("IDR"),
    totalSessions: z.number().int().nonnegative(), badgeText: short, badgeColor: z.string().regex(/^#[a-f\d]{6}$/i),
    thumbnailUrl: url.nullable(), features: z.array(z.record(z.string(), z.json())).max(500),
    materials: z.array(z.json()).max(500), specifications: textList, targetOutcomes: textList, status: z.enum(["active", "inactive"])
  }),
  promo_classes: z.strictObject({
    product: short.min(1), location: short, locationName: short, mapsLink: z.union([url, z.literal("")]),
    normalPrice: short.min(1), promoPrice: short.min(1), promoDuration: short
  }),
  promo_batches: z.strictObject({ promoDuration: short.min(1) }),
  class_planning: z.strictObject({
    name: short.min(1), mentor: short, duration: z.number().positive(), type: mode,
    room: short, note: notes, date: z.union([date, z.literal("")]), time: z.union([time, z.literal("")])
  }),
  leads: z.strictObject({
    name: short.min(1), whatsapp: z.string().regex(/^\+62\d{7,13}$/), notes, address: notes,
    ads_channel: short, referral: short, interest_program: short, stage: short.min(1), source: short, created_display: short,
    due_date: date.nullable(), assigned_ids: textList
  })
} satisfies Record<LegacyCollection, z.ZodObject>;

const patches = {
  products: fields.products.partial(), promo_classes: fields.promo_classes.partial(),
  promo_batches: fields.promo_batches.partial(), class_planning: fields.class_planning.partial(), leads: fields.leads.partial()
};

export function validLegacyPatch(collection: LegacyCollection, patch: Record<string, unknown>, create: boolean) {
  return Object.keys(patch).length > 0 && (create ? fields[collection] : patches[collection]).safeParse(patch).success;
}
