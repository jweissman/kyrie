import { StairShape, type Point } from 'kyr-cartographer';
import { ArenaEye } from './arena-eye';
import type { OnStair } from './arena-painter';
import type { Arena } from './arena-types';

// The stairs that are cut into a floor of one storey, or stand on it (OR-14415): whoever is on one is seen so far under
// the floor or over it as the step that they stand on is, and the near edge of the floor hides them from the feet up.
export class ArenaTreads {
  private readonly all: readonly StairShape[];
  constructor({ spawns = [], storeyed }: Pick<Arena, 'spawns' | 'storeyed'>) {
    this.all = storeyed ? [] : spawns.flatMap(({ steps, up }) => steps
      ? [new StairShape(steps.at, steps.side, up ? 'up' : 'down')] : []);
  }
  private on(at: Point): StairShape | undefined { return this.all.find(s => s.on(at)); }
  // Where on the floor somebody seems to be who stands there.
  seen(at: Point): Point {
    const on = this.on(at);
    return on ? [at[0], at[1] - on.height(at) * ArenaEye.rise] : at;
  }
  // Whether a mark about them would lie over the edge.
  clear(at: Point, wide: number): boolean {
    const on = this.on(at);
    return on?.goes !== 'down' || this.seen(at)[1] + wide < on.at[1] + on.at[3];
  }
  // How dark it is at the foot of one.
  private static readonly dark = 0.62;
  // So much of the stair is behind the stones about it, as the eye has it.
  private static readonly rim = 0.11;
  // down: the row of the canvas that a row of the floor is.
  of(at: Point, down: (row: number) => number): OnStair | undefined {
    const on = this.on(at);
    return on && { height: on.height.bind(on), ...on.goes === 'up' ? { dark: 0 }
      : { dark: ArenaTreads.dark * -on.height(at) / on.rise, edge: down(on.at[1] + on.at[3] - ArenaTreads.rim) } };
  }
}
