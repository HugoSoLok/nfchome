import { initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import type { AuthService, SpotStore } from "./services";
import { resolveFirebaseSetup } from "./config";
import { normalizeSpotInput, type Spot } from "./spot";

function toSpot(id: string, data: Record<string, unknown>): Spot {
  return {
    id,
    name: String(data.name ?? ""),
    location: String(data.location ?? ""),
    note: String(data.note ?? ""),
  };
}

export function createFirebaseServices(): { auth: AuthService; store: SpotStore } {
  const setup = resolveFirebaseSetup(import.meta.env);
  const app = initializeApp(setup.options);
  const fbAuth = getAuth(app);
  // Default Firestore cache is in-memory, so private notes are not persisted offline.
  const db = getFirestore(app);
  // DEV gate lets production builds drop the emulator wiring entirely.
  if (import.meta.env.DEV && setup.mode === "emulator") {
    connectAuthEmulator(fbAuth, "http://localhost:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "localhost", 8080);
  }
  const spots = collection(db, "spots");

  const auth: AuthService = {
    onChange: (cb) => onAuthStateChanged(fbAuth, (u) => cb(u ? { uid: u.uid } : null)),
    signIn: async () => {
      try {
        await signInWithPopup(fbAuth, new GoogleAuthProvider());
      } catch (e) {
        throw new Error(describeAuthError(e));
      }
    },
    signOut: () => signOut(fbAuth),
  };

  const store: SpotStore = {
    subscribe: (onData, onError) =>
      onSnapshot(
        spots,
        (snap) => onData(snap.docs.map((d) => toSpot(d.id, d.data()))),
        (err) => onError(err.code),
      ),
    get: async (id) => {
      const snap = await getDoc(doc(spots, id));
      return snap.exists() ? toSpot(snap.id, snap.data()) : null;
    },
    create: async (input) => {
      const v = normalizeSpotInput(input);
      const ref = await addDoc(spots, {
        ...v,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    },
    update: async (id, input) => {
      const v = normalizeSpotInput(input);
      await updateDoc(doc(spots, id), { ...v, updatedAt: serverTimestamp() });
    },
  };

  return { auth, store };
}

function describeAuthError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was canceled. Try again when ready.";
    case "auth/popup-blocked":
      return "The sign-in window was blocked. Allow pop-ups for this site and try again.";
    case "auth/network-request-failed":
      return "Network error during sign-in. Check your connection and try again.";
    default:
      return "Sign-in failed. Try again.";
  }
}
