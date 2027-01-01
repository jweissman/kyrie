import type { Point } from '../effect-types';
import { FireParts as F, type Shown } from './fire-parts';
import type { Piece } from './piece';

// An image that has been struck: where it stood, how many seconds since, and whether it was the last of them.
export interface Shivers { key: string; at: Point; since: number; last: boolean }

// How an image breaks (DR-737): as a glass does, into splinters of light that keep the height of whoever it was of, and
// then fall. There are twice as many as the last goes.
export class Shiver {
  static readonly lasts = 0.75;
  static at({ key, at: [x, y], since, last }: Shivers): Shown {
    const among = Array.from({ length: last ? 44 : 20 }, (_, i): Piece => {
      const [a, b] = F.own(`${key}/${i}`), side = a / 32 - 1, high = 0.1 + 1.5 * (b / 64), own = (a * 7 + b * 3) % 64 / 64;
      const out = F.nears(since, 4), ox = side * (0.24 + (0.5 + 0.9 * own) * out), fast = 0.5 + 0.9 * own;
      const turn = own * 6.3 + since * (own - 0.5) * 14, long = 0.05 + 0.13 * own;
      return { of: 'wardFleck', at: [x + ox, y], up: Math.max(0.02, high + fast * since - 4.2 * since * since),
        row: y + 0.02, box: [-long, -0.028, long, 0.028], way: [Math.cos(turn), Math.sin(turn)],
        form: [1 - F.soft((since - 0.3) / (Shiver.lasts - 0.3)), 0, 0, 0] };
    });
    return { ...F.nothing, among, lights: [{ key: `${key}/light`, at: [x, y], substance: 'force', shape: 'none', size: 1,
      reach: 2.6, bright: (last ? 1.1 : 0.6) * Math.min(1, since * 30) * Math.exp(-since * 5) }] };
  }
}
