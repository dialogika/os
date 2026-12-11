import test from "node:test";
import assert from "node:assert/strict";
import { resolveSession, mayEdit } from "../src/lib/auth/rbac.ts";
import { changedFields } from "../src/lib/firebase/audit.ts";

const staff = { uid: "staff", role: "staff", email: "Staff@example.test" };
const profile = { fullName: "Rani", employment: { department: "closing" } };

test("reads the canonical division and legacy name without trusting the profile role", () => {
  const session = resolveSession(staff, { ...profile, role: "owner", department: "Happy" }, "");
  assert.deepEqual(session, { uid: "staff", role: "staff", email: "staff@example.test", name: "Rani", division: "Closing" });
});

test("supports legacy division fallback including malformed employment objects", () => {
  for (const employment of [null, {}, 17, { department: "Unknown" }]) {
    assert.equal(resolveSession(staff, { employment, department: [], division: " happy " }, "").division, "Happy");
  }
});

test("denies public members, missing claims, missing profiles and invented staff divisions", () => {
  for (const role of ["member", "unknown", undefined]) assert.equal(resolveSession({ ...staff, role }, profile, ""), null);
  assert.equal(resolveSession(staff, undefined, ""), null);
  assert.equal(resolveSession(staff, { division: "Owner" }, ""), null);
});

test("honors owner and admin token claims independently of profile availability", () => {
  for (const role of ["owner", "admin"]) assert.equal(resolveSession({ uid: "founder", role }, undefined, "").role, "owner");
});

test("matches only an exact verified token email on the owner allowlist", () => {
  const allowlist = "other@example.test, Staff@Example.Test ";
  assert.equal(resolveSession({ ...staff, email_verified: true }, undefined, allowlist).role, "owner");
  assert.equal(resolveSession({ ...staff, email_verified: false }, profile, allowlist).role, "staff");
  assert.equal(resolveSession({ ...staff, email: "aff@example.test", email_verified: true }, profile, allowlist).role, "staff");
  assert.equal(resolveSession({ ...staff, email: "", email_verified: true }, { ...profile, email: staff.email }, ", ").role, "staff");
});

test("restricts mentor access and cross-division legacy mutations", () => {
  const mentor = resolveSession({ ...staff, role: "mentor" }, {}, "");
  const closing = resolveSession(staff, profile, "");
  const happy = resolveSession(staff, { department: "Happy" }, "");
  assert.equal(mayEdit(mentor, "leads"), false);
  assert.equal(mayEdit(closing, "leads"), true);
  assert.equal(mayEdit(closing, "class_planning"), false);
  assert.equal(mayEdit(happy, "class_planning"), true);
  assert.equal(mayEdit(happy, "products"), false);
});

test("audit diff excludes untouched legacy fields and distinguishes absent fields from null", () => {
  const previous = { name: "Lama", untouched: { legacy: 7 }, nullable: null, array: [1] };
  const delta = changedFields(previous, { name: "Baru", nullable: "Ada", added: null, array: [1] });
  assert.deepEqual(delta, { before: { name: "Lama", nullable: null }, after: { name: "Baru", nullable: "Ada", added: null }, addedFields: ["added"] });
  assert.equal(previous.name, "Lama");
  assert.deepEqual(changedFields(previous, { array: [1] }).after, {});
});

test("rejects ambiguous paths, prototype keys and undefined writes", () => {
  for (const key of ["a.b", "a/b", "__proto__", "constructor", "prototype"]) {
    assert.throws(() => changedFields({}, { [key]: 1 }));
  }
  assert.throws(() => changedFields({}, { name: undefined }));
});
