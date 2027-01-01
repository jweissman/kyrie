import type { Effect } from '../effect-types';
import { Spans } from '../spans';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import type { Piece } from './piece';

// Where a blade is at a moment, from its hilt to its point.
export interface Cut { hilt: Held; point: Held }
// How its steel is seen: hardly, as of the first two of a row; or all of it, as of the third, or of one that went all
// round.
export type Manner = 'bare' | 'great' | 'round';
// A stroke as it is seen: its name; how many seconds since it landed, or until it does, below nothing; and where the
// blade is at any second of it.
interface Stroke { key: string; since: number; manner: Manner; blade(since: number): Cut }
// Where two have met: how high over the floor, and which way the other came from.
interface Clash { key: string; at: Held['at']; up: number; way: Held['at']; since: number }

// The way that a blade has gone through the air (OR-14369): a broad bright band behind it, sharp along its outer side
// and thin to nothing within, which is brightest where it lands, and is drawn after it and gone. That is the third of a
// row's; of the two before it there is no more than the edge, or the third would not be felt.
export class Steel {
  // From how long before it lands it is seen, until how long after the blade goes no further; how much of the way is
  // behind it; and how long it takes to go; in seconds.
  private static readonly times = { from: 0.06, to: 0.1, behind: 0.13, goes: 0.16 } as const;
  private static readonly round = { from: 0.13, to: 0.14, behind: 0.25, goes: 0.16 } as const;
  static readonly lasts = 0.3;
  // How much nearer than whoever strikes it is told to be, in squares.
  private static readonly before = 6;
  static cut({ key, since, manner, blade }: Stroke): Shown {
    const great = manner !== 'bare', round = manner === 'round', many = round ? 48 : 24;
    const { from, to, behind, goes } = round ? this.round : this.times, head = Math.min(to, since);
    const tail = Math.max(-from, since - behind), left = 1 - F.soft((since - to) / goes);
    if (since < -from + 0.01 || left <= 0 || head - tail < 0.01) { return F.nothing; }
    const along = Array.from({ length: many }, (_, i) => blade(tail + (head - tail) * i / (many - 1)));
    const { kept, inward } = this.onward(along), last = kept.at(-1)!;
    if (kept.length < 4) { return F.nothing; }
    const line = this.fine(kept.map(({ hilt, point }) => this.part(hilt, point, 0.66)));
    const wide = Math.hypot(last.point.at[0] - last.hilt.at[0],
      last.point.at[1] - last.hilt.at[1] - last.point.up + last.hilt.up) * 0.4;
    // It is told further this way than all that it may go by, so that no pillar or statue cuts a piece out of it: it is
    // whole, and one sees through it.
    const row = Spans.most(along.map(({ hilt }) => hilt.at[1])) + Steel.before;
    const band: Piece = { of: 'steelCut', at: last.point.at, up: last.point.up, row,
      box: [0, 0, 0, 0], line, wide: Math.max(0.16, wide),
        form: [left * (great ? 1 : 0.5), inward, round ? 0.5 : great ? 1 : 0, since] };
    return { ...F.nothing, over: [band], lights: great ? [this.light(key, last.point, left)] : [] };
  }
  // Sparks off two blades, back toward whoever struck and up, and a light that is gone at once.
  static clash({ key, at, up, way: [x, y], since }: Clash): Shown {
    const over: Piece[] = [];
    for (let i = 0; i < 11; i++) {
      const own = `${key}/${i}`, life = 0.12 + 0.17 * F.part(`${own}/life`), left = 1 - since / life;
      if (left <= 0) { continue; }
      const turn = Math.atan2(-y, x) + (F.part(own) - 0.4) * 2.5, fast = 2.5 + 5 * F.part(`${own}/fast`);
      const [c, s] = [Math.cos(turn) * fast, Math.sin(turn) * fast + 1.2], was = Math.max(0, since - 0.03);
      over.push(F.streak({ at, up }, [[c * was, s * was - 5 * was * was], [c * since, s * since - 5 * since * since]],
        { wide: 0.03, heat: 0.55 + 0.45 * left, much: 1.5 * left }));
    }
    const now = Math.exp(-since * 16);
    return { ...F.nothing, over, lights: now < 0.03 ? [] : [this.light(key, { at, up }, 1.6 * now)] };
  }
  private static part(a: Held, b: Held, part: number): Held {
    return { at: [a.at[0] + (b.at[0] - a.at[0]) * part, a.at[1] + (b.at[1] - a.at[1]) * part],
      up: a.up + (b.up - a.up) * part };
  }
  // As much of its way as it goes on in: where a blade is drawn back, or comes home, its band would be folded over
  // itself. inward: on which side of the band its outer edge is, as it is seen, which is the point's: 1, or -1.
  private static onward(along: readonly Cut[]): { kept: readonly Cut[]; inward: number } {
    const goes = along.slice(1).map((now, i) => this.turns(along[i]!, now));
    const way = Math.sign(goes.reduce((a, b) => a + b, 0)), on = goes.map(n => n * way), most = Spans.most(on);
    let from = on.indexOf(most), to = from;
    while (from > 0 && on[from - 1]! > 0.1 * most) { from--; }
    while (to < on.length - 1 && on[to + 1]! > 0.1 * most) { to++; }
    return { kept: along.slice(from, to + 2), inward: way > 0 ? -1 : 1 };
  }
  // How much floor a blade goes over from one moment to the next, as it is seen: below nothing, the other way round;
  // and nothing where it goes along its own length, as when it is thrust or drawn home.
  private static turns(was: Cut, { hilt, point }: Cut): number {
    const p = this.part(was.hilt, was.point, 0.66), q = this.part(hilt, point, 0.66);
    const x = q.at[0] - p.at[0], y = q.at[1] - q.up - p.at[1] + p.up;
    const along = point.at[0] - hilt.at[0], down = point.at[1] - point.up - hilt.at[1] + hilt.up;
    const over = x * down - y * along;
    return Math.abs(over) < 0.6 * Math.hypot(x, y) * Math.hypot(along, down) ? 0 : over;
  }
  // Twice as many places, those between them by the way that it bends, so that a round is no row of straight edges.
  private static fine(line: readonly Held[]): Held[] {
    return line.flatMap((b, i) => {
      const c = line[i + 1];
      if (!c) { return [b]; }
      const a = line[i - 1] ?? b, d = line[i + 2] ?? c;
      const [x, y, up] = [a, b, c, d].map(({ at, up: high }) => [...at, high]).reduce((sum, one, n) =>
        sum.map((m, k) => m + one[k]! * (n % 3 ? 9 : -1) / 16), [0, 0, 0]);
      return [b, { at: [x!, y!] as const, up: up! }];
    });
  }
  private static light(key: string, { at }: Held, strong: number): Effect {
    return { key: `${key}/light`, at, substance: 'radiance', shape: 'none', size: 1, reach: 2.2, bright: 0.5 * strong,
      strong: 0.3 * strong };
  }
}
