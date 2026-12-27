import type { BundleSource } from './bundle-source';
import type { CreatureGenerationContext } from '../content';
import type { CountryCache } from './country-cache';

// Who a campaign is loaded for, and what is told as each of its modules is taken in (see Campaign.load): waited on,
// so that one that yields lets its host hear what has been asked meanwhile.
export interface Assembly {
  party?: CreatureGenerationContext[]; step?: (done: number, of: number) => void | Promise<void>;
  // The placements its manifest offers held back until first neared (see PendingPlacements): the life's choice; and
  // 'frame', those nearer held through the first frame too (PendingPlacements.soon).
  lazy?: boolean | 'frame';
  // Its checks made after its first frame, not before (OwedChecks): the page's worker's choice, and no other's.
  owes?: boolean;
  // The countries its player's starts are kept in (CountryCache): a start given none is made whole.
  countries?: CountryCache;
}

// Memoizes deterministic loads per bundle source. Sources are assumed not to change underneath a running process.
export class LoadCache<T> {
  private loaded = new WeakMap<BundleSource, Map<string, Promise<T>>>();
  // Loads within one installation can interleave; distinct installations wait for each other because the browser
  // cannot carry Installed.during across awaits independently.
  private active?: { id: string; count: number; done: Promise<void>; finish: () => void };
  // once: a load no later one will ask for (a player's start, its world drawn for it alone: EngineStarts), not kept,
  // and handed to use as not kept (where one kept is copied: every new life had been copied whole once, for nothing,
  // a twentieth of a second).
  async take<R>(source: BundleSource, at: { key: string; installation: string; once?: boolean },
    load: () => Promise<T>, use: (loaded: T, kept: boolean) => R): Promise<R> {
    while (this.active && this.active.id !== at.installation) { await this.active.done; }
    if (!this.active) {
      let finish!: () => void;
      const done = new Promise<void>(resolve => { finish = resolve; });
      this.active = { id: at.installation, count: 0, done, finish };
    }
    const active = this.active;
    active.count++;
    try { return at.once ? use(await load(), false) : use(await this.get(source, at.key, load), true); }
    finally {
      if (--active.count === 0) { this.active = undefined; active.finish(); }
    }
  }
  get(source: BundleSource, key: string, load: () => Promise<T>): Promise<T> {
    let bySource = this.loaded.get(source);
    if (!bySource) { bySource = new Map(); this.loaded.set(source, bySource); }
    let pending = bySource.get(key);
    if (!pending) {
      const entries = bySource;
      pending = load();
      entries.set(key, pending);
      pending.catch(() => entries.delete(key));
    }
    return pending;
  }
}
