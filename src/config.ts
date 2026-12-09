export const EMULATOR_PROJECT_ID = "demo-nfchome";

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export type FirebaseSetup =
  | { mode: "emulator"; options: FirebaseWebConfig }
  | { mode: "hosted"; options: FirebaseWebConfig };

export interface EnvLike {
  PROD?: boolean;
  VITE_USE_EMULATORS?: string;
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_AUTH_DOMAIN?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_FIREBASE_APP_ID?: string;
}

// Never falls back to a hosted project: hosted settings must be supplied explicitly.
export function resolveFirebaseSetup(env: EnvLike): FirebaseSetup {
  if (env.VITE_USE_EMULATORS === "true") {
    if (env.PROD) {
      throw new Error("Emulators cannot be enabled in a production build.");
    }
    return {
      mode: "emulator",
      options: {
        apiKey: "demo-api-key",
        authDomain: "localhost",
        projectId: EMULATOR_PROJECT_ID,
        appId: "demo-app-id",
      },
    };
  }

  const options = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  };
  const missing = Object.entries(options)
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length > 0) {
    throw new Error(`Missing Firebase web configuration: ${missing.join(", ")}.`);
  }
  if (options.projectId === EMULATOR_PROJECT_ID) {
    throw new Error("The emulator project id cannot be used as a hosted project.");
  }
  return { mode: "hosted", options: options as FirebaseWebConfig };
}
