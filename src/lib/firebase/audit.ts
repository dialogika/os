import { isDeepStrictEqual } from "node:util";

export function changedFields(previous: Record<string, unknown>, patch: Record<string, unknown>) {
  const before: Record<string, unknown> = {};
  const after: Record<string, unknown> = {};
  const addedFields: string[] = [];
  for (const [key, value] of Object.entries(patch)) {
    if (key.includes(".") || key.includes("/") || ["__proto__", "prototype", "constructor"].includes(key) || value === undefined) {
      throw new Error("Invalid field in patch");
    }
    if (isDeepStrictEqual(previous[key], value)) continue;
    if (Object.hasOwn(previous, key)) before[key] = previous[key];
    else addedFields.push(key);
    after[key] = value;
  }
  return { before, after, addedFields };
}
