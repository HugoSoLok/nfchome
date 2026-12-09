export interface SpotInput {
  name: string;
  location: string;
  note: string;
}

export interface Spot extends SpotInput {
  id: string;
}

export type SpotField = keyof SpotInput;
export type FieldErrors = Partial<Record<SpotField, string>>;

// Keep in sync with firestore.rules.
export const LIMITS = { name: 100, location: 200, note: 5000 } as const;

export function validateSpotInput(input: SpotInput): FieldErrors {
  const errors: FieldErrors = {};
  if (input.name.trim() === "") errors.name = "Name is required.";
  else if (input.name.length > LIMITS.name) errors.name = `Name must be at most ${LIMITS.name} characters.`;
  if (input.location.trim() === "") errors.location = "Location is required.";
  else if (input.location.length > LIMITS.location)
    errors.location = `Location must be at most ${LIMITS.location} characters.`;
  if (input.note.length > LIMITS.note) errors.note = `Note must be at most ${LIMITS.note} characters.`;
  return errors;
}

export function normalizeSpotInput(input: SpotInput): SpotInput {
  return { name: input.name.trim(), location: input.location.trim(), note: input.note };
}
