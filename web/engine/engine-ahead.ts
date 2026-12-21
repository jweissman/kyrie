import type { OriginOpening } from '../../src/world/origin-opening';
import type { PlaySession } from '../../src/session/play-session';
import { StartSnapshots, type SnapshotStore } from '../../src/session/start-snapshots';
import type { Setting } from '../../src/creation/protocol';
// What the site was built with ahead (see EngineAhead.index): its content, and for each seed made ahead, its country as
// creation reads it and the starts kept for it, by key.
// parses: the key of the parses every new world asks for, made as the site was built (ParsePack), where it was.
// countries: the keys of a seed's country kept beside its start (its drawing, its kits' placing and the country itself,
// CountryCache's store), for any life made for the seed to come into (OR-7850).
export interface AheadIndex { content: string;
  seeds: Record<string, { setting: string; starts: string[]; countries?: string[];
    opening?: { id: string; told: OriginOpening } }>; parses?: string }

// The worlds the page's New Game draws first, made ahead as the site is built (OR-2711; StartSnapshots, OR-2710): for
// each seed of the pool, the country as creation reads it (its Setting) and the start Set out now asks (the life rolled
// from creation's own defaults), each kept under the engine's content hash and fetched beside the engine's script.
// The title names a seed of the pool where the site has one, so that Play and Set out now take up a world made ahead
// instead of drawing and composing one in the worker; a life made in creation, a seed named, another country, or a
// site built without them, draws its world as ever (a cache: nothing in play knows which it was).
export class EngineAhead {
  // The site's own (SiteSnapshots), set by the worker; a spec's, or none.
  static store?: SnapshotStore;
  private static read?: { store: SnapshotStore; index: Promise<AheadIndex | undefined> };
  static readonly indexKey = 'index';
  // What a start is kept by: the page's start as EngineStarts keys it (who comes, and why).
  static ask(key: string): unknown[] { return ['page', key]; }
  static settingAsk(seed: string, terrain?: string): unknown[] { return ['setting', seed, terrain ?? null]; }
  // The site's index, read once a store; one of other content is none.
  static index(store = this.store): Promise<AheadIndex | undefined> {
    if (!store) { return Promise.resolve(undefined); }
    if (this.read?.store !== store) {
      const index = store.read(this.indexKey).then(text => {
        const read = text ? JSON.parse(text) as AheadIndex : undefined;
        return read?.content === store.content ? read : undefined;
      }).catch(() => undefined);
      this.read = { store, index };
    }
    return this.read.index;
  }
  // The seeds made ahead, for the title to name one of.
  static async seeds(): Promise<string[]> { return Object.keys((await this.index())?.seeds ?? {}); }
  // The opening's first lines are the same for every life in this country. An explicitly
  // different opening or a site of another edition must read its own source.
  static async opening(seed: string, id: string, store = this.store): Promise<OriginOpening | undefined> {
    const entry = (await this.index(store))?.seeds?.[seed]?.opening;
    const told = entry?.told;
    return entry?.id === id && told?.dark === true && typeof told.title === 'string'
      && Array.isArray(told.beats) && told.beats.length && told.beats.every(b => typeof b === 'string' && b)
      ? told : undefined;
  }
  // The country creation reads for a seed made ahead; none for another.
  static async setting(seed: string, terrain?: string): Promise<Setting | undefined> {
    const store = this.store, ahead = (await this.index())?.seeds[seed];
    if (!store || !ahead || terrain) { return undefined; }
    const text = await store.read(StartSnapshots.key(this.settingAsk(seed), store.content)).catch(() => undefined);
    return text ? JSON.parse(text) as Setting : undefined;
  }
  // Whether a start is kept for these choices (so that nothing is drawn ahead for it), and the start, taken up.
  static async has(key: string): Promise<boolean> {
    const store = this.store, index = await this.index();
    return !!store && Object.values(index?.seeds ?? {})
      .some(s => s.starts.includes(StartSnapshots.key(this.ask(key), store.content)));
  }
  // The country kept for a seed made ahead, fetched while a life is made for it (a store that can hold it ahead:
  // SiteSnapshots), so that its setting out comes into the country, not a country drawn and composed again (OR-7850).
  // Asked again, the fetch under way is waited for (SiteSnapshots.preload).
  static async countries(seed: string): Promise<void> {
    const store = this.store as (SnapshotStore & { preload?(keys: readonly string[]): Promise<void> }) | undefined;
    if (!store?.preload) { return; }
    await store.preload((await this.index())?.seeds[seed]?.countries ?? []).catch(() => undefined);
  }
  static async start(key: string): Promise<PlaySession | undefined> {
    return await this.has(key) ? StartSnapshots.take(this.ask(key), this.store) : undefined;
  }
}
