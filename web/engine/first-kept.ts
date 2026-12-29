import type { SnapshotStore } from '../../src/session/start-snapshots';
import type { Frame, Request, Setting } from '../../src/creation/protocol';
import type { CreationState } from './engine-creation';

// What the site was built with ahead (see EngineAhead.index): its content, and for each seed made ahead, its country as
// creation reads it and the starts kept for it, by key.
// parses: the key of the parses every new world asks for, made as the site was built (ParsePack), where it was.
// countries: the keys of a seed's country kept beside its start (its drawing, its kits' placing and the country itself,
// CountryCache's store), for any life made for the seed to come into (OR-7850).
// first: the keys of the engine's own answers to Set out now on the seed (FirstKept), its opening told apart or not.
export interface AheadIndex { content: string;
  seeds: Record<string, { setting: string; starts: string[]; countries?: string[];
    first?: Record<'apart' | 'plain', string> }>; parses?: string }
// What a first frame was told for: the seed, and whether the page tells its opening apart (Request set-out's apart).
export interface FirstAsk { seed: string; apart: boolean }
// The engine's three answers to it, in the order they are asked.
export interface FirstAnswers { setting: Setting; creation: CreationState; frame: Frame }
type Asking = (request: Request) => Promise<unknown>;

// The first frame of a world made ahead, told once by the engine as the site is built (OR-10400): the answers Set out
// now has of the engine's host on a start taken up (scripts/site-snapshots.ts), kept beside the start under the same
// content hash. The page draws them as it draws any the engine sends (KeptStart), while its worker begins and answers
// the same three questions, which must come to the same frame. No runtime is imported here: the page reads this too.
export class FirstKept {
  static readonly indexKey = 'index';
  static readonly version = 1;
  // What Set out now asks of the engine, one after another: the country, the life, and the setting out. The site's
  // build and the specs ask them here, so that what is kept is the answer to what the page asks.
  static async asked(of: FirstAsk, ask: Asking): Promise<FirstAnswers> {
    const setting = await ask({ kind: 'world', seed: of.seed }) as Setting;
    const creation = await ask({ kind: 'creation' }) as CreationState;
    const frame = await ask({ kind: 'set-out', rolled: true, apart: of.apart }) as Frame;
    return { setting, creation, frame };
  }
  // What the page asks of the engine behind the first frame kept, the country and the setting out alone: the life's own
  // page is kept with that frame and read by nothing in the engine, and its making had stood between Play and the first
  // press answered, a tenth of the wait (OR-13225).
  static async behind(of: FirstAsk, ask: Asking): Promise<Frame> {
    await ask({ kind: 'world', seed: of.seed });
    return await ask({ kind: 'set-out', rolled: true, apart: of.apart }) as Frame;
  }
  // A frame as it is compared: all of it but how long it took, which is no part of what it says.
  static said(frame: Frame): string { return JSON.stringify({ ...frame, timing: undefined }); }
  // The answers as kept, what they answer with them (read back and compared, never only named by a hash).
  static written(of: FirstAsk, answers: FirstAnswers): string {
    return JSON.stringify({ version: this.version, ask: of,
      answers: { ...answers, frame: { ...answers.frame, timing: undefined } } });
  }
  private static parsed(text: string, of: FirstAsk): FirstAnswers | undefined {
    const kept = JSON.parse(text) as { version: number; ask: FirstAsk; answers: FirstAnswers };
    return kept.version === this.version && kept.ask.seed === of.seed && kept.ask.apart === of.apart ? kept.answers
      : undefined;
  }
  // The site's index; none of other content, nor one that will not read.
  static async index(store: SnapshotStore): Promise<AheadIndex | undefined> {
    try {
      const text = await store.read(this.indexKey), read = text ? JSON.parse(text) as AheadIndex : undefined;
      return read?.content === store.content ? read : undefined;
    } catch { return undefined; }
  }
  // The answers kept for this very ask; none for another, or where none will read: the engine is waited for, as ever.
  static async read(of: FirstAsk, store: SnapshotStore, index: AheadIndex | undefined):
    Promise<FirstAnswers | undefined> {
    const key = index?.seeds[of.seed]?.first?.[of.apart ? 'apart' : 'plain'];
    if (!key?.startsWith(`${store.content}-`)) { return undefined; }
    try {
      const text = await store.read(key);
      return text ? this.parsed(text, of) : undefined;
    } catch { return undefined; }
  }
  // One of the seeds made ahead, at random, for a new life; none where there are none.
  static seed(pool: readonly string[]): string | undefined {
    const at = new Uint32Array(1);
    crypto.getRandomValues(at);
    return pool[at[0]! % pool.length];
  }
}
