import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';

// Flames that have gone out of the hand: from where, which way, a length of one, and how far; and how many milliseconds
// since, and for how many they are held. A web upon the floor: where, and how far about; how long since it was spun; and since it went, if it has, and
// whether by fire.
export interface Fan { id: number; at: Point; way: Point; far: number; since: number;
  held: number }
export interface Spun { at: Point; far: number; since: number; gone?: number; burnt?: boolean }

// The spells that stand in the slots, as the page shows them, carried by the frame from what the rules last told.
export class HallSpells {
  // How long flames are seen, how long a web takes to come and to go, in milliseconds.
  static readonly lasts = { fan: 330, comes: 350, goes: 600 } as const;
  // How far the ball is round whoever plays in a second, in radians, as the rules have it (HallSphere).
  private static readonly pace = 2;
  fans: Fan[] = [];
  readonly webs = new Map<number, Spun>();
  // Where the ball is from whoever plays: which way, how far off, and how far it has rolled.
  ball?: { turn: number; off: number; gone: number };
  private many = 0;
  clear(): void {
    [this.fans, this.ball] = [[], undefined];
    this.webs.clear();
  }
  told(r: Happening): void {
    if (r.kind === 'fans') { this.fans.push({ id: ++this.many, at: r.at, way: r.way, far: r.far, since: 0,
      held: (r.lasts ?? 0) * 1000 }); }
    if (r.kind === 'spins') { this.webs.set(r.web, { at: r.at, far: r.far, since: 0 }); }
    const web = r.kind === 'frays' && this.webs.get(r.web);
    if (web) { Object.assign(web, { gone: 0, burnt: r.burnt }); }
  }
  // The ball goes on by itself between two words of the rules, and is brought to where they have it by little and
  // little.
  on(ms: number, ball?: Point): void {
    const { lasts } = HallSpells;
    for (const fan of this.fans) { fan.since += ms; }
    this.fans = this.fans.filter(f => f.since < lasts.fan + f.held);
    for (const [id, web] of this.webs) {
      web.since += ms;
      if (web.gone !== undefined) { web.gone += ms; }
      if ((web.gone ?? 0) > lasts.goes) { this.webs.delete(id); }
    }
    this.rolls(ms, ball);
  }
  private rolls(ms: number, ball?: Point): void {
    if (!ball) { this.ball = undefined; return; }
    const turn = Math.atan2(ball[1], ball[0]), off = Math.hypot(...ball), by = HallSpells.pace * ms / 1000;
    const had = this.ball ??= { turn, off, gone: 0 }, apart = turn - had.turn - by;
    const near = 1 - Math.exp(-ms / 120);
    had.turn += by + Math.atan2(Math.sin(apart), Math.cos(apart)) * near;
    had.off += (off - had.off) * near;
    had.gone += by * had.off;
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
  // Where the ball is, about somebody at a place.
  seen([x, y]: Point): Point | undefined {
    const { ball } = this;
    return ball && [x + Math.cos(ball.turn) * ball.off, y + Math.sin(ball.turn) * ball.off];
  }
}
