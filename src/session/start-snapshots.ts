import { JoinOrder } from '../campaign/join-order';
import { PlaySession, type SessionCheckpoint } from './play-session';

// Where snapshots are kept: a directory on disk (the terminal, the gate: StartSnapshotFiles), or the site's own files
// (the page, fetched beside its scripts). content: the engine's and the data's content hash, which every key carries,
// so that a snapshot made by other code or of other data is never asked for.
export interface SnapshotStore {
  readonly content: string;
  read(key: string): Promise<string | undefined>;
  write?(key: string, text: string): Promise<void>;
}
// What a snapshot holds: the start it was made for (its ask, read back and compared, never only hashed) and the game as
// it stood before its first frame was told.
// This cache is keyed by source content. Keep its compiler output alongside the portable checkpoint.
interface Snapshot { version: 2; ask: string; checkpoint: SessionCheckpoint;
  records: SessionCheckpoint['save']['module']['semantic'] | null }

// A world made ahead (the snapshot start, OR-2710; the owner, 29 November: "with all these framework and language
// improvements we should start worlds in microseconds"). A world is deterministic by its seed and what it was drawn
// for, so its game as it stands before the first frame can be made once, kept, and taken up by deserialising it: a
// checkpoint of the session, resumed as this engine's own (trusted: the content hash says it is this engine's). It is
// only a cache: no store, or none kept for this ask, or one that will not read, and the world is drawn as ever; nothing
// in play knows which it was. Which starts are made ahead is the maker's (scripts/start-snapshots.ts), never play's.
export class StartSnapshots {
  static store?: SnapshotStore;
  static readonly version = 2;
  // The key of a start: the content hash, then a hash of the ask (its words, in order, as the caller gives them).
  static key(ask: unknown, content: string): string { return `${content}-${this.hash(JSON.stringify(ask))}`; }
  // The game kept for this ask, taken up; or none, and the caller draws it.
  static async take(ask: unknown, store = this.store): Promise<PlaySession | undefined> {
    if (!store) { return undefined; }
    const asked = JSON.stringify(ask), text = await store.read(this.key(ask, store.content)).catch(() => undefined);
    if (!text) { return undefined; }
    const kept = this.parsed(text);
    if (!kept || kept.ask !== asked || (kept.records !== null && !Array.isArray(kept.records))) { return undefined; }
    return this.resumed(kept);
  }
  // The game as it stands, before its first frame, kept for this ask.
  static async keep(ask: unknown, session: PlaySession, store = this.store): Promise<string | undefined> {
    if (!store?.write) { return undefined; }
    const key = this.key(ask, store.content);
    const checkpoint = session.checkpoint(true);
    const kept: Snapshot = { version: this.version, ask: JSON.stringify(ask), checkpoint,
      records: JoinOrder.compiled(session.campaign, checkpoint.save.joins) };
    await store.write(key, JSON.stringify(kept));
    return key;
  }
  private static parsed(text: string): Snapshot | undefined {
    try {
      const kept = JSON.parse(text) as Snapshot;
      return kept.version === this.version ? kept : undefined;
    } catch { return undefined; }
  }
  // Handed over (it was parsed for this alone), trusted and settled (this engine's, by its content hash, and kept
  // whole). One that will not open is no start: the world is drawn instead.
  private static resumed({ checkpoint, records }: Snapshot): PlaySession | undefined {
    try {
      if (records) { checkpoint.save.module.semantic = records; }
      return PlaySession.resume(checkpoint, { owned: true, trusted: true, settled: true });
    } catch {
      return undefined;
    }
  }
  // A short hash of text (53 bits, two multiplicative streams: cyrb53), the same in the terminal and the page.
  static hash(text: string): string {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
}
