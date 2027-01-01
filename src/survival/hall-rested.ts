import { HallClock } from './hall-clock';

// A spell that goes off by itself and then rests. pace: how long it rests, as a part of what it would (Stands).
export abstract class HallRested {
  pace = 1;
  protected ready = 0;
  again(tick: number): void { this.ready = tick; }
  protected rests(tick: number, seconds: number): void {
    this.ready = tick + Math.round(seconds * this.pace * HallClock.ticks);
  }
}
