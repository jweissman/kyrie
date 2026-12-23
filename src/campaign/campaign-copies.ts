import type { WorldState } from 'kyr-lang';

export class CampaignCopies {
  // A campaign's state for a copy of it: its facts, as the world lists them, are the world's own and never changed, so
  // they are shared, and all else is copied (copied too, a start held its world's facts twice, 4 MB of an s0 start's
  // heap: OR-9821).
  static state<T extends { world: WorldState }>(state: T): T {
    // The facts where they stood among the rest, in the order a save writes them.
    return Object.assign(structuredClone({ ...state, world: undefined }) as T, { world: state.world });
  }
  static arrays<T extends object>(object: T): T {
    return Object.fromEntries(Object.entries(object).map(([key, value]) =>
      [key, Array.isArray(value) ? [...value as unknown[]] : value])) as T;
  }
}
