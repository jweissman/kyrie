import type { Point } from '../effect-types';
import { FireParts, type Held } from './fire-parts';
import { FlameShape } from './flame-shape';
import type { Piece } from './piece';

// How a fire burns: half of how wide its foot is and how high it goes, in squares; for how long it has, in seconds; how
// strongly, from 0, at which the last of its tongues has gone out, to 1; how far its top is carried over the floor,
// east and south; how much higher the middle of its foot stands than its ends, as over something round; and how many
// sparks go up of it, four at the most.
export interface Burning { wide: number; high: number; t: number; strong?: number; lean?: Point; foot?: number;
  sparks?: number }

// The one fire (OR-14413, DR-749): in a brazier, on a torch, in a hearth, on whoever burns, along the floor, on a ball.
export class Flame {
  // Its time begins again after so many seconds, or the card would count it too coarsely.
  private static readonly round = 3600;
  static at(key: string, { at, up, row }: Held & { row?: number }, { wide, high, t, strong = 1, lean = [0, 0],
    foot = 0, sparks = 2 }: Burning): Piece {
    const [a, b] = FireParts.own(key), [x, y] = lean, [l, d, r, u] = FlameShape.within({ wide, high });
    return { of: 'flame', at, up, row: row ?? at[1] + 0.02,
      box: [l + Math.min(0, x), d - Math.max(0, y), r + Math.max(0, x), u + foot + Math.max(0, -y)],
      form: [wide, high, strong, t % Flame.round], turned: [x, y, foot, sparks],
      self: [a, b, FlameShape.tongues({ wide, high }), 1] };
  }
}
