import type { Point } from 'kyr-cartographer';
import { ArenaGait } from '../arena-gait';
import type { Stands } from '../../../src/dive/dive-told';

// Somebody in the dive as they are seen: where they stand and where they go, at an even pace along a way; what they
// face; and how far they are through a blow, a spell, being hurt, or falling, in milliseconds.
export class DiveMover {
  at: [number, number];
  facing = 0;
  gone = 0;
  pace = 0;
  // Since each began, or undefined where there is none.
  swings?: number;
  casts?: { aim: number; since: number };
  struck?: { since: number; way: Point };
  fell?: number;
  private way: readonly Point[] = [];
  // Squares in a second; and how long a blow and a spell are seen.
  static readonly speed = { walk: 3.4, fight: 7 } as const;
  static readonly lasts = { swing: 380, cast: 420, falls: 260 } as const;
  readonly id: string;
  readonly of: string;
  readonly ours: boolean;
  constructor(at: Point, { id, of, ours }: Pick<Stands, 'id' | 'of' | 'ours'>) {
    [this.at, this.id, this.of, this.ours] = [[at[0], at[1]], id, of, ours];
  }
  goes(way: readonly Point[]): void { this.way = way; }
  get still(): boolean { return !this.way.length; }
  faces([x, y]: Point): void { this.facing = Math.atan2(y - this.at[1], x - this.at[0]); }
  strikes(at: Point): void { this.faces(at); this.swings = 0; }
  casting(at: Point): void { this.faces(at); this.casts = { aim: this.facing, since: 0 }; }
  // From 0 to 1, how far down; and how far through a blow.
  get down(): number { return this.fell === undefined ? 0 : Math.min(1, this.fell / DiveMover.lasts.falls); }
  get swing(): number { return this.swings === undefined ? 0 : Math.max(0.01, this.swings / DiveMover.lasts.swing); }
  // So many milliseconds on, at so many squares in a second.
  on(ms: number, speed: number): void {
    const { lasts } = DiveMover;
    if (this.swings !== undefined && (this.swings += ms) > lasts.swing) { this.swings = undefined; }
    if (this.casts && (this.casts.since += ms) > lasts.cast) { this.casts = undefined; }
    if (this.struck && (this.struck.since += ms) > 600) { this.struck = undefined; }
    if (this.fell !== undefined) { this.fell += ms; this.pace = 0; return; }
    let left = speed * ms / 1000;
    this.pace = this.way.length ? speed / DiveMover.speed.fight : 0;
    while (left > 0 && this.way.length) { left = this.steps(this.way[0]!, left); }
  }
  // Toward the next corner of the way. What is left of the step once it is come to.
  private steps(to: Point, left: number): number {
    const [dx, dy] = [to[0] - this.at[0], to[1] - this.at[1]], far = Math.hypot(dx, dy), goes = Math.min(far, left);
    if (far > 0.02) {
      const turn = Math.atan2(dy, dx) - this.facing;
      this.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.35;
      this.at = [this.at[0] + dx / far * goes, this.at[1] + dy / far * goes];
      this.gone += goes / ArenaGait.of(this.pace).whole;
    }
    if (goes >= far) { this.way = this.way.slice(1); }
    return left - goes;
  }
}
