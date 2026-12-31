import { ParseCache, TextHash, type Module, type ParseStorage } from 'kyr-lang';
import type { SnapshotStore } from '../../src/session/start-snapshots';
import { Scenarios } from '../scenarios';
import { PackedLines } from './packed-lines';

// The parses every new world asks for, made as the site was built (scripts/site-snapshots.ts, OR-1138): the shared
// rules, the kits and situations as written, the shapes of their templates, which a page's engine had parsed afresh at
// every first visit (a country drawn in the page, 12 s, against 4.7 s headless where they are kept on disk). Kept under
// the engine's content hash beside the worlds made ahead, by each key's hash as the browser keeps its own (ParseKeep);
// asked after what this browser kept itself. Its text is fetched and read only where a world is to be drawn (ready): a
// start taken up from a world made ahead reads none of it, and waits for none of it (OR-13225).
export class ParsePack implements ParseStorage {
  // A store that asks the pack after another (the browser's own), and writes only to that one.
  constructor(private readonly store: ParseStorage | undefined, private readonly pack: Pick<PackedLines<Module>, 'get'>) {}
  get(key: string): Module | undefined { return this.store?.get(key) ?? this.pack.get(TextHash.of(key)); }
  set(key: string, module: Module): void { this.store?.set(key, module); }
  // A script is kept by its file's path within the root (KeptFiles), as the page's build names its files. A process
  // reading them from its disk names them whole, and it is the store beneath that knows its root: unsaid, none of the
  // pack's scripts was found there, and the gate's start read 41 of them again by the grammar (OR-13112).
  get root(): string | undefined { return this.store?.root; }
  private static from?: { store: SnapshotStore; key: Promise<string | undefined> } | undefined;
  private static text?: Promise<string | undefined>;
  private static read?: Promise<void>;
  // The pack under its key, to be fetched from the site's store; none from a file, or a site built without one.
  static given(store: SnapshotStore | undefined, key: Promise<string | undefined>): void {
    this.from = store && { store, key };
  }
  // Fetched, once: before it is read, where a world is sure to be drawn (the engine's worker). And with it the authored
  // texts, which are read wherever it is.
  static fetch(): Promise<string | undefined> {
    void Scenarios.texts.ready();
    return this.text ??= this.fetched();
  }
  private static async fetched(): Promise<string | undefined> {
    try {
      const key = await this.from?.key;
      return key ? await this.from!.store.read(key) : undefined;
    } catch { return undefined; }
  }
  // Read once, when a world is first to be drawn, and asked from then on after the store the engine keeps (ParseKeep):
  // whatever is fetched by then; nothing, without a pack.
  static ready(): Promise<void> {
    this.read ??= this.fetch().then(text => {
      if (!text) { return; }
      ParseCache.store = new ParsePack(ParseCache.store, PackedLines.of<Module>(text));
      // The text let go: what is asked of the pack from now on is read of its bytes.
      this.text = Promise.resolve(undefined);
    }).catch(() => undefined);
    return this.read;
  }
}
