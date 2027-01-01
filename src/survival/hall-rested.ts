import { HallClock } from './hall-clock';

// A spell that goes off by itself and then rests. pace: how long it rests, as a part of what it would; few: it goes off
// at a blow, however few there are (Stands).
export abstract class HallRested {
  pace = 1;
  ready = 0;
  few = false;
  // For how many it waits, where it may wait at all.
  protected least(many: number): number { return this.few ? 1 : many; }
  again(tick: number): void { this.ready = tick; }
  protected rests(tick: number, seconds: number): void {
    this.ready = tick + Math.round(seconds * this.pace * HallClock.ticks);
  }
}
