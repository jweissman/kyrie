import { PresentationResources, type Hung } from '../ports/presentation-resources';
import { DangerSense } from '../presentation/danger-sense';
import type { WrittenForecast } from '../presentation/forecast-scope';
import { PlaySession, type KeptCheckpoint } from './play-session';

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
// forecasts: every answer reckoned already of the fights its first frame warns of (ForecastScopes.written), where the
// maker had it told once beside the game; paintings: who in it hangs in what. Both are worked out of the world alone,
// and had been most of a first screen (OR-11262: the forecasts, fought out by trial, 0.4 s of it, and the paintings
// 0.2).
interface Snapshot extends KeptCheckpoint { version: 6; ask: string; forecasts: WrittenForecast[]; paintings: Hung }

// A world made ahead (the snapshot start, OR-2710; the owner, 29 November: "with all these framework and language
// improvements we should start worlds in microseconds"). A world is deterministic by its seed and what it was drawn
// for, so its game as it stands before the first frame can be made once, kept, and taken up by deserialising it: a
// checkpoint of the session, resumed as this engine's own (trusted: the content hash says it is this engine's). It is
// only a cache: no store, or none kept for this ask, or one that will not read, and the world is drawn as ever; nothing
// in play knows which it was. Which starts are made ahead is the maker's (scripts/start-snapshots.ts), never play's.
export class StartSnapshots {
  static store?: SnapshotStore;
  static readonly version = 6;
  // The key of a start: the content hash, then a hash of the ask (its words, in order, as the caller gives them).
  static key(ask: unknown, content: string): string { return `${content}-${this.hash(JSON.stringify(ask))}`; }
  // The game kept for this ask, taken up; or none, and the caller draws it.
  static async take(ask: unknown, store = this.store): Promise<PlaySession | undefined> {
    if (!store) { return undefined; }
    const asked = JSON.stringify(ask), text = await store.read(this.key(ask, store.content)).catch(() => undefined);
    if (!text) { return undefined; }
    const kept = this.parsed(text);
    return kept?.ask === asked ? this.resumed(kept) : undefined;
  }
  // The game as it stands, before its first frame, kept for this ask.
  static async keep(ask: unknown, session: PlaySession, store = this.store): Promise<string | undefined> {
    if (!store?.write) { return undefined; }
    const key = this.key(ask, store.content);
    const kept: Snapshot = { version: this.version, ask: JSON.stringify(ask), ...session.setDown(),
      forecasts: DangerSense.written(session.campaign),
      paintings: PresentationResources.sittings().written(session.campaign) };
    await store.write(key, this.plain(JSON.stringify(kept)));
    return key;
  }
  // Every letter past ASCII written by its number, as JSON lets it be: a page holds a text with one of them in it at
  // two bytes a letter, and for a thousand such in 16 MB was three times as long reading them out (OR-13480).
  private static plain(json: string): string {
    return json.replace(/[\u0080-\uffff]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  }
  private static parsed(text: string): Snapshot | undefined {
    try {
      const kept = JSON.parse(text) as Snapshot;
      return kept.version === this.version ? kept : undefined;
    } catch { return undefined; }
  }
  // Handed over (it was parsed for this alone), trusted and settled (this engine's, by its content hash, and kept
  // whole). One that will not open is no start: the world is drawn instead.
  private static resumed({ checkpoint, facts, forecasts, paintings }: Snapshot): PlaySession | undefined {
    try {
      const session = PlaySession.resume(checkpoint, { owned: true, trusted: true, settled: true, facts });
      DangerSense.given(session.campaign, forecasts);
      PresentationResources.sittings().given(session.campaign, paintings);
      return session;
    } catch { return undefined; }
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
