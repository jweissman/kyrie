import type { Point } from 'kyr-cartographer';
import { Pace } from '../../src/rules/pace';
import { ArenaGait } from './arena-gait';
import type { ArenaGround } from './arena-ground';

// All that a tick changes of them.
interface Step {
  at: [number, number]; going: [number, number]; limbs: number; gone: number; facing: number; side: number;
  way: Point[];
}

// Whoever walks about an arena: where they are and which way they are going, in ticks of one length, so that the same
// presses walk the same walk however fast it is drawn. It is drawn carried on from the last tick. They are at their
// pace at once, and stand at once, as in the run under it (HandWalk): an ease is for what a page does by itself, and
// never for what a hand does (DR-744). Only their body's turn and the swing of their limbs take a moment.
export class ArenaWalk {
  // Ticks to a second; squares walked in one; and how much of the way to their new pace the limbs get in a tick.
  static readonly ticks = 30;
  static readonly full = Pace.foot;
  // Run, and not jogged: how many times as fast, and how much longer each double step is. By the keys it is asked for;
  // and a place so many squares of way off is run to, until it is as near as that.
  static readonly runs = { times: 1.6, whole: 1.3, far: 18 } as const;
  private static readonly gather = 0.7;
  at: [number, number];
  facing = Math.PI / 2;
  // How many double steps they have taken in all, by which their limbs are drawn: longer ones the faster they go.
  gone = 0;
  // How far they are shown from where they are; the furthest that may be, in squares; and how soon it is made good as
  // they go, in milliseconds. One who stands is left where the eye has them, and slides nowhere.
  private off: [number, number] = [0, 0];
  private static readonly furthest = 0.25;
  private static readonly soft = 100;
  private going: [number, number] = [0, 0];
  quick = false;
  // How much of their full pace their limbs are at.
  private limbs = 0;
  private heading: Point = [0, 0];
  private way: Point[] = [];
  // The side by which they last went round something, 1 to the right of their way and -1 to the left.
  private side = 1;
  // paces: how much of their pace they keep at a place, as on a stair.
  constructor(private readonly ground: ArenaGround, start: Point, private readonly paces?: (at: Point) => number) {
    this.at = ground.stood(start);
  }
  // By the keys: so much across and down, less than one of both where they are to walk. It ends any walk to a place.
  head(to: Point): void { this.heading = to; if (this.way.length && (to[0] || to[1])) { this.way = []; } }
  // Whether they run, by the keys or on a long way.
  get runs(): boolean { return this.asked && (this.quick || this.left > ArenaWalk.runs.far); }
  private get left(): number {
    return this.way.reduce((n, [x, y], i, all) => {
      const [a, b] = all[i - 1] ?? this.at;
      return n + Math.hypot(x - a, y - b);
    }, 0);
  }
  // To a place, as near as can be stood; where that is, if there is a way.
  to(place: Point): Point | undefined { this.way = this.ground.way(this.at, place); return this.way.at(-1); }
  get goal(): Point | undefined { return this.way.at(-1); }
  get moving(): boolean {
    return this.asked || this.limbs > 0;
  }
  private get asked(): boolean { return this.way.length > 0 || this.heading[0] !== 0 || this.heading[1] !== 0; }
  tick(): void {
    Object.assign(this, this.next());
  }
  // Where the next tick would bring them, by what is asked of them now.
  private next(): Step {
    const { way, to: [x, y] } = this.wanted(), { gather } = ArenaWalk;
    const { at: was, gone, facing, side: by, limbs: had } = this, going: [number, number] = [x, y];
    const limbs = had + (Math.hypot(x, y) - had) * gather, each = this.stride(going);
    if (!x && !y) { return { at: was, going, limbs: limbs < 0.05 ? 0 : limbs, gone, facing, side: by, way }; }
    const { at, side } = this.steps([going[0] * each, going[1] * each]);
    const went = Math.hypot(at[0] - was[0], at[1] - was[1]), turn = Math.atan2(y, x) - facing;
    const whole = ArenaGait.of(limbs).whole * (this.runs ? ArenaWalk.runs.whole : 1);
    return { at, going, limbs, side, way, gone: gone + went / whole,
      facing: facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.75 };
  }
  // How far a tick at full pace takes them that way: less where they are on a stair, or would be by the end of it.
  private stride([x, y]: Point): number {
    const { at, paces } = this, full = ArenaWalk.full * (this.runs ? ArenaWalk.runs.times : 1) / ArenaWalk.ticks;
    return full * (paces ? Math.min(paces(at), paces([at[0] + x * full, at[1] + y * full])) : 1);
  }
  // No more than so far at a time, or a wall would be gone through (HandWalk).
  private static readonly step = 0.2;
  private steps([dx, dy]: Point): { at: [number, number]; side: number } {
    const many = Math.ceil(Math.hypot(dx, dy) / ArenaWalk.step);
    let now: { at: [number, number]; side: number } = { at: this.at, side: this.side };
    for (let i = 0; i < many; i++) { now = this.moved([dx / many, dy / many], now); }
    return now;
  }
  // Where a step brings them: along whatever stops it, and round it where it all but stops them.
  private moved([dx, dy]: Point, now: { at: [number, number]; side: number }): { at: [number, number]; side: number } {
    const { at: [x, y], side } = now, at = this.ground.stood([x + dx, y + dy]), long = Math.hypot(dx, dy);
    const got = ((at[0] - x) * dx + (at[1] - y) * dy) / (long || 1);
    if (long < 0.02 || got > long * 0.35) { return { at, side }; }
    const round = this.ground.aside([x, y], [dx / long, dy / long], side);
    if (!round) { return { at, side }; }
    return { at: this.ground.stood([x + round.to[0] * long, y + round.to[1] * long]), side: round.side };
  }
  // Which way, and how much of their pace: by the keys, or to the next corner of the way, slower at the end of it; and
  // what is left of the way.
  private wanted(): { to: Point; way: Point[] } {
    const long = Math.hypot(...this.heading as [number, number]), each = ArenaWalk.full / ArenaWalk.ticks;
    const [x, y] = this.heading, whole = Math.max(1, long);
    if (long) { return { to: [x / whole, y / whole], way: this.way }; }
    for (const [i, [x, y]] of this.way.entries()) {
      const dx = x - this.at[0], dy = y - this.at[1], far = Math.hypot(dx, dy), last = i === this.way.length - 1;
      if (far < (last ? each / 2 : 0.3)) { continue; }
      // The last of the way is walked, and not run.
      const pace = last ? Math.max(Math.min(0.3, far / each), Math.min(1, far / 1.8)) : 1;
      return { to: [dx / far * pace, dy / far * pace], way: this.way.slice(i) };
    }
    return { to: [0, 0], way: [] };
  }
  // Where they are drawn: where the last tick left them, and carried on from there by what is asked of them now, for so
  // much of a tick as has gone by, so that no hand waits for the next one, which then confirms it (OR-14205). What a
  // new way makes of the part of a tick already shown is given back softly (off), and nobody is seen to leap.
  ahead(part: number): { at: [number, number]; gone: number; pace: number; facing: number } {
    const { at: [x, y], gone, facing, limbs, off } = this, to = this.next();
    return { at: [x + (to.at[0] - x) * part + off[0], y + (to.at[1] - y) * part + off[1]],
      gone: gone + (to.gone - gone) * part, facing: facing + (to.facing - facing) * part,
      pace: Math.min(1, limbs + (to.limbs - limbs) * part) };
  }
  // Another way asked of somebody who is shown so much of a tick on: they are then where they are shown, and go on from
  // there. What was shown of the old way is not taken back, and nobody slips aside as they turn.
  turned(part: number, asked: () => void): void {
    const { at: was, gone, facing } = this.ahead(part), { heading: [x0, y0], way, quick } = this;
    asked();
    const { heading: [x1, y1] } = this;
    if (x0 === x1 && y0 === y1 && way === this.way && quick === this.quick) { return; }
    Object.assign(this, { at: this.ground.stood(was), gone, facing, off: [0, 0] });
    const { at } = this.ahead(part);
    const x = was[0] - at[0], y = was[1] - at[1];
    const less = Math.min(1, ArenaWalk.furthest / (Math.hypot(x, y) || 1));
    this.off = [x * less, y * less];
  }
  settled(ms: number): void {
    if (!this.asked) { return; }
    const part = Math.exp(-ms / ArenaWalk.soft);
    this.off = [this.off[0] * part, this.off[1] * part];
  }
  // All of a walk taken over by another ground, which has the same places, as where somebody is half way up a stair.
  goes(from: ArenaWalk): void {
    const { at, facing, gone, off, going, limbs, heading, way, side } = from;
    Object.assign(this, { at, facing, gone, off, going, limbs, heading, way, side });
  }
  // How much of their full pace they are at.
  get pace(): number { return Math.hypot(...this.going); }
  // Which way they press on, and how hard, whatever stops them.
  get heads(): Point {
    const each = ArenaWalk.full / ArenaWalk.ticks;
    return [this.going[0] * each, this.going[1] * each];
  }
  // Stopped where they are; and set down at another place.
  stop(): void { [this.going, this.limbs, this.way] = [[0, 0], 0, []]; }
  set(at: Point): void { this.stop(); this.at = this.ground.stood(at); this.off = [0, 0]; }
}
