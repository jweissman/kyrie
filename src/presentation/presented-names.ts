import type { Names } from './known-names';

// Perception and the chronicle use the presented entity's name, even for a member.
// Look up just the ids asked for. A single changed alias used to copy every name in the country (OR-10283).
export class PresentedNames implements Names {
  constructor(private readonly presented: ReadonlyMap<string, { name: string }>) {}
  get(id: string): string | undefined { return this.presented.get(id)?.name; }
}
