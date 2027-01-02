import type { BuildAsked } from '../../../src/presentation/build-told';
import { HallClock } from '../../../src/survival/hall-clock';
import type { Kept } from '../../../src/survival/hall-kept';
import type { Calling, Hand, Place, Standing } from '../../../src/survival/hall-types';
import type { Floor } from './hall-room';
import type { FilmAsked, Said, ThingAsked, Told, Trod } from './hall-told';

// The worker as the page needs it: what is told to one, and what is heard of it.
export interface Far { postMessage(told: Told): void; terminate?(): void;
  onmessage: ((e: MessageEvent<Said>) => void) | null; onerror?: ((e: ErrorEvent) => void) | null }
export type Heard = Extract<Said, { receipts: unknown }>;

// What a play asks of the rules, or of whatever stands in for them (HallReel).
export type Runs = Pick<HallRules, 'you' | 'on' | 'taken' | 'does' | 'opens' | 'calling'>;

// The page's end of the rules. It keeps their clock, of even ticks, by the time the frames take; sends where whoever
// plays was at each; and holds what comes back until a frame asks for it. Nothing here is waited for.
export class HallRules {
  // How whoever plays stands, once the rules are ready; and whether there are none to be had.
  you?: Standing;
  none = false;
  private spare = 0;
  private hand: Hand = {};
  private heard: Heard[] = [];
  private was?: Place;
  // The key of a run nobody has asked for by name. A page that is not served in a secure way has no randomUUID.
  static key(): string { return crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36); }
  // A page opened from a file may begin no worker. It can still be walked about in.
  static worker(): Far | undefined {
    try { return new Worker('hall/hall-rules.js'); } catch { return undefined; }
  }
  // The calling that there is a run for, by the name of a class: a mage's, where it has none of its own.
  static as(of?: string | null): Calling { return of === 'warrior' ? of : 'mage'; }
  // floor, calling: the hall of every run there is here, and what whoever plays is in it.
  constructor(private readonly far: Far | undefined, key: string, floor?: Floor, readonly calling: Calling = 'mage') {
    if (!far) { this.none = true; return; }
    far.onerror = this.stopped.bind(this);
    far.onmessage = this.said.bind(this);
    this.opens(key, floor);
  }
  // A run begun, by its key; or taken up from where another stood.
  opens(key: string, floor?: Floor, from?: Kept): void {
    [this.you, this.heard, this.hand, this.was] = [undefined, [], {}, undefined];
    this.far?.postMessage({ key, calling: this.calling, ...floor && { floor }, ...from && { from } });
  }
  ends(): void { this.far?.terminate?.(); }
  private stopped({ message }: { message: string }): void {
    console.error('The rules of the hall have stopped', message);
    this.none = true;
  }
  // What is still said of a run that another has taken the place of is let go.
  private said({ data }: MessageEvent<Said>): void {
    if ('ready' in data) { this.you = data.ready; return; }
    if (!this.you) { return; }
    if ('film' in data) { this.filmed?.(data); return; }
    if ('level' in data) { this.offered?.(data); return; }
    if ('pack' in data) { this.you = data.you; this.packed?.(data); return; }
    this.heard.push(data);
  }
  // Who shows the film of one of the things that a level offers, or of one that they have.
  filmed?: (said: Extract<Said, { film: unknown }>) => void;
  films(film: FilmAsked | ThingAsked): void { this.far?.postMessage({ film }); }
  // Who shows what a level offers, among their things.
  offered?: (said: Extract<Said, { level: unknown }>) => void;
  // What is asked of the things of whoever plays, or only to be shown them, while nobody goes anywhere; and who hears
  // how they are after it.
  packed?: (said: Extract<Said, { pack: unknown }>) => void;
  packs(asked: BuildAsked | 'shown'): void { this.far?.postMessage({ pack: asked }); }
  // Done at the next tick there is.
  does(hand: Hand): void { this.hand = { ...this.hand, ...hand }; }
  // So many milliseconds gone by, in which they came to a place.
  on(ms: number, at: Place): void {
    const each = 1000 / HallClock.ticks, was = this.was ?? at, trod: Trod[] = [];
    this.was = [at[0], at[1]];
    if (!this.you || this.none) { return; }
    const before = this.spare;
    this.spare += ms;
    for (let due = each; due <= this.spare; due += each) {
      const part = (due - before) / ms;
      trod.push({ at: [was[0] + (at[0] - was[0]) * part, was[1] + (at[1] - was[1]) * part], ...this.hand });
      this.hand = {};
    }
    this.spare %= each;
    if (trod.length) { this.far!.postMessage({ trod }); }
  }
  taken(): readonly Heard[] {
    const last = this.heard.at(-1);
    if (last) { this.you = last.you; }
    return this.heard.splice(0);
  }
}
