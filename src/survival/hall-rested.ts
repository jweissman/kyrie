import { HallClock } from './hall-clock';
import type { Body } from './hall-types';

// A spell that goes off by itself and then rests. pace: how long it rests, as a part of what it would (Stands).
// answering: it goes off only as somebody strikes whoever plays, and at them, all of it, and then rests as it ever does
// (DR-758).
export abstract class HallRested {
  pace = 1;
  answering = false;
  // Whether it stands in the first place, and goes off again and again.
  protected get often(): boolean { return this.pace < 1; }
  protected ready = 0;
  // Who struck last, and when.
  protected by?: Body | undefined;
  private struck = -Infinity;
  // For how many seconds after a blow it may yet go off at it.
  private static readonly after = 0.4;
  blown(by: Body, tick: number): void {
    if (this.answering && tick >= this.ready) { [this.by, this.struck] = [by, tick]; }
  }
  // How many ticks until it can go off again.
  rests(tick: number): number { return Math.max(0, this.ready - tick); }
  // Whether it can go off now.
  protected due(tick: number): boolean {
    return tick >= this.ready && (!this.answering || tick - this.struck <= HallRested.after * HallClock.ticks);
  }
  protected gone(tick: number, seconds: number): void {
    [this.ready, this.struck] = [tick + Math.round(seconds * this.pace * HallClock.ticks), -Infinity];
  }
}
