import type { Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';
import type { Went } from './many-parts';
import type { Piece } from './piece';

// Fire that stands upon the floor for a while (OR-14379): where a Fireball has fallen that stays, all over; and a Wall
// of Fire, which stands in a ring, and is as high as whoever is in it.
export class FiresSeen {
  static over(one: Went): Shown {
    const { key, far } = one;
    const at = Array.from({ length: 30 }, (_, i): Point => {
      const R = far * Math.sqrt((i + 0.5) / 30) * 0.95, go = i * 2.39996;
      return [Math.cos(go) * R, Math.sin(go) * R];
    });
    return this.burns(one, at, { tall: 0.62, wide: 0.44, key });
  }
  static ring(one: Went): Shown {
    const { key, far } = one, many = Math.round(far * 2 * Math.PI / 0.62);
    const at = Array.from({ length: many }, (_, i): Point => {
      const go = i / many * 2 * Math.PI, R = far - 0.45;
      return [Math.cos(go) * R, Math.sin(go) * R];
    });
    return this.burns(one, at, { tall: 1.5, wide: 0.55, key, ring: true });
  }
  // Up within a third of a second, each tongue in its own time; and gone as fast at the end.
  private static burns({ at: [x, y], since: t, far, gone }: Went, all: readonly Point[],
    { tall, wide, key, ring }: { tall: number; wide: number; key: string; ring?: true }): Shown {
    const among: Piece[] = [], left = gone === undefined ? 1 : 1 - F.soft(gone / 0.7);
    for (const [i, [dx, dy]] of all.entries()) {
      const [a, b] = F.own(`${key}/fire/${i}`), strong = F.soft((t - a / 260) / 0.3) * left, high = tall * (0.75 + b / 130);
      if (strong < 0.02) { continue; }
      among.push({ of: 'fireClings', at: [x + dx, y + dy], up: -0.05, box: [-wide * 1.8, -0.1, wide * 1.8, high * 1.75],
        form: [high, wide, strong, t + a], turned: [0, 0, 0, 0], self: [a, b, 0, 1] });
    }
    const on = F.soft(t / 0.25) * left, out = far * 1.15;
    const under: Piece[] = on < 0.02 ? [] : [{ of: 'fireFloor', at: [x, y], box: [-out, -out, out, out], 
      form: ring ? [1, far - 0.45, 0.8, 0.8] : [0, far, 0.55 * on, 0.75], ...ring && { turned: [1, 0, 0, 0] as const },
      self: [...F.own(key), t, on] }];
    return { under, among: among.sort(F.rows), over: [], lights: on > 0.02 ? [F.light(key, [x, y], far * 1.3,
      on)] : [] };
  }
}
