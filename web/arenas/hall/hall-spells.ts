import type { Point } from 'kyr-cartographer';
import type { Happening, Rolling } from '../../../src/survival/hall-types';

// Flames that have gone out of the hand: from where, which way, a length of one, and how far; and how many milliseconds
// since; and whether it is not whoever plays that let them go. A web upon the floor: where, and how far about; how long since it was spun; and since it went, if it has, and
// whether by fire.
export interface Fan { id: number; at: Point; way: Point; far: number; since: number; other?: boolean }
export interface Spun { at: Point; far: number; since: number; gone?: number; burnt?: boolean }

// The spells that stand in the slots, as the page shows them, carried by the frame from what the rules last told.
export class HallSpells {
  // How long flames are seen, how long a web takes to come and to go, in milliseconds.
  static readonly lasts = { fan: 330, comes: 350, goes: 600 } as const;
  private static readonly near = 1.2;
  fans: Fan[] = [];
  readonly webs = new Map<number, Spun>();
  // The balls that roll: where each is, how far it goes in a second and which way, and how far it has rolled.
  readonly balls = new Map<number, { at: Point; told: Point; goes: Point; gone: number; since: number }>();
  private many = 0;
  clear(): void {
    this.fans = [];
    this.webs.clear();
    this.balls.clear();
  }
  // Where flames go out from now: whoever plays, unless it is another who let them go.
  static from({ at, other }: Fan, you: Point): Point { return other ? at : you; }
  // you: where whoever plays is.
  told(r: Happening, you?: Point): void {
    if (r.kind === 'fans') {
      const other = !!you && Math.hypot(r.at[0] - you[0], r.at[1] - you[1]) > HallSpells.near;
      this.fans.push({ id: ++this.many, at: r.at, way: r.way, far: r.far, since: 0, ...other && { other } });
    }
    if (r.kind === 'spins') { this.webs.set(r.web, { at: r.at, far: r.far, since: 0 }); }
    const web = r.kind === 'frays' && this.webs.get(r.web);
    if (web) { Object.assign(web, { gone: 0, burnt: r.burnt }); }
  }
  on(ms: number, balls: readonly Rolling[] = []): void {
    const { lasts } = HallSpells;
    for (const fan of this.fans) { fan.since += ms; }
    this.fans = this.fans.filter(f => f.since < lasts.fan);
    for (const [id, web] of this.webs) {
      web.since += ms;
      if (web.gone !== undefined) { web.gone += ms; }
      if ((web.gone ?? 0) > lasts.goes) { this.webs.delete(id); }
    }
    this.rolls(ms, balls);
  }
  // Each goes on by itself between two words of the rules, as it went between the last two, and is brought to where they
  // have it by little and little.
  private rolls(ms: number, balls: readonly Rolling[]): void {
    const { balls: all } = this, near = 1 - Math.exp(-ms / 70);
    for (const id of all.keys()) { if (!balls.some(b => b.id === id)) { all.delete(id); } }
    for (const { id, at: [x, y] } of balls) {
      const ball = all.get(id) ?? { at: [x, y] as Point, told: [x, y] as Point, goes: [0, 0] as Point, gone: 0, since: 0 };
      const { told: [a, b] } = ball;
      ball.since += ms;
      if (a !== x || b !== y) {
        [ball.goes, ball.told] = [[(x - a) / ball.since * 1000, (y - b) / ball.since * 1000], [x, y]];
        ball.since = 0;
      }
      const [dx, dy] = ball.goes.map(g => g * ms / 1000) as [number, number], [u, v] = [ball.at[0] + dx, ball.at[1] + dy];
      const ahead = [0, 1].map(i => ball.told[i]! + ball.goes[i]! * ball.since / 1000) as [number, number];
      const to: Point = [u + (ahead[0] - u) * near, v + (ahead[1] - v) * near];
      ball.gone += Math.hypot(to[0] - ball.at[0], to[1] - ball.at[1]);
      ball.at = to;
      all.set(id, ball);
    }
  }
  // How much of a web is there, from 0 to 1.
  static part({ since, gone = 0 }: Spun): number {
    return Math.min(1, since / this.lasts.comes) * Math.max(0, 1 - gone / this.lasts.goes);
  }
}
