import type { AuthService, SpotStore } from "../src/services";
import type { Spot, SpotInput } from "../src/spot";
import { createApp } from "../src/app";

export class FakeBackend {
  spots = new Map<string, Spot>();
  members = new Set<string>();
  private listeners = new Set<() => void>();
  private n = 0;

  add(input: SpotInput): string {
    const id = `spot${++this.n}`;
    this.spots.set(id, { id, ...input });
    this.emit();
    return id;
  }

  emit(): void {
    this.listeners.forEach((l) => l());
  }

  storeFor(uid: () => string | null): SpotStore {
    const denied = () => Object.assign(new Error("denied"), { code: "permission-denied" });
    const allowed = () => {
      const u = uid();
      return u !== null && this.members.has(u);
    };
    return {
      subscribe: (onData, onError) => {
        const push = () => (allowed() ? onData([...this.spots.values()]) : onError("permission-denied"));
        this.listeners.add(push);
        queueMicrotask(push);
        return () => this.listeners.delete(push);
      },
      get: async (id) => {
        if (!allowed()) throw denied();
        return this.spots.get(id) ?? null;
      },
      create: async (input) => {
        if (!allowed()) throw denied();
        return this.add(input);
      },
      update: async (id, input) => {
        if (!allowed()) throw denied();
        this.spots.set(id, { id, ...input });
        this.emit();
      },
    };
  }
}

export class FakeAuth implements AuthService {
  uid: string | null = null;
  signInError: string | null = null;
  nextUid = "member1";
  private cb: ((u: { uid: string } | null) => void) | null = null;

  onChange(cb: (u: { uid: string } | null) => void): () => void {
    this.cb = cb;
    queueMicrotask(() => cb(this.uid ? { uid: this.uid } : null));
    return () => (this.cb = null);
  }

  async signIn(): Promise<void> {
    if (this.signInError) throw new Error(this.signInError);
    this.uid = this.nextUid;
    this.cb?.({ uid: this.uid });
  }

  async signOut(): Promise<void> {
    this.uid = null;
    this.cb?.(null);
  }
}

export const tick = () => new Promise<void>((r) => setTimeout(r, 0));

export function setup(backend: FakeBackend, uid = "member1", hash = "") {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.getElementById("app")!;
  const auth = new FakeAuth();
  auth.nextUid = uid;
  window.location.hash = hash;
  const store = backend.storeFor(() => auth.uid);
  createApp(root, auth, store, {
    origin: "https://owner.github.io",
    basePath: "/nfchome/",
    navigate: (h) => {
      window.location.hash = h;
    },
    getHash: () => window.location.hash,
  }).start();
  return { root, auth };
}

export function click(root: HTMLElement, text: string): void {
  const el = [...root.querySelectorAll<HTMLElement>("button, a")].find((e) => e.textContent?.trim() === text);
  if (!el) throw new Error(`No control "${text}" in: ${root.textContent}`);
  el.click();
}

export function typeInto(root: HTMLElement, selector: string, value: string): void {
  const el = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
  el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export function submit(root: HTMLElement): void {
  root.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
}
