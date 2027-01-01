import { Chance } from '../chance';
import type { GreatTree } from './tree-grown';

// How far a great tree's crown goes, known without growing it: a few of its limbs go well past the rest. It is asked of
// every point of a floor, so that what it is made of is worked out once.
export class Crown {
  private static readonly swells = [[3, 0.04], [5, 0.05], [8, 0.04], [13, 0.03]] as const;
  private readonly waves: readonly { n: number; from: number; high: number }[];
  private readonly lobes: readonly { at: number; high: number }[];
  constructor(private readonly tree: GreatTree) {
    const chance = new Chance(`tree ${tree.key}`);
    this.waves = Crown.swells.map(([n, high]) => ({ n, from: chance.of(`wave ${n}`) * 6.283, high }));
    this.lobes = [0, 1, 2, 3].map(i => ({ at: (i + 0.8 * chance.of(`lobe ${i}`)) / 4 * 2 * Math.PI,
      high: 0.1 + 0.2 * chance.of(`lobe far ${i}`) }));
  }
  // The trees that are open to the sky; of one that has no crown only the foot is on a floor, as a root's is that came
  // down through the roof of it.
  static over(trees: readonly GreatTree[] = []): readonly GreatTree[] { return trees.filter(({ crown }) => crown[0]); }
  // Toward a side, of one.
  reach(turn: number): number {
    const { waves, lobes } = this;
    let far = 0.82;
    for (let i = 0; i < waves.length; i++) {
      const wave = waves[i]!;
      far += wave.high * Math.sin(wave.n * turn + wave.from);
    }
    for (let i = 0; i < lobes.length; i++) {
      const lobe = lobes[i]!, off = Math.sin((turn - lobe.at) / 2) * 2;
      far += lobe.high * Math.exp(-(off * off) / 0.09);
    }
    return far;
  }
  // How far a place is from the middle of the trunk, told so that 1 is the edge of the crown there.
  far(x: number, y: number): number {
    const { at, crown } = this.tree, u = (x - at[0]) / crown[0] * 2, v = (y - at[1]) / crown[1] * 2;
    return Math.hypot(u, v) / this.reach(Math.atan2(v, u));
  }
}
