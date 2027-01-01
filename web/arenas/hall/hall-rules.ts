import { HallClock } from '../../../src/survival/hall-clock';
import type { Hand, Place } from '../../../src/survival/hall-types';
import type { Said, Told, Trod } from './hall-told';

// The worker as the page needs it: what is told to one, and what is heard of it.
export interface Far { postMessage(told: Told): void; onmessage: ((e: MessageEvent<Said>) => void) | null;
  onerror?: ((e: ErrorEvent) => void) | null }
export type Heard = Extract<Said, { receipts: unknown }>;

// The page's end of the rules. It keeps their clock, of even ticks, by the time the frames take; sends where whoever
// plays was at each; and holds what comes back until a frame asks for it. Nothing here is waited for.
export class HallRules {
  // How whole whoever plays is, once the rules are ready; and whether there are none to be had.
  hp?: number;
  none = false;
  private spare = 0;
  private hand: Hand = {};
  private heard: Heard[] = [];
  private was?: Place;
  constructor(private readonly far: Far | undefined, private readonly key: string) {
    if (!far) { this.none = true; return; }
    far.onerror = this.stopped.bind(this);
    far.onmessage = this.said.bind(this);
    this.opens(0);
  }
  // Another fight, with so many rats.
  opens(rats: number): void {
    [this.hp, this.heard, this.hand] = [undefined, [], {}];
    this.far?.postMessage({ key: this.key, rats });
  }
  private stopped({ message }: { message: string }): void {
    console.error('The rules of the hall have stopped', message);
    this.none = true;
  }
  // What is still said of a fight that another has taken the place of is let go.
  private said({ data }: MessageEvent<Said>): void {
    if ('ready' in data) { this.hp = data.ready.hp; } else if (this.hp !== undefined) { this.heard.push(data); }
  }
  // Done at the next tick there is.
  does(hand: Hand): void { this.hand = { ...this.hand, ...hand }; }
  // So many milliseconds gone by, in which they came to a place.
  on(ms: number, at: Place): void {
    const each = 1000 / HallClock.ticks, was = this.was ?? at, trod: Trod[] = [];
    this.was = [at[0], at[1]];
    if (this.hp === undefined || this.none) { return; }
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
  taken(): readonly Heard[] { return this.heard.splice(0); }
}
