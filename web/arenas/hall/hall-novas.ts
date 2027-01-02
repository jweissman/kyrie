import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { HallWave } from '../../../src/survival/hall-wave';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import { Nova, type Let } from '../../effects/spells/nova';
import type { Ring } from '../arena-painter';

// The spheres of the signature that are out (HallNova), each from where it was let go, and how far the walls let it.
export class HallNovas {
  private all: Let[] = [];
  // How finely the floor is gone over for a wall, in squares; and how far past one it is drawn, up to its face.
  private static readonly by = 0.25;
  // free: whether nothing stands between two places.
  constructor(private readonly free: (from: Point, to: Point) => boolean) {}
  clear(): void { this.all = []; }
  told(r: Happening): void {
    if (r.kind !== 'novas') { return; }
    const at: Point = [r.at[0], r.at[1]];
    this.all.push({ key: `nova/${r.nova}`, at, far: r.far, after: r.after, skins: r.skins, t: 0,
      stops: Array.from({ length: 16 }, (_, n) => this.stops(at, n * Math.PI / 8, r.far)) });
  }
  private stops(at: Point, turn: number, far: number): number {
    const way: Point = [Math.cos(turn), Math.sin(turn) * HallWave.is.tall], { by } = HallNovas;
    for (let off = by; off < far; off += by) {
      if (!this.free(at, [at[0] + way[0] * off, at[1] + way[1] * off])) { return off; }
    }
    // Further than it will ever go.
    return far * 1.5;
  }
  on(ms: number): void {
    for (const one of this.all) { one.t += ms / 1000; }
    this.all = this.all.filter(n => n.t < Nova.ends(n));
  }
  shown(still: boolean): Shown { return FireParts.all(this.all.map(n => Nova.at(n, still))); }
  // For a painter without effects: where it meets the floor.
  rings(still: boolean): Ring[] {
    return still ? [] : this.all.flatMap(({ at, far, t, after }) => {
      const u = (t - after) / HallWave.lasts(far);
      return u > 0 && u < 1 ? [{ at, wide: HallWave.wide(u, far), thick: 7 * (1 - u) ** 1.5 + 0.05 }] : [];
    });
  }
}
