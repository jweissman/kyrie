import type { Point } from 'kyr-cartographer';
import { Pace } from '../../../src/rules/pace';
import type { Ground } from '../../../src/survival/hall-types';
import { ArenaGait } from '../arena-gait';
import type { ArenaGround } from '../arena-ground';

// Whoever a hand walks about, moved by each frame as it is drawn and not by ticks: the frame that reads the hand is the
// one that has them further on, and at their full pace (OR-14205). Nothing of where they are is eased; only the turn of
// their body and the swing of their limbs take a moment, as a body's do.
export class HandWalk {
  // Squares in a second, for one who has chosen no quicker legs.
  static readonly full = Pace.foot;
  // How long, in milliseconds, a body takes to turn most of the way, and its limbs to be at their new pace.
  private static readonly turns = 28;
  private static readonly limbs = 45;
  // No more than so far at a time, or a wall would be gone through.
  private static readonly step = 0.2;
  // Squares in a second, for now.
  full = HandWalk.full;
  at: [number, number];
  facing = Math.PI / 2;
  // How many double steps they have taken; and how much of their full pace their limbs are at.
  gone = 0;
  pace = 0;
  private way: Point[] = [];
  // A leap that they are in the middle of: from where, to where, for how many seconds, and how long since.
  private leap?: { from: Point; to: Point; lasts: number; since: number } | undefined;
  // How high off the floor they are at the most, in squares: of a leap on the spot, and for each square of it.
  private static readonly rises = { least: 0.7, each: 0.09 } as const;
  // How high they are now.
  up = 0;
  // How high that is which they are over, where the floor is not all of one height: of a leap from one to another, as
  // far as they have come between the two.
  get floor(): number | undefined {
    const { ground, leap, at } = this;
    if (!ground.high || !leap) { return ground.high?.(at); }
    const from = ground.high(leap.from);
    return from + (ground.high(leap.to) - from) * Math.min(1, leap.since / leap.lasts);
  }
  private side = 1;
  constructor(private readonly ground: ArenaGround & Partial<Ground>, start: Point) { this.at = ground.stood(start); }
  // To a place, round what is between; where that is, if there is a way.
  to(place: Point): Point | undefined { this.way = this.ground.way(this.at, place); return this.goal; }
  get goal(): Point | undefined { return this.way.at(-1); }
  stop(): void { this.way = []; }
  // Off the floor and over whoever is between, and down at a place; until then the hand does nothing.
  leaps(to: Point, lasts: number): void {
    this.leap = { from: this.at, to, lasts, since: 0 };
    this.way = [];
  }
  private aloft(ms: number): boolean {
    const { leap } = this, { least, each } = HandWalk.rises;
    if (!leap) { return false; }
    const { from: [x, y], to, lasts } = leap, part = Math.min(1, (leap.since += ms / 1000) / lasts);
    const [dx, dy] = [to[0] - x, to[1] - y], far = Math.hypot(dx, dy);
    this.at = [x + dx * part, y + dy * part];
    this.up = (least + each * far) * 4 * part * (1 - part);
    this.pace *= Math.exp(-ms / HandWalk.limbs);
    if (far > 0.1) { this.turn(Math.atan2(dy, dx), ms); }
    if (part === 1) { [this.leap, this.up, this.pace] = [undefined, 0, 0]; }
    return true;
  }
  turn(facing: number, ms: number): void {
    const by = facing - this.facing, part = 1 - Math.exp(-ms / HandWalk.turns);
    this.facing += Math.atan2(Math.sin(by), Math.cos(by)) * part;
  }
  // So many milliseconds on: as they are headed by hand (so much across and down), which ends any way they were on; or
  // else along their way. Whether they went.
  on(ms: number, heading?: Point): boolean {
    if (this.aloft(ms)) { return false; }
    const from = this.at, far = this.full * (this.ground.slows?.(from) ?? 1) * ms / 1000;
    if (heading) { this.way = []; }
    if (heading?.some(Boolean)) { this.goes(heading, far); } else { this.along(far); }
    const went = Math.hypot(this.at[0] - from[0], this.at[1] - from[1]), pace = Math.min(1, went / (far || 1));
    this.pace += (pace - this.pace) * (1 - Math.exp(-ms / HandWalk.limbs));
    if (pace < 0.02 && this.pace < 0.02) { this.pace = 0; }
    this.gone += went / ArenaGait.of(this.pace).whole;
    const to = heading ?? [this.at[0] - from[0], this.at[1] - from[1]];
    if (to.some(Boolean)) { this.turn(Math.atan2(to[1], to[0]), ms); }
    return went > 1e-4;
  }
  // From corner to corner, all of the distance gone in the one frame, and the last place come to exactly.
  private along(far: number): void {
    let left = far;
    while (this.way.length && left > 1e-6) {
      const [next] = this.way as [Point], dx = next[0] - this.at[0], dy = next[1] - this.at[1],
        off = Math.hypot(dx, dy);
      const was = this.at, by = Math.min(off, left);
      if (off > 1e-3) { this.goes([dx, dy], by); }
      left -= by;
      const got = Math.hypot(this.at[0] - was[0], this.at[1] - was[1]);
      if (by === off || got < by * 0.1) { this.way.shift(); }
    }
  }
  private goes([x, y]: Point, far: number): void {
    const long = Math.hypot(x, y), many = Math.ceil(far / HandWalk.step), by = far / many / long;
    for (let i = 0; i < many; i++) { this.at = this.moved([x * by, y * by]); }
  }
  // Where a step brings them: along whatever stops it, and round it where it all but stops them.
  private moved([dx, dy]: Point): [number, number] {
    const { ground, at: [x, y] } = this, at = ground.stood([x + dx, y + dy]), long = Math.hypot(dx, dy);
    if (((at[0] - x) * dx + (at[1] - y) * dy) / long > long * 0.35) { return at; }
    const round = ground.aside(this.at, [dx / long, dy / long], this.side);
    if (!round) { return at; }
    this.side = round.side;
    return ground.stood([x + round.to[0] * long, y + round.to[1] * long]);
  }
}
