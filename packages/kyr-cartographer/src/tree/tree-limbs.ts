import type { Chance } from '../chance';
import type { GreatTree, Place } from './tree-grown';

// The trunk of a great tree to where it parts, and its great limbs as far as they go before they fork, no two of a
// length: six low and wide, and four that climb over them. Whatever grows of it grows on from these.
export class TreeLimbs {
  // How great its limbs are. Those of a root that came down through a roof are as great as it is.
  static size({ trunk, crown }: GreatTree): number { return crown[0] ? 1 : trunk / 9; }
  // put: at a place, out of which of those before it, going which way; it says which that one is.
  static of(tree: GreatTree, chance: Chance, put: (at: Place, from: number, toward: Place) => number): void {
    const { trunk } = tree, size = this.size(tree);
    let top = put([0, 0, 0], -1, [0, 0, 1]);
    for (let z = 0.6; z < 3; z += 0.6) { top = put([0, 0, z], top, [0, 0, 1]); }
    const first = chance.of('first');
    for (let n = 0; n < 10; n++) {
      const high = n >= 6, i = high ? n - 6 + 0.5 : n, many = high ? 4 : 6;
      const turn = (i + first + 0.55 * (chance.of(`turn ${i}`) - 0.5)) / many * 2 * Math.PI;
      const long = 5 + 5 * chance.of(`long ${i}`);
      const lift = (high ? 0.75 : 0.12) + 0.3 * chance.of(`lift ${i}`), bend = (chance.of(`bend ${i}`) - 0.5) * 0.12;
      let last = top, [x, y, z] = [0, 0, 2.6 + 0.5 * chance.of(`off ${i}`)];
      for (let k = 0; k * 0.6 < long + trunk / 4; k++) {
        const t = turn + bend * k + 0.16 * Math.sin(k * 0.7 + i * 2);
        const way: Place = [Math.cos(t), Math.sin(t) * 0.92, lift * (high && k > 7 ? 0.25 : 1)];
        x += way[0] * 0.6 * size; y += way[1] * 0.6 * size; z += way[2] * 0.6 * size;
        last = put([x, y, z], last, way);
      }
    }
  }
}
