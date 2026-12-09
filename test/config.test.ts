import { describe, expect, it } from "vitest";
import { resolveFirebaseSetup } from "../src/config";

const hosted = {
  VITE_FIREBASE_API_KEY: "k",
  VITE_FIREBASE_AUTH_DOMAIN: "p.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "p",
  VITE_FIREBASE_APP_ID: "a",
};

describe("resolveFirebaseSetup", () => {
  it("uses the demo project when emulators are enabled", () => {
    const s = resolveFirebaseSetup({ VITE_USE_EMULATORS: "true", ...hosted });
    expect(s.mode).toBe("emulator");
    expect(s.options.projectId).toBe("demo-nfchome");
  });

  it("refuses emulators in a production build", () => {
    expect(() => resolveFirebaseSetup({ PROD: true, VITE_USE_EMULATORS: "true" })).toThrow();
  });

  it("does not fall back to a hosted project when settings are missing", () => {
    expect(() => resolveFirebaseSetup({})).toThrow(/Missing Firebase web configuration/);
    expect(() => resolveFirebaseSetup({ ...hosted, VITE_FIREBASE_PROJECT_ID: "" })).toThrow();
  });

  it("uses hosted settings when fully provided", () => {
    const s = resolveFirebaseSetup(hosted);
    expect(s).toEqual({
      mode: "hosted",
      options: { apiKey: "k", authDomain: "p.firebaseapp.com", projectId: "p", appId: "a" },
    });
  });

  it("rejects the emulator project id as a hosted project", () => {
    expect(() =>
      resolveFirebaseSetup({ ...hosted, VITE_FIREBASE_PROJECT_ID: "demo-nfchome" }),
    ).toThrow();
  });
});
