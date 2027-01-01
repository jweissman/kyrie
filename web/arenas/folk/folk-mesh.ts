import { Bone } from '../figure/bones';
import { Ink } from '../figure/inks';
import type { Mesh } from '../figure/mesh';
import { Space, type V } from '../figure/space';
import type { Tailor } from '../figure/tailor';

// A ring: where its middle is, before them, to the right and up; and how wide it is across and along.
type Ring = readonly [at: V, across: number, along: number, ink?: number];

// What the people of a town carry and work with, each a part to be put on (FolkLooks). Wicker is in the colour of
// leather, goods in that of mail, sacking in that of a shield: none of them wear any of those.
export class FolkMesh {
  private readonly hands: readonly [V, V];
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    const [left, right] = to.j.arms.map(({ hand, end }) => Space.between(hand, end, 0.55));
    this.hands = [left!, right!];
    by.part('basket', () => { this.basket(); }, true);
    by.part('sack', () => { this.sack(); });
    by.part('yoke', () => { this.yoke(); });
    by.part('broom', () => { this.broom(); });
    by.part('oars', () => { for (const side of [0, 1] as const) { this.oar(side); } });
  }
  private rings(on: V, bone: number, all: readonly Ring[], [ink, n, r = [0, 1, 0], f = [1, 0, 0]]:
    readonly [ink: number, sides: number, r?: V, f?: V]): number[][] {
    return all.map(([at, w, d, own = ink]) => this.by.hoop({ on: Space.plus(on, at, 1), r, f, w, d, bones: [bone],
      ink: own }, n));
  }
  // Held before them in both hands, by the left: wicker, heaped with something.
  private basket(): void {
    const [left] = this.hands, mid = 12.5, { leather, mail } = Ink;
    const sides = this.rings(left, Bone.left, [[[2, mid, -9], 8, 6], [[2, mid, -2], 10.5, 8], [[2, mid, 4], 11.5, 9]],
      [leather, 8]);
    this.to.limbs(sides);
    this.by.apart();
    const [heap] = this.rings(left, Bone.left, [[[2, mid, 3], 10.6, 8.2]], [mail, 8]);
    this.by.shut(heap!, this.by.corner({ at: Space.plus(left, [2, mid, 9.5]), on: Space.plus(left, [2, mid, 3]),
      bones: [Bone.left], ink: mail }));
  }
  // Over the right shoulder and down the back, its neck in the hand.
  private sack(): void {
    const { chest } = this.to.j, r: V = [0, 1, 0], f: V = [0, 0, 1];
    const all = this.rings(chest, Bone.chest, [[[15, 14, 13], 3.4, 3], [[10, 14, 15], 2, 2], [[1, 15, 17], 8, 7],
      [[-12, 14, 12], 12, 12], [[-22, 13, 4], 11, 12], [[-27, 12, -3], 6, 7]], [Ink.shield, 7, r, f]);
    for (let i = 1; i < all.length; i++) { this.by.tube(all[i]!, all[i - 1]!); }
    this.by.shut(all[0]!);
    this.by.shut([...all.at(-1)!].reverse());
  }
  // A bar over both shoulders, and a pail of water at either end of it.
  private yoke(): void {
    const { chest } = this.to.j, r: V = [0, 0, 1], f: V = [1, 0, 0], { wood, leather, stone } = Ink;
    this.to.limbs(this.rings(chest, Bone.chest, ([-49, -18, 18, 49] as const).map((y, n): Ring =>
      [[-7, y, n % 3 ? 15 : 12.5], 1.7, n % 3 ? 2.6 : 1.6]), [wood, 5, r, f]));
    for (const y of [-47, 47]) {
      this.by.apart();
      this.to.limbs(this.rings(chest, Bone.chest, [[[-7, y, -22], 0.5, 0.5], [[-7, y, 12], 0.5, 0.5]], [leather, 3]));
      this.by.apart();
      const pail = this.rings(chest, Bone.chest, [[[-7, y, -44], 7, 7], [[-7, y, -25], 9, 9]], [wood, 8]);
      this.to.limbs(pail);
      this.by.apart();
      this.by.shut(this.rings(chest, Bone.chest, [[[-7, y, -26], 8.6, 8.6]], [stone, 8])[0]!);
    }
  }
  private broom(): void {
    const [, right] = this.hands, { wood, leather } = Ink;
    this.to.limbs(this.rings(right, Bone.right, [[[0, 0, -40], 1, 1], [[0, 0, 40], 1, 1]], [wood, 5]));
    this.by.apart();
    const twigs = this.rings(right, Bone.right,
      [[[0, 0, -61], 8, 3.6], [[0, 0, -48], 4.6, 2.8], [[0, 0, -37], 1.8, 1.8]],
      [leather, 6]);
    this.to.limbs(twigs);
  }
  // Out from either hand over the side, with its blade at the end.
  private oar(side: 0 | 1): void {
    const hand = this.hands[side], bone = side ? Bone.right : Bone.left;
    this.by.apart();
    const all = this.rings(hand, bone, [[[0, 0, -7], 1.3, 1.3], [[0, 0, 88], 1.4, 1.4], [[0, 0, 94], 4.6, 1],
      [[0, 0, 116], 5, 0.8]], [Ink.wood, 5]);
    this.to.limbs(all);
    this.by.shut(all[3]!);
  }
}
