import type { Signature } from './module';
import { ParseCache } from './parse-cache';
import { TextHash } from './text-hash';

// The checks kept by content (CheckedActions.alike), kept on disk too, beside the parses, under the language's edition
// (ParseCache.store), so that the first start in a new process passes what an earlier one checked (OR-8386): a page's
// every life begins in a new worker, its country's 4,598 declarations checked whole there, about 100 ms of a kept
// start. A check read back holds as one kept in the process does, where every lookup it made answers as it did, by the
// same rule or a laxer one; its capabilities said by their content (they are another process's array). Read once in a
// process, at its first miss; what is checked after it gathered, and written back once checking rests (`rest` after the
// last check added): written at the end of each turn of the loop, a cold start had written its growing table whole
// sixteen times over, half a second of it (OR-7850). And written back only where a tenth of it or more is new
// (`worth`): a process that starts one small world after another, each with a few checks of its own, had written
// fourteen thousand rows whole after every one, a tenth of the small specs' time (OR-13306); fewer are sooner checked
// again than written.
export interface Stored { joined: boolean; cap: string; noted: string[] }
interface Written { notes: string[]; rows: [string, 0 | 1, string, number[]][] }
export class ChecksKept {
  // Those read back and those checked since, one table, made at the first miss (never as the module loads).
  private static read?: Map<string, Stored>;
  // How many are new since it was read or written.
  private static fresh = 0;
  private static pending?: ReturnType<typeof setTimeout>;
  static readonly rest = 250;
  // The most kept: a world's declarations, a few thousand; a store over it is let go and begun again.
  static readonly most = 1 << 15;
  // The part of the table that is new, for it to be worth writing whole.
  private static readonly worth = 1 / 10;
  private static get key(): string | undefined {
    const store = ParseCache.store;
    return store ? `\u0003checks:${store.edition ?? ''}` : undefined;
  }
  static get(content: string): Stored | undefined {
    return this.loaded().get(content);
  }
  static add(content: string, stored: Stored): void {
    if (!this.key) { return; }
    // One read back and passed is kept as it was: written again, the whole store had been rewritten at every start.
    const was = this.loaded().get(content);
    if (was && was.cap === stored.cap && was.joined === stored.joined) { return; }
    this.loaded().delete(content);
    this.loaded().set(content, stored);
    this.fresh++;
    this.last = performance.now();
    if (this.fresh < this.loaded().size * this.worth) { return; }
    this.pending ??= setTimeout(() => { ChecksKept.rested(); }, this.rest);
  }
  // When the last check was added; written back once none has been for `rest`, else waited for again.
  private static last = 0;
  private static rested(): void {
    const quiet = performance.now() - this.last;
    if (quiet >= this.rest) { this.flush(); return; }
    this.pending = setTimeout(() => { ChecksKept.rested(); }, this.rest - quiet);
  }
  // What a check's capabilities are, by their content: the same for the same signatures in any process.
  // Kept for the last given: a pass gives every check the same array.
  static cap(capabilities: Signature[]): string {
    if (this.lastCap?.of !== capabilities) {
      this.lastCap = { of: capabilities, cap: TextHash.of(JSON.stringify(capabilities)) };
    }
    return this.lastCap.cap;
  }
  private static lastCap?: { of: Signature[]; cap: string };
  private static loaded(): Map<string, Stored> {
    if (this.read) { return this.read; }
    this.read = new Map();
    const key = this.key, written = key ? ParseCache.store?.get(key) as unknown as Written | undefined : undefined;
    if (!written?.rows) { return this.read; }
    for (const [content, joined, cap, at] of written.rows) {
      this.read.set(content, { joined: joined === 1, cap, noted: at.map(i => written.notes[i]!) });
    }
    return this.read;
  }
  // The checks gathered since, written back with those read (the oldest let go past the most).
  static flush(): void {
    clearTimeout(this.pending); this.pending = undefined;
    const key = this.key, store = ParseCache.store;
    if (!key || !store || !this.fresh) { return; }
    const rows = [...this.loaded()].slice(-this.most), notes: string[] = [], index = new Map<string, number>();
    const written: Written = { notes, rows: rows.map(([c, s]) => [c, s.joined ? 1 : 0, s.cap,
      s.noted.map(n => ChecksKept.at(n, notes, index))]) };
    store.set(key, written as never);
    this.read = new Map(rows); this.fresh = 0;
  }
  // A note's place in the table, written there the first time it is met.
  private static at(note: string, notes: string[], index: Map<string, number>): number {
    let i = index.get(note);
    if (i === undefined) { i = notes.push(note) - 1; index.set(note, i); }
    return i;
  }
  // Every check let go (a spec's).
  static forget(): void {
    clearTimeout(this.pending); this.pending = undefined;
    this.read = undefined; this.fresh = 0; this.lastCap = undefined;
  }
}
