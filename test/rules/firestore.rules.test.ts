import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

let env: RulesTestEnvironment;

const validSpot = () => ({
  name: "Hall drawer",
  location: "Hallway, second drawer",
  note: "spare hdmi cables",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

const memberA = () => env.authenticatedContext("uidA").firestore();
const memberB = () => env.authenticatedContext("uidB").firestore();
const outsider = () => env.authenticatedContext("uidX").firestore();
const anon = () => env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-nfchome",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "householdMembers/uidA"), { active: true });
    await setDoc(doc(db, "householdMembers/uidB"), { active: true });
    await setDoc(doc(db, "spots/known"), {
      name: "Garage box",
      location: "Garage shelf",
      note: "secret note",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    });
  });
});

describe("members", () => {
  it.each([
    ["A", memberA],
    ["B", memberB],
  ])("member %s can list, read, create, and update spots", async (_n, ctxDb) => {
    const db = ctxDb();
    await assertSucceeds(getDocs(collection(db, "spots")));
    await assertSucceeds(getDoc(doc(db, "spots/known")));
    const ref = await assertSucceeds(addDoc(collection(db, "spots"), validSpot()));
    await assertSucceeds(
      updateDoc(doc(db, "spots", ref.id), {
        note: "new note",
        updatedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      updateDoc(doc(db, "spots/known"), {
        name: "Renamed",
        location: "Moved",
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it("allows an empty note", async () => {
    await assertSucceeds(addDoc(collection(memberA(), "spots"), { ...validSpot(), note: "" }));
  });

  it.each([
    ["blank name", { name: "   " }],
    ["missing name", { name: undefined }],
    ["blank location", { location: "" }],
    ["non-string note", { note: 5 }],
    ["oversized note", { note: "x".repeat(5001) }],
    ["oversized name", { name: "x".repeat(101) }],
    ["extra field", { owner: "uidA" }],
    ["client-chosen updatedAt", { updatedAt: new Date("2020-01-01") }],
  ])("rejects create with %s", async (_n, override) => {
    const data: Record<string, unknown> = { ...validSpot(), ...override };
    for (const k of Object.keys(data)) if (data[k] === undefined) delete data[k];
    await assertFails(addDoc(collection(memberA(), "spots"), data));
  });

  it("rejects updates that blank required fields or change createdAt", async () => {
    const db = memberA();
    await assertFails(
      updateDoc(doc(db, "spots/known"), { name: "", updatedAt: serverTimestamp() }),
    );
    await assertFails(
      updateDoc(doc(db, "spots/known"), { location: " ", updatedAt: serverTimestamp() }),
    );
    await assertFails(
      updateDoc(doc(db, "spots/known"), {
        createdAt: new Date("2030-01-01"),
        updatedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      updateDoc(doc(db, "spots/known"), { extra: 1, updatedAt: serverTimestamp() }),
    );
  });

  it("cannot delete spots", async () => {
    await assertFails(deleteDoc(doc(memberA(), "spots/known")));
  });

  it("cannot read or change membership", async () => {
    const db = memberA();
    await assertFails(getDoc(doc(db, "householdMembers/uidA")));
    await assertFails(setDoc(doc(db, "householdMembers/uidX"), { active: true }));
    await assertFails(setDoc(doc(db, "householdMembers/uidA"), { active: false }));
    await assertFails(deleteDoc(doc(db, "householdMembers/uidB")));
  });

  it("cannot write to unrelated collections", async () => {
    await assertFails(setDoc(doc(memberA(), "other/x"), { a: 1 }));
  });
});

describe.each([
  ["anonymous", anon],
  ["signed-in nonmember", outsider],
])("%s", (_n, ctxDb) => {
  it("cannot list or read spots, even with a known ID", async () => {
    const db = ctxDb();
    await assertFails(getDocs(collection(db, "spots")));
    await assertFails(getDoc(doc(db, "spots/known")));
  });

  it("cannot create or update spots", async () => {
    const db = ctxDb();
    await assertFails(addDoc(collection(db, "spots"), validSpot()));
    await assertFails(
      updateDoc(doc(db, "spots/known"), { note: "x", updatedAt: serverTimestamp() }),
    );
  });

  it("cannot add themselves to the household", async () => {
    await assertFails(setDoc(doc(ctxDb(), "householdMembers/uidX"), { active: true }));
  });
});
