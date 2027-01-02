import type { Point } from 'kyr-cartographer';
import type { Happening } from '../../../src/survival/hall-types';
import { HallWave } from '../../../src/survival/hall-wave';
import { FireParts, type Shown } from '../../effects/spells/fire-parts';
import { Nova, type Let } from '../../effects/spells/nova';
import type { Ring } from '../arena-painter';

// The spheres of the signature that are out (HallNova), each from where it was let go.
export class HallNovas {
  private all: Let[] = [];
  clear(): void { this.all = []; }
  told(r: Happening): void {
    if (r.kind !== 'novas') { return; }
    const at: Point = [r.at[0], r.at[1]];
    this.all.push({ key: `nova/${r.nova}`, at, far: r.far, after: r.after, skins: r.skins, t: 0 });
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
