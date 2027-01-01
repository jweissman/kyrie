import type { Point } from 'kyr-cartographer';
import { ArenaGait } from './arena-gait';
import type { ArenaGround } from './arena-ground';

// Whoever walks about an arena: where they are and which way they are going, in ticks of one length, so that the same
// presses walk the same walk however fast it is drawn. It is drawn between the last tick and the one before.
export class ArenaWalk {
  // Ticks to a second; squares walked in one; and how much of the way to its new pace a body gets in a tick,
  // which is most of it in a tenth of a second.
  static readonly ticks = 30;
  static readonly full = 6.75;
  private static readonly gather = 0.7;
  at: [number, number];
  facing = Math.PI / 2;
  // How many double steps they have taken in all, by which their limbs are drawn: longer ones the faster they go.
  gone = 0;
  private was: [number, number];
  private before = 0;
  private paced = 0;
  private going: [number, number] = [0, 0];
  private heading: Point = [0, 0];
  private way: Point[] = [];
  // The side by which they last went round something, 1 to the right of their way and -1 to the left.
  private side = 1;
  constructor(private readonly ground: ArenaGround, start: Point) { this.at = ground.stood(start); this.was = this.at; }
  // By the keys: so much across and down. It ends any walk to a place.
  head(to: Point): void { this.heading = to; if (to[0] || to[1]) { this.way = []; } }
  // To a place, as near as can be stood; where that is, if there is a way.
  to(place: Point): Point | undefined { this.way = this.ground.way(this.at, place); return this.way.at(-1); }
  get goal(): Point | undefined { return this.way.at(-1); }
  get moving(): boolean {
    return this.way.length > 0 || this.heading[0] !== 0 || this.heading[1] !== 0 || Math.hypot(...this.going) > 0.01
      || this.was[0] !== this.at[0] || this.was[1] !== this.at[1];
  }
  tick(): void {
    const [x, y] = this.wanted(), { gather } = ArenaWalk, each = ArenaWalk.full / ArenaWalk.ticks;
    [this.was, this.before, this.paced] = [this.at, this.gone, Math.hypot(...this.going)];
    this.going = [this.going[0] + (x - this.going[0]) * gather, this.going[1] + (y - this.going[1]) * gather];
    if (!x && !y && Math.hypot(...this.going) < 0.05) { this.going = [0, 0]; return; }
    this.at = this.moved([this.going[0] * each, this.going[1] * each]);
    const went = Math.hypot(this.at[0] - this.was[0], this.at[1] - this.was[1]);
    this.gone += went / ArenaGait.of(Math.hypot(...this.going)).whole;
    if (x || y) {
      const turn = Math.atan2(y, x) - this.facing;
      this.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.75;
    }
  }
  // Where a step brings them: along whatever stops it, and round it where it all but stops them.
  private moved([dx, dy]: Point): [number, number] {
    const [x, y] = this.at, at = this.ground.stood([x + dx, y + dy]), long = Math.hypot(dx, dy);
    const got = ((at[0] - x) * dx + (at[1] - y) * dy) / (long || 1);
    if (long < 0.02 || got > long * 0.35) { return at; }
    const round = this.ground.aside(this.at, [dx / long, dy / long], this.side);
    if (!round) { return at; }
    this.side = round.side;
    return this.ground.stood([x + round.to[0] * long, y + round.to[1] * long]);
  }
  // Which way, and how much of their pace: by the keys, or to the next corner of the way, slower at the end of it.
  private wanted(): Point {
    const long = Math.hypot(...this.heading as [number, number]), each = ArenaWalk.full / ArenaWalk.ticks;
    if (long) { return [this.heading[0] / long, this.heading[1] / long]; }
    while (this.way.length) {
      const [next] = this.way, dx = next![0] - this.at[0], dy = next![1] - this.at[1], far = Math.hypot(dx, dy);
      if (far < (this.way.length > 1 ? 0.3 : each / 2)) { this.way.shift(); continue; }
      // The last of the way is walked, and not run.
      const pace = this.way.length > 1 ? 1 : Math.max(Math.min(0.3, far / each), Math.min(1, far / 1.8));
      return [dx / far * pace, dy / far * pace];
    }
    return [0, 0];
  }
  // Where they are drawn, so much of the way from the last tick but one to the last; how far they have gone; and how
  // much of their pace they are at.
  between(part: number): { at: [number, number]; gone: number; pace: number } {
    const [[x, y], [bx, by]] = [this.at, this.was];
    return { at: [bx + (x - bx) * part, by + (y - by) * part], gone: this.before + (this.gone - this.before) * part,
      pace: Math.min(1, this.paced + (this.pace - this.paced) * part) };
  }
  // How much of their full pace they are at.
  get pace(): number { return Math.hypot(...this.going); }
  // Which way they press on, and how hard, whatever stops them.
  get heads(): Point {
    const each = ArenaWalk.full / ArenaWalk.ticks;
    return [this.going[0] * each, this.going[1] * each];
  }
  // Stopped where they are; and set down at another place.
  stop(): void { [this.going, this.way] = [[0, 0], []]; }
  set(at: Point): void { this.stop(); this.at = this.ground.stood(at); this.was = this.at; }
}
