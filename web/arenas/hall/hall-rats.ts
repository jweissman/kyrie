import type { Point } from 'kyr-cartographer';
import { HallClock } from '../../../src/survival/hall-clock';
import type { Body } from '../../../src/survival/hall-types';
import { HallWeb } from '../../../src/survival/hall-web';

// A rat as it is shown: where it was and is, by the last ticks the rules told of; how long since; which way it faces
// and how far it has run; for how long it has stood; for how long it has lain dead; and how long since it was last
// struck, and which way the blow went; all in milliseconds.
// held: whether a web has a hold on it.
export interface Rat { was: Point; at: Point; since: number; facing: number; gone: number; stood: number;
  held?: boolean; dead?: number; struck?: { since: number; way: Point } }

// The rats that the rules tell of, carried by the frame from each place they are told to be at to the next.
export class HallRats {
  readonly all = new Map<number, Rat>();
  private static readonly each = 1000 / HallClock.ticks;
  // How long one lies there, in milliseconds.
  private static readonly lies = 6000;
  // How long it takes to fall; and how long it must have stood before it is seen to, as one in a press starts and
  // stops by turns.
  private static readonly takes = { falling: 260, standing: 130 } as const;
  static is(id: string): boolean { return id.startsWith('rat-'); }
  clear(): void { this.all.clear(); }
  // What is told of one to the page: its number, across and down, and whether a web holds it.
  static telling(foe: Body): number[] {
    return [Number(foe.fighter.id.slice(4)), foe.at[0], foe.at[1], HallWeb.has(foe) ? 1 : 0];
  }
  told(rats: Float32Array): void {
    for (let i = 0; i < rats.length; i += 4) {
      const at: Point = [rats[i + 1]!, rats[i + 2]!], rat = this.all.get(rats[i]!);
      const held = !!rats[i + 3];
      if (rat) { Object.assign(rat, { was: HallRats.seen(rat), at, since: 0, held }); continue; }
      this.all.set(rats[i]!, { was: at, at, since: 0, facing: 0, gone: 0, stood: 0, held });
    }
  }
  where(id: string): Point | undefined {
    const rat = this.all.get(Number(id.slice(4)));
    return rat && HallRats.seen(rat);
  }
  // way: which way the blow went, a length of one.
  struck(id: string, way: Point): void {
    const rat = this.all.get(Number(id.slice(4)));
    if (rat) { rat.struck = { since: 0, way }; }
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
  // How far it is down, from 0 to 1; and whether it runs.
  static down({ dead }: Rat): number {
    return dead === undefined ? 0 : Math.min(1, (dead + 16) / this.takes.falling);
  }
  static runs({ stood }: Rat): boolean { return stood < this.takes.standing; }
  on(ms: number): void {
    for (const [n, rat] of this.all) {
      if (rat.struck) { rat.struck.since += ms; }
      if (rat.dead !== undefined) {
        rat.dead += ms;
        if (rat.dead > HallRats.lies) { this.all.delete(n); }
        continue;
      }
      const [dx, dy] = [rat.at[0] - rat.was[0], rat.at[1] - rat.was[1]], far = Math.hypot(dx, dy);
      rat.stood = far > 0.03 ? 0 : rat.stood + ms;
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
