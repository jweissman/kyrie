import { ParseCache, TextHash, type Module, type ParseStorage } from 'kyr-lang';
import type { SnapshotStore } from '../../src/session/start-snapshots';

// The parses every new world asks for, made as the site was built (scripts/site-snapshots.ts, OR-1138): the shared
// rules, the kits and situations as written, the shapes of their templates, which a page's engine had parsed afresh at
// every first visit (a country drawn in the page, 12 s, against 4.7 s headless where they are kept on disk). Kept under
// the engine's content hash beside the worlds made ahead, by each key's hash as the browser keeps its own (ParseKeep);
// asked after what this browser kept itself. Its address is read as the engine starts. Fetch it only when a world is
// to be drawn (ready): a start taken up from a world made ahead reads none of it.
export class ParsePack implements ParseStorage {
  // A store that asks the pack after another (the browser's own), and writes only to that one.
  constructor(private readonly store: ParseStorage | undefined, private readonly pack: Map<string, Module>) {}
  get(key: string): Module | undefined { return this.store?.get(key) ?? this.pack.get(TextHash.of(key)); }
  set(key: string, module: Module): void { this.store?.set(key, module); }
  private static offered?: { store: SnapshotStore; key: Promise<string | undefined> };
  private static read?: Promise<void>;
  // A world made ahead has no files to parse. Keep only the address until a drawing actually asks.
  static offer(store: SnapshotStore | undefined, key: Promise<string | undefined>): void {
    if (store) { this.offered = { store, key }; }
  }
  private static async load() {
    const key = await this.offered?.key;
    return key ? this.offered?.store.read(key) : undefined;
  }
  // A concurrent draw and rules warm share the fetch and installation. Release the large JSON text afterwards.
  static ready(): Promise<void> {
    this.read ??= this.load().catch(() => undefined).then(text => {
      if (!text) { return; }
      const pack = new Map(Object.entries(JSON.parse(text) as Record<string, Module>));
      ParseCache.store = new ParsePack(ParseCache.store, pack);
    }).catch(() => undefined);
    return this.read;
  }
}
