export type Route =
  | { name: "home" }
  | { name: "new" }
  | { name: "spot"; id: string }
  | { name: "edit"; id: string }
  | { name: "unavailable" };

// Firestore auto IDs are 20 alphanumeric characters; allow Console-created IDs too.
const SPOT_ID = /^[A-Za-z0-9_-]{1,128}$/;

export function isValidSpotId(id: string): boolean {
  return SPOT_ID.test(id);
}

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, "").replace(/\/+$/, "");
  if (path === "") return { name: "home" };
  if (path === "new") return { name: "new" };
  const parts = path.split("/");
  if (parts[0] !== "spots") return { name: "home" };
  const id = parts[1] ?? "";
  if (!isValidSpotId(id)) return { name: "unavailable" };
  if (parts.length === 2) return { name: "spot", id };
  if (parts.length === 3 && parts[2] === "edit") return { name: "edit", id };
  return { name: "unavailable" };
}

export function spotHash(id: string): string {
  return `#/spots/${id}`;
}

// Fragment route keeps the request on the app shell, which GitHub Pages can serve.
export function spotUrl(id: string, origin: string, basePath: string): string {
  const base = basePath.endsWith("/") ? basePath : `${basePath}/`;
  return `${origin}${base}${spotHash(id)}`;
}
