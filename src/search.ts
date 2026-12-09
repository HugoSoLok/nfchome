import type { Spot } from "./spot";

export function filterSpots(spots: Spot[], query: string): Spot[] {
  const q = query.trim().toLowerCase();
  if (q === "") return spots;
  return spots.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q) ||
      s.note.toLowerCase().includes(q),
  );
}
