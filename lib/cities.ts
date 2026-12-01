// The city filter lists used to be hardcoded in two places, so a
// new city in the database never appeared in the filter. Derive
// them from the homes themselves instead: every city with at
// least one home, alphabetical.
import type { Property } from './properties';

export function citiesFrom(properties: Property[]): string[] {
  return Array.from(new Set(properties.map((p) => p.city))).sort((a, b) => a.localeCompare(b));
}
