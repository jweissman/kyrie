import type { AheadIndex } from './engine-ahead';
import { ParseCache, TextHash, type Module, type ParseStorage } from 'kyr-lang';
import type { SnapshotStore } from '../../src/session/start-snapshots';

// The parses every new world asks for, made as the site was built (scripts/site-snapshots.ts, OR-1138): the shared
// rules, the kits and situations as written, the shapes of their templates, which a page's engine had parsed afresh at
// every first visit (a country drawn in the page, 12 s, against 4.7 s headless where they are kept on disk). Kept under
// the engine's content hash beside the worlds made ahead, by each key's hash as the browser keeps its own (ParseKeep);
// asked after what this browser kept itself. A start taken up from a world made ahead needs neither the fetch nor the parse.
export class ParsePack implements ParseStorage {
  // A store that asks the pack after another (the browser's own), and writes only to that one.
  constructor(private readonly store: ParseStorage | undefined, private readonly pack: Map<string, Module>) {}
  get(key: string): Module | undefined { return this.store?.get(key) ?? this.pack.get(TextHash.of(key)); }
  set(key: string, module: Module): void { this.store?.set(key, module); }
  static site?: SiteParses;
  static async ready(): Promise<void> { await this.site?.ready(); }
}

// One per worker. The index is cheap. Leave the pack on the server until the worker needs
// to draw a world. Keep the installed modules alone, never a resolved promise of the JSON too.
export class SiteParses {
  private reading?: Promise<void>;
  constructor(private readonly store: SnapshotStore, private readonly index: Promise<AheadIndex | undefined>) {}
  async drawsAtTitle(): Promise<boolean> {
    return !Object.keys((await this.index)?.seeds ?? {}).length;
  }
  ready(): Promise<void> {
    return this.reading ??= this.install().catch(() => undefined);
  }
  private async install(): Promise<void> {
    const key = (await this.index)?.parses;
    if (!key) { return; }
    const text = await this.store.read(key);
    if (!text) { return; }
    const pack = new Map(Object.entries(JSON.parse(text) as Record<string, Module>));
    ParseCache.store = new ParsePack(ParseCache.store, pack);
  }
}
