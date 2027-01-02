import type { Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import { HallParts } from '../../../src/survival/hall-parts';
import { Bolts } from './bolt';
import { Force } from './force';
import type { Piece } from './piece';

// A spell that is always about somebody: which, and where they are; for how long it has been there, and how long
// since it last went off, in seconds.
export interface About { with: string; at: Point; t: number; went: number }
// It goes off at whoever struck them: from where, to where on them, and how many seconds since.
export interface Answer { key: string; with: string; from: Held; to: Held; since: number }

// What waits about whoever has it, and answers a blow (DR-758): three embers that go round them slowly, or three
// beads where it is not of fire, and hardly anything else; and then one tongue of it, out of them to whoever struck,
// which they went into.
export class Aura {
  private static readonly is = { embers: 3, far: 0.6, back: 0.9 } as const;
  // For how long an answer is seen.
  static readonly lasts = 0.42;
  static waits({ with: what, at: [x, y], t, went }: About, still: boolean): Shown {
    const { embers, far, back } = this.is, much = 0.25 + 0.75 * F.soft((went - 0.25) / back), among: Piece[] = [];
    for (let i = 0; i < embers; i++) {
      const turn = (still ? 0.6 : t * 1.3) + i * 2 * Math.PI / embers, off = 0.3;
      const up = 0.62 + 0.1 * Math.sin(t * 0.9 + i * 2);
      const [c, s] = [Math.cos(turn), Math.sin(turn)], was = [Math.cos(turn - off), Math.sin(turn - off)] as const;
      const [dx, dy] = [(was[0] - c) * far, -(was[1] - s) * far * 0.62];
      const on: Held = { at: [x + c * far, y + s * far * 0.62], up };
      among.push({ ...this.fire(what) ? F.streak(on, [[dx, dy], [0, 0]], { wide: 0.1, heat: 0.9, much })
        : Bolts.gathers(what, on, 0.45 * much), row: y + s * far * 0.62 });
    }
    return { ...F.nothing, among, lights: this.fire(what) ? [F.light('aura', [x, y], 1.5, 0.22 * much)] : [] };
  }
  private static fire(what: string): boolean { return Force.tint(what).light === 'light of fire'; }
  // The tongue leaves them, comes to whoever it is for, and lets go of them as it takes hold there.
  static answers({ key, with: what, from, to, since: s }: Answer): Shown {
    if (s >= this.lasts) { return F.nothing; }
    const head = F.soft(s / 0.1), tail = F.soft((s - 0.14) / 0.26), [a, b] = F.own(key);
    const line = [0, 1, 2, 3, 4].map((i): Held => {
      const on = tail + (head - tail) * i / 4;
      return { at: [from.at[0] + (to.at[0] - from.at[0]) * on, from.at[1] + (to.at[1] - from.at[1]) * on],
        up: from.up + (to.up - from.up) * on + 0.3 * Math.sin(Math.PI * on) };
    });
    if (!this.fire(what)) {
      return { ...F.nothing, among: this.cold({ key, with: what, from, to, since: s }, line, tail) };
    }
    const jet: Piece = { of: 'fireJet', at: to.at, row: Math.max(from.at[1], to.at[1]) + 0.1, box: [0, 0, 0, 0], line,
      wides: [0.16, 0.34], form: [1.7, 2.7, 1.9 * (1 - tail), s * 7], turned: [0, 0, 0, 2.8], stood: [0, 0, 0],
      self: [a, b, 1.7, 0.9] };
    return { ...F.nothing, among: [jet], lights: [F.light(key, line[2]!.at, 2.6, 1.1 * head * (1 - tail))] };
  }
  // One that is not of fire goes as a ribbon, and bursts where it comes to them.
  private static cold({ key, with: what, from, to, since }: Answer, line: readonly Held[], gone: number): Piece[] {
    const [x, y] = [to.at[0] - from.at[0], to.at[1] - from.at[1]], far = Math.hypot(x, y) || 1;
    const tail = Bolts.tail({ with: what, parts: { ...HallParts.none, speed: 3, weight: 2 }, through: line }, 1 - gone);
    const burst = since < 0.1 ? undefined : Bolts.bursts({ key, with: what, ...to, way: [x / far, y / far],
      parts: { ...HallParts.none, burst: 1 }, since: since - 0.1 });
    return [tail, burst].filter(p => p !== undefined);
  }
}
