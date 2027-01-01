import type { Frame } from '../arenas/arena-painter';
import type { Blocks } from './blocks';
import type { Box } from './effect-types';
import type { Placed } from './figure-sheet';

// Whether others stand before whoever plays (OR-14400): how much of their body is behind other bodies, or behind
// something that stands there as it is drawn. It comes and goes by degrees, and not at all while somebody only runs
// past, so that what is drawn for it never flickers.
export class Press {
  // From how much of them hidden it begins, and under how much it is over; and how much of it comes, and goes, in a
  // second.
  private static readonly is = { from: 0.16, over: 0.05, comes: 6, goes: 1.6 } as const;
  private part = 0;
  private on = false;
  private last = 0;
  constructor(private readonly blocks: Blocks) {}
  // How much of what is done for it is done now, from 0 to 1. still: at once, for whoever asks for less motion.
  now(own: Placed | undefined, all: readonly Placed[],
    { seconds, still }: Pick<Frame, 'seconds' | 'still'>): number {
    const { is } = Press, hidden = own ? this.hidden(own, all) : 0;
    const since = Math.max(0, Math.min(0.1, seconds - this.last));
    this.last = seconds;
    this.on = hidden > (this.on ? is.over : is.from);
    this.part = still ? Number(this.on)
      : Math.max(0, Math.min(1, this.part + since * (this.on ? is.comes : -is.goes)));
    return this.part;
  }
  hidden(own: Placed, all: readonly Placed[]): number {
    const body = Press.body(own), { one: { at: [x, y], tall } } = own;
    const sum = all.reduce((n, p) => p !== own && !p.glows && p.one.at[1] > y && (p.one.burnt ?? 0) % 1 < 0.5
      ? n + Press.shared(body, Press.body(p)) : n, 0);
    const over = this.blocks.near([x - 0.2, y - tall, x + 0.2, y]).some(b => b.box[3] > y && !b.sprawls
      && Press.within(b.drawn, [x, y - tall * 0.5]));
    return Math.min(1, sum + (over ? 1 : 0));
  }
  // Where the body of somebody is on the floor's own picture, in squares: a fourth as wide as it is high, and low where
  // they lie.
  private static body({ one: { at: [x, y], tall, unit, body }, to }: Placed): Box {
    const low = tall * (1 - 0.75 * (body?.lies ?? 0)), half = Math.min(tall * 0.17, (to[2] - to[0]) / unit / 2);
    return [x - half, y - low, x + half, y];
  }
  // How much of one is behind another, from 0 to 1.
  private static shared([l, t, r, b]: Box, [l2, t2, r2, b2]: Box): number {
    const [wide, high] = [Math.min(r, r2) - Math.max(l, l2), Math.min(b, b2) - Math.max(t, t2)];
    return wide > 0 && high > 0 ? wide * high / ((r - l) * (b - t)) : 0;
  }
  private static within(line: readonly (readonly [number, number])[], [x, y]: readonly [number, number]): boolean {
    return line.reduce((odd, [ax, ay], i) => {
      const [bx, by] = line.at(i - 1)!;
      return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !odd : odd;
    }, false);
  }
}
