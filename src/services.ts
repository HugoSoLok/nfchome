import type { Spot, SpotInput } from "./spot";

export interface AuthService {
  onChange(cb: (user: { uid: string } | null) => void): () => void;
  /** Rejects with an Error whose message is safe to show the user. */
  signIn(): Promise<void>;
  signOut(): Promise<void>;
}

export interface SpotStore {
  subscribe(onData: (spots: Spot[]) => void, onError: (code: string) => void): () => void;
  get(id: string): Promise<Spot | null>;
  create(input: SpotInput): Promise<string>;
  update(id: string, input: SpotInput): Promise<void>;
}
