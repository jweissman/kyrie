import type { Point } from 'kyr-cartographer';
import type { Mover } from './folk-steps';
import type { Sort } from './folk-types';

// What is drawn along behind somebody: where it is now and was a tick ago, which way it lies, and how far it has gone.
export interface Trailed extends Mover { was: Point; facing: number; gone: number; before: number }

// Those who go with another (DR-718): a cart behind its horse, whoever leads that, and a dog with its people.
export class FolkBeside {
  // How far behind the middle of a horse the middle of its cart is, and how wide that is taken to be.
  private static readonly shafts = 1.5;
  private static readonly cart = 0.52;
  // Where each goes by whoever they are with: so far before them, and so far to their right.
  private static readonly by: Readonly<Partial<Record<Sort, readonly [ahead: number, right: number]>>> = {
    dog: [-0.75, 0.7], child: [-0.2, -0.75], horse: [-1.6, 0] };
  private static readonly head = [0.55, 1.0] as const;
  static place({ at: [x, y], facing }: { at: Point; facing: number }, of: Sort): Point {
    const [ahead, right] = this.by[of] ?? this.head, [c, s] = [Math.cos(facing), Math.sin(facing)];
    return [x + c * ahead - s * right, y + s * ahead + c * right];
  }
  // A cart behind one who stands facing so.
  static cartOf([x, y]: Point, facing: number): Trailed {
    const at: Point = [x - Math.cos(facing) * this.shafts, y - Math.sin(facing) * this.shafts];
    return { at, was: at, going: [0, 0], wide: this.cart, facing, gone: 0, before: 0 };
  }
  // The same once whoever draws it has come to a place: it comes after them, and turns as it is drawn.
  static drawn(cart: Trailed, [x, y]: Point, ticks: number): Trailed {
    const [dx, dy] = [x - cart.at[0], y - cart.at[1]], far = Math.hypot(dx, dy) || 1;
    const at: Point = [x - dx / far * this.shafts, y - dy / far * this.shafts];
    const went = [at[0] - cart.at[0], at[1] - cart.at[1]] as const, facing = Math.atan2(dy, dx);
    return { ...cart, at, was: cart.at, facing, going: [went[0] * ticks, went[1] * ticks], before: cart.gone,
      gone: cart.gone + went[0] * Math.cos(facing) + went[1] * Math.sin(facing) };
  }
  static touches(a: Mover, others: readonly Mover[]): boolean {
    return others.some(o => Math.hypot(o.at[0] - a.at[0], o.at[1] - a.at[1]) < o.wide + a.wide);
  }
}
