import type { Point } from '../effect-types';
import { FireParts as F, type Held, type Shown } from './fire-parts';
import type { Piece } from './piece';

// A spell of fire that is always about somebody: where they are; for how long it has been there, and how long since it
// last went off, in seconds.
export interface About { at: Point; t: number; went: number }
// It goes off at whoever struck them: from where, to where on them, and how many seconds since.
export interface Answer { key: string; from: Held; to: Held; since: number }

// Fire that waits about whoever has it, and answers a blow (DR-758): three embers that go round them slowly, and
// hardly anything else; and then one tongue of it, out of them to whoever struck, which the embers went into.
export class Aura {
  private static readonly is = { embers: 3, far: 0.6, back: 0.9 } as const;
  // For how long an answer is seen.
  static readonly lasts = 0.42;
  static waits({ at: [x, y], t, went }: About, still: boolean): Shown {
    const { embers, far, back } = this.is, much = 0.2 + 0.5 * F.soft((went - 0.25) / back), among: Piece[] = [];
    for (let i = 0; i < embers; i++) {
      const turn = (still ? 0.6 : t * 1.3) + i * 2 * Math.PI / embers, off = 0.17;
      const up = 0.62 + 0.1 * Math.sin(t * 0.9 + i * 2);
      const [c, s] = [Math.cos(turn), Math.sin(turn)], was = [Math.cos(turn - off), Math.sin(turn - off)] as const;
      const [dx, dy] = [(was[0] - c) * far, -(was[1] - s) * far * 0.62];
      among.push({ ...F.streak({ at: [x + c * far, y + s * far * 0.62], up }, [[dx, dy], [0, 0]],
        { wide: 0.055, heat: 0.62, much }), row: y + s * far * 0.62 });
    }
    return { ...F.nothing, among, lights: [F.light('aura', [x, y], 1.5, 0.22 * much)] };
  }
  // The tongue leaves them, comes to whoever it is for, and lets go of them as it takes hold there.
  static answers({ key, from, to, since: s }: Answer): Shown {
    if (s >= this.lasts) { return F.nothing; }
    const head = F.soft(s / 0.1), tail = F.soft((s - 0.14) / 0.26), [a, b] = F.own(key);
    const line = [0, 1, 2, 3, 4].map((i): Held => {
      const on = tail + (head - tail) * i / 4;
      return { at: [from.at[0] + (to.at[0] - from.at[0]) * on, from.at[1] + (to.at[1] - from.at[1]) * on],
        up: from.up + (to.up - from.up) * on + 0.3 * Math.sin(Math.PI * on) };
    });
    const jet: Piece = { of: 'fireJet', at: to.at, row: Math.max(from.at[1], to.at[1]) + 0.1, box: [0, 0, 0, 0], line,
      wides: [0.16, 0.34], form: [1.7, 2.7, 1.9 * (1 - tail), s * 7], turned: [0, 0, 0, 2.8], stood: [0, 0, 0],
      self: [a, b, 1.7, 0.9] };
    return { ...F.nothing, among: [jet], lights: [F.light(key, line[2]!.at, 2.6, 1.1 * head * (1 - tail))] };
  }
}
