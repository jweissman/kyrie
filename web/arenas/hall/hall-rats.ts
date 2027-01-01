import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';

// A rat as it is shown: where it was and is, by the last ticks the rules told of; how long since; which way it faces
// and how far it has run; and for how long it has lain dead.
export interface Rat { was: Point; at: Point; since: number; facing: number; gone: number; dead?: number }

// The rats that the rules tell of, carried by the frame from each place they are told to be at to the next.
export class HallRats {
  readonly all = new Map<number, Rat>();
  private static readonly each = 1000 / HallClock.ticks;
  // How long one lies there, in milliseconds.
  private static readonly lies = 6000;
  static is(id: string): boolean { return id.startsWith('rat-'); }
  clear(): void { this.all.clear(); }
  // Where each is now: its number, across and down.
  told(rats: Float32Array): void {
    for (let i = 0; i < rats.length; i += 3) {
      const at: Point = [rats[i + 1]!, rats[i + 2]!], rat = this.all.get(rats[i]!);
      if (rat) { Object.assign(rat, { was: HallRats.seen(rat), at, since: 0 }); continue; }
      this.all.set(rats[i]!, { was: at, at, since: 0, facing: 0, gone: 0 });
    }
  }
  where(id: string): Point | undefined {
    const rat = this.all.get(Number(id.slice(4)));
    return rat && HallRats.seen(rat);
  }
  falls(id: string): void {
    const rat = this.all.get(Number(id.slice(4)));
    if (rat && rat.dead === undefined) { Object.assign(rat, { dead: 0, was: HallRats.seen(rat),
      at: HallRats.seen(rat) }); }
  }
  static seen({ was, at, since }: Rat): Point {
    const part = Math.min(1, since / this.each);
    return [was[0] + (at[0] - was[0]) * part, was[1] + (at[1] - was[1]) * part];
  }
  on(ms: number): void {
    for (const [n, rat] of this.all) {
      if (rat.dead !== undefined) {
        rat.dead += ms;
        if (rat.dead > HallRats.lies) { this.all.delete(n); }
        continue;
      }
      const [dx, dy] = [rat.at[0] - rat.was[0], rat.at[1] - rat.was[1]], far = Math.hypot(dx, dy);
      // One that is only jostled does not turn about for it.
      if (far > 0.03) {
        const turn = Math.atan2(dy, dx) - rat.facing;
        rat.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-ms / 70));
      }
      if (rat.since < HallRats.each) { rat.gone += far * Math.min(ms, HallRats.each - rat.since) / HallRats.each; }
      rat.since += ms;
    }
  }
}
