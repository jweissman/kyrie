import type { Point } from 'kyr-cartographer';
import type { Happening, Rolling } from '../../../src/survival/hall-types';
import type { Four } from '../../effects/spells/piece';
import { HallSpin } from './hall-spin';

// Flames that have gone out of the hand: from where, which way, a length of one, and how far; and how many milliseconds
// since, and for how many they are held; and whether it is not whoever plays that let them go. A web upon the floor:
// where, and how far about; how long since it was spun; and since it went, if it has, and whether by fire.
export interface Fan { id: number; at: Point; way: Point; far: number; since: number; held: number; other?: boolean }
export interface Spun { at: Point; far: number; since: number; gone?: number; burnt?: boolean }

// A ball that rolls: where it is, and where it was last told to be; how far it goes in a second and which way, and the
// same as it has been of late; how wide it is from its middle, how far it has rolled and how it is turned by that; and
// for how many milliseconds it has been told so, and for how many seconds it has been at all.
interface Rolls { at: Point; told: Point; goes: Point; late: Point; round: number; gone: number; spin: Four; ms: number;
  since: number }

// The spells that stand in the slots, as the page shows them, carried by the frame from what the rules last told.
export class HallSpells {
  // How long flames are seen, how long a web takes to come and to go, in milliseconds.
  static readonly lasts = { fan: 330, comes: 350, goes: 600 } as const;
  private static readonly near = 1.2;
  fans: Fan[] = [];
  readonly webs = new Map<number, Spun>();
  readonly balls = new Map<number, Rolls>();
  private many = 0;
  clear(): void {
    this.fans = [];
    this.webs.clear();
    this.balls.clear();
  }
  // Where flames go out from now: whoever plays, unless it is another who let them go.
  static from({ at, other }: Pick<Fan, 'at' | 'other'>, you: Point): Point { return other ? at : you; }
  static others(at: Point, you?: Point): boolean {
    return !!you && Math.hypot(at[0] - you[0], at[1] - you[1]) > HallSpells.near;
  }
  // you: where whoever plays is.
  told(r: Happening, you?: Point): void {
    if (r.kind === 'fans') {
      this.fans.push({ id: ++this.many, at: r.at, way: r.way, far: r.far, since: 0, held: (r.lasts ?? 0) * 1000,
        ...HallSpells.others(r.at, you) && { other: true } });
    }
    if (r.kind === 'ebbs') { for (const fan of this.fans) { fan.held = Math.min(fan.held, fan.since); } }
    if (r.kind === 'spins') { this.webs.set(r.web, { at: r.at, far: r.far, since: 0 }); }
    const web = r.kind === 'frays' && this.webs.get(r.web);
    if (web) { Object.assign(web, { gone: 0, burnt: r.burnt }); }
  }
  on(ms: number, balls: readonly Rolling[] = []): void {
    const { lasts } = HallSpells;
    for (const fan of this.fans) { fan.since += ms; }
    this.fans = this.fans.filter(f => f.since < lasts.fan + f.held);
    for (const [id, web] of this.webs) {
      web.since += ms;
      if (web.gone !== undefined) { web.gone += ms; }
      if ((web.gone ?? 0) > lasts.goes) { this.webs.delete(id); }
    }
    this.rolls(ms, balls);
  }
  // Each goes on by itself between two words of the rules, as it went between the last two, and is brought to where
  // they have it by little and little.
  private rolls(ms: number, balls: readonly Rolling[]): void {
    const { balls: all } = this, near = 1 - Math.exp(-ms / 70), lately = 1 - Math.exp(-ms / 130);
    for (const id of all.keys()) { if (!balls.some(b => b.id === id)) { all.delete(id); } }
    for (const { id, at: [x, y], round = 0.5 } of balls) {
      const at: Point = [x, y], ball: Rolls = all.get(id) ?? { at, told: at, goes: [0, 0], late: [0, 0], round, gone: 0,
        spin: HallSpin.none, ms: 0, since: 0 };
      const { told: [a, b] } = ball;
      ball.ms += ms;
      ball.since += ms / 1000;
      if (a !== x || b !== y) {
        [ball.goes, ball.told] = [[(x - a) / ball.ms * 1000, (y - b) / ball.ms * 1000], [x, y]];
        ball.ms = 0;
      }
      const [u, v] = [0, 1].map(i => ball.at[i]! + ball.goes[i]! * ms / 1000) as [number, number];
      const ahead = [0, 1].map(i => ball.told[i]! + ball.goes[i]! * ball.ms / 1000) as [number, number];
      const to: Point = [u + (ahead[0] - u) * near, v + (ahead[1] - v) * near];
      const by: Point = [to[0] - ball.at[0], to[1] - ball.at[1]];
      ball.gone += Math.hypot(...by);
      ball.spin = HallSpin.rolled(ball.spin, by, ball.round);
      ball.late = [0, 1].map(i => ball.late[i]! + (ball.goes[i]! - ball.late[i]!) * lately) as unknown as Point;
      ball.at = to;
      all.set(id, ball);
    }
  }
  // How far through they are, from 0 to 1: as they come, held in the middle of that, and as they go.
  static fanned({ since, held }: Fan): number {
    const { fan } = this.lasts, half = fan / 2;
    return since < half ? since / fan : since < half + held ? 0.5 : Math.min(0.999, (since - held) / fan);
  }
  // How much of a web is there, from 0 to 1.
  static part({ since, gone = 0 }: Spun): number {
    return Math.min(1, since / this.lasts.comes) * Math.max(0, 1 - gone / this.lasts.goes);
  }
}
