import type { Cast } from '../rules/charms';
import { HallClock } from './hall-clock';
import type { Around, Stands } from './hall-standing';
import type { Place } from './hall-types';

// A spell that goes off by itself from a slot, whatever its family (OR-14338): when it does, and from where, is the
// same for all of them, as the charms grafted on it have it (Cast). What each does as it goes off is the family's own.
export abstract class HallCasting implements Stands {
  // How many seconds from one casting to the next; and from a casting to its echo.
  protected abstract readonly every: number;
  private static readonly echoes = 0.6;
  pace = 1;
  private ready = 0;
  private waits: { at: number; force: number }[] = [];
  constructor(readonly ability: string, protected readonly around: Around, readonly cast: Cast) {}
  // Whether there is anybody to go off at; it waits for somebody, and is not wasted.
  protected abstract wants(): boolean;
  // It goes off from a place, with so much of its force.
  protected abstract goes(from: Place, force: number, tick: number): void;
  // What of it is under way goes on.
  protected moves(_tick: number): void { /* Nothing, of a spell that is over as it goes off. */ }
  // How many ticks until it can go off again.
  rests(tick: number): number { return Math.max(0, this.ready - tick); }
  again(tick: number): void { this.ready = tick; }
  on(tick: number): void {
    const { cast: { when, again, force } } = this, { ticks } = HallClock;
    this.moves(tick);
    if (tick >= this.ready && this.wants()) {
      this.ready = tick + Math.round(this.every * this.pace * ticks);
      for (let n = 0; n <= again; n++) {
        this.waits.push({ at: tick + Math.round((when + n * HallCasting.echoes) * ticks), force: force / 2 ** n });
      }
    }
    const due = this.waits.filter(w => w.at <= tick);
    this.waits = this.waits.filter(w => w.at > tick);
    for (const one of due) { for (const from of this.around.casters()) { this.goes(from, one.force, tick); } }
  }
  // A way so much of a turn from another.
  protected static turned([x, y]: Place, by: number): Place {
    const [c, s] = [Math.cos(by), Math.sin(by)];
    return [x * c - y * s, x * s + y * c];
  }
}
