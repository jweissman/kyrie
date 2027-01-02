import type { Box } from '../effect-types';

// Half of how wide the foot of a fire is, and how high it goes; how far up it stands, and how much higher the middle of
// its foot is than its ends; and how many sparks it has.
interface Sized { wide: number; high: number; up?: number; foot?: number;
  sparks?: number }

// What is so of the one fire (Flame) by its size alone.
export class FlameShape {
  // How wide a tongue of it is, to how high it goes: so a long one has more of them, and not wider ones.
  private static readonly tongue = 0.38;
  // How many of them it is wide.
  static tongues({ wide, high }: Sized): number { return Math.max(1, Math.round(2 * wide / (this.tongue * high))); }
  // How far about the middle of its foot anything of it is seen, up being more: sparks go higher than any tongue.
  static within({ wide, high, up = 0, foot = 0, sparks = 1 }: Sized): Box {
    const aside = wide + 0.5 * high;
    return [-aside, up - 0.14 * high + Math.min(0, foot), aside, up + (sparks ? 2 : 1.5) * high + Math.max(0, foot)];
  }
}
