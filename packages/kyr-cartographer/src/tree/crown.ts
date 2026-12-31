import { Chance } from '../chance';
import type { GreatTree } from './tree-grown';

// How far a great tree's crown goes, known without growing it: a few of its limbs go well past the rest.
export class Crown {
  private readonly chance: Chance;
  constructor(private readonly tree: GreatTree) { this.chance = new Chance(`tree ${tree.key}`); }
  // Toward a side, of one.
  reach(turn: number): number {
    let far = 0.82 + 0.04 * this.wave(3, turn) + 0.05 * this.wave(5, turn) + 0.04 * this.wave(8, turn) + 0.03
      * this.wave(13, turn);
    for (let i = 0; i < 4; i++) {
      const off = Math.sin((turn - (i + 0.8 * this.chance.of(`lobe ${i}`)) / 4 * 2 * Math.PI) / 2) * 2;
      far += (0.1 + 0.2 * this.chance.of(`lobe far ${i}`)) * Math.exp(-(off * off) / 0.09);
    }
    return far;
  }
  private wave(n: number, turn: number): number { return Math.sin(n * turn + this.chance.of(`wave ${n}`) * 6.283); }
  // How far a place is from the middle of the trunk, told so that 1 is the edge of the crown there.
  far(x: number, y: number): number {
    const { at: [cx, cy], crown: [w, h] } = this.tree, [u, v] = [(x - cx) / w * 2, (y - cy) / h * 2];
    return Math.hypot(u, v) / this.reach(Math.atan2(v, u));
  }
}
