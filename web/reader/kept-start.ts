import type { AheadIndex, FirstAnswers } from '../engine/first-kept';
import { FirstKept } from '../engine/first-kept';
import { SiteSnapshots } from '../engine/site-snapshots';
import type { SnapshotStore } from '../../src/session/start-snapshots';
import type { Frame, Handed } from '../../src/creation/protocol';
import { FlightRecorder } from './flight-recorder';

// A store that gives a file's bytes unread too (the site's).
type Fetched = SnapshotStore & { bytes?(key: string): Promise<ArrayBuffer | undefined> };

// The first frame of a world made ahead, as the page has it (FirstKept, OR-10400): the seed a new life begins in named
// from the site's own index, before the engine's worker has begun, and the engine's answers for it fetched while the
// title is up. Only a site built with them, of this very build's content, has any (a page read from a file has none);
// where there is none for what is asked, the page waits on the engine as it always did.
export class KeptStart {
  private static store: Fetched | undefined = SiteSnapshots.open();
  private static index?: Promise<AheadIndex | undefined>;
  private static named?: Promise<string | undefined>;
  private static readonly fetched = new Map<string, Promise<FirstAnswers | undefined>>();
  // Another store (a spec's), nothing of the last one's kept.
  static from(store: Fetched | undefined): void {
    this.store = store; this.index = this.named = this.held = undefined; this.fetched.clear();
  }
  // Whether the engine's own first frame, once it came, said what the kept one had (never anything else: a spec's).
  static held?: boolean;
  // Asked as the page starts, where a new life may be the first thing chosen: the seed named and its frame fetched, and
  // its start, for the engine (hand).
  static ready(apart: boolean, hand: (handed: Handed) => void): void {
    this.named ??= this.pool().then(pool => FirstKept.seed(pool));
    void this.named.then(seed => { if (seed) { void this.first(seed, apart); void this.start(seed, hand); } });
  }
  // The start the engine will be asked for, 13 MB, fetched while its worker's script is still being read, and handed to
  // it: fetched by the worker, once it had begun and heard which seed, it had been waited for by the first press
  // (OR-13225).
  private static async start(seed: string, hand: (handed: Handed) => void): Promise<void> {
    const { store } = this, given = (await this.read())?.seeds[seed]?.starts[0];
    if (!given || !store?.bytes) { return; }
    hand({ given, coming: true });
    const bytes = await store.bytes(given).catch(() => undefined);
    hand({ given, ...bytes ? { bytes } : {} });
  }
  // The seed a new life begins in, each named once; none where the site made none ahead (the engine rolls one).
  static async seed(): Promise<string | undefined> {
    const named = this.named;
    this.named = undefined;
    return await named ?? FirstKept.seed(await this.pool());
  }
  static first(seed: string, apart: boolean): Promise<FirstAnswers | undefined> {
    const store = this.store, at = `${seed} ${apart}`;
    if (!store) { return Promise.resolve(undefined); }
    const kept = this.fetched.get(at) ?? this.read().then(index => FirstKept.read({ seed, apart }, store, index));
    this.fetched.set(at, kept);
    return kept;
  }
  // The engine's own first frame come: whether it is the one the page has drawn since the press.
  static same(own: Frame, kept: Frame): boolean {
    this.held = FirstKept.said(own) === FirstKept.said(kept);
    if (!this.held) { FlightRecorder.record({ e: 'first-frame-differs' }); }
    return this.held;
  }
  private static read(): Promise<AheadIndex | undefined> {
    return this.index ??= this.store ? FirstKept.index(this.store) : Promise.resolve(undefined);
  }
  private static async pool(): Promise<string[]> { return Object.keys((await this.read())?.seeds ?? {}); }
}
