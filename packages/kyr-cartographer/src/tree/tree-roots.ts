import { Chance } from '../chance';
import type { GreatTree, Place, Wood } from './tree-grown';

// The foot of a great tree: what holds it up, coming down out of the trunk on every side like the walls of a church,
// and going off over the ground and into it, forking as they go.
export class TreeRoots implements Wood {
  readonly at: Place[] = [];
  readonly from: number[] = [];
  readonly thick: Float32Array;
  readonly along: Float32Array;
  private readonly chance: Chance;
  private readonly wide: number[] = [];
  private readonly far: number[] = [];
  private constructor(readonly tree: GreatTree) {
    this.chance = new Chance(`roots ${tree.key}`);
    const { chance, tree: { trunk } } = this, half = trunk / 2;
    // The trunk itself, as high as it goes before it parts.
    let last = this.put([0, 0, 0.2], -1, half * 0.72);
    for (let z = 0.8; z <= 3.2; z += 0.6) { last = this.put([0, 0, z], last, half * (0.68 - 0.05 * z)); }
    const many = 11, first = chance.of('first');
    for (let i = 0; i < many; i++) {
      const turn = (i + first + 0.6 * (chance.of(`turn ${i}`) - 0.5)) / many * 2 * Math.PI, wide = trunk * (0.1 + 0.05 * chance.of(`wide ${i}`));
      const [c, s] = [Math.cos(turn), Math.sin(turn)], near = half * 0.42;
      let from = this.put([c * near, s * near, 2.9], -1, wide * 0.7);
      for (const [out, high, much] of [[0.62, 2, 0.95], [0.82, 1.2, 1.05], [1, 0.7, 1]] as const) {
        from = this.put([c * half * out, s * half * out, high], from, wide * much);
      }
      this.creep(`${i}`, from, { turn, wide: wide * 0.92, long: trunk * (0.75 + 0.75 * chance.of(`long ${i}`)) });
    }
    this.thick = Float32Array.from(this.wide); this.along = Float32Array.from(this.far);
  }
  static of(tree: GreatTree): TreeRoots { return new TreeRoots(tree); }
  private put(at: Place, from: number, wide: number): number {
    const last = this.at[from];
    this.far.push(last ? this.far[from]! + Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]) : 0);
    this.at.push(at); this.from.push(from); this.wide.push(wide);
    return this.at.length - 1;
  }
  // Along the ground from where it comes down, winding, thinner and lower as it goes, and in two now and again.
  private creep(name: string, from: number, { turn, wide, long }: { turn: number; wide: number; long: number }): void {
    const { chance } = this, step = 0.4, n = Math.ceil(long / step), first = this.at[from]![2];
    let [last, way, fork] = [from, turn, 0.25 + 0.2 * chance.of(`fork ${name}`)], [x, y] = this.at[from]!;
    for (let k = 1; k <= n; k++) {
      const t = k / n, own = wide * (1 - t) ** 0.8 + 0.05;
      way += (chance.of(`way ${name} ${Math.floor(k / 3)}`) - 0.5) * 0.34 + (turn - way) * 0.07;
      x += Math.cos(way) * step; y += Math.sin(way) * step;
      // It goes under a flag here and there, and comes up again.
      const high = Math.max(first * (1 - t * 3), own * (0.42 + 0.3 * Math.sin(k * 0.6 + chance.of(`rise ${name}`) * 6)));
      last = this.put([x, y, high], last, own);
      if (t > fork && own > 0.12 && name.length < 7) {
        const side = chance.of(`side ${name} ${k}`) < 0.5 ? -1 : 1;
        this.creep(`${name}.${k}`, last, { turn: way + side * (0.5 + 0.4 * chance.of(`off ${name} ${k}`)), wide: own * 0.72, long: (long - k * step) * 0.8 });
        fork += 0.22 + 0.2 * chance.of(`next ${name} ${k}`);
      }
    }
  }
}
