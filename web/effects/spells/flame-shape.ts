import type { Box } from '../effect-types';

// Half of how wide the foot of a fire is, and how high it goes.
interface Sized { wide: number; high: number }

// What is so of the one fire (Flame) by its size alone.
export class FlameShape {
  // How wide a tongue of it is, to how high it goes: so a long one has more of them, and not wider ones.
  private static readonly tongue = 0.38;
  // How many of them it is wide.
  static tongues({ wide, high }: Sized): number { return Math.max(1, Math.round(2 * wide / (this.tongue * high))); }
  // How far about the middle of its foot anything of it is seen, up being more.
  static within({ wide, high }: Sized): Box {
    const aside = wide + 0.5 * high;
    return [-aside, -0.14 * high, aside, 2 * high];
  }
}
