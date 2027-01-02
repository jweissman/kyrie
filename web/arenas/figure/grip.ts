import { Bone } from './bones';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space, type V } from './space';
import { Stature } from './stature';

// The shaft passes through an open channel. X runs from wrist to knuckles, Y across the hand,
// Z along the haft towards the blade. The index finger sits next to the guard.
export class Grip {
  private static readonly outline = [[-3, -2.1], [-3, 2.1], [-0.9, 3.14], [2.23, 2.86],
    [3.54, 1.28], [3.28, -1.57], [1.33, -3.14], [-1.18, -3.04]] as const;

  constructor(private readonly by: Mesh) {
    const low = this.outside(-3.1, 0.86), high = this.outside(2.92, 0.92);
    const bottom = this.inside(-3.1), top = this.inside(2.92);
    by.tube(bottom, top);
    by.tube(low, bottom);
    by.tube(high, top);
    // The knuckles come over the top and turn round towards the palm.
    const rows = [low, this.outside(-2.55, 1), this.outside(-1.81, 0.92), this.outside(-1.07, 1.02),
      this.outside(-0.31, 0.95), this.outside(0.48, 1.04), this.outside(1.27, 0.92),
      this.outside(2.06, 1.01), high];
    this.fingers(rows);
    this.wrist(low, high);
    this.thumb(low, high);
  }
  private corner(at: V, on: V, dark = 1): number {
    const origin = Stature.weapon;
    return this.by.corner({ at: Space.plus(origin, at), on: Space.plus(origin, on),
      bones: [Bone.right], ink: Ink.skin, dark });
  }
  private inside(z: number): number[] {
    // The widest section here is the staff. Leave the radius clear even at the flats of the octagon.
    return Grip.outline.map((_, i) => {
      const t = (4.5 - i) * Math.PI / 4, x = Math.cos(t), y = Math.sin(t);
      return this.corner([x * 1.65, y * 1.65, z], [2.65 * x, 2.65 * y, z * 0.76], 0.56);
    });
  }
  private outside(z: number, size: number): number[] {
    const middle = Math.abs(z) < 2.9;
    return Grip.outline.map(([x, y], i) => {
      if (middle && (i < 3 || i > 6)) { return -1; }
      const edge = i > 2 && i < 7;
      const depth = edge && middle ? 0.05 * x + (i === 6 ? -0.2 : 0) : 0;
      return this.corner([x * (edge ? size : 1), y * size, z + depth], [0, 0, z * 0.72],
        middle && size < 1 ? 0.54 : 1);
    });
  }
  private fingers(rows: number[][]): void {
    const { by } = this, low = rows[0]!, high = rows[8]!;
    for (let i = 0; i < 8; i++) {
      const a = rows[i]!, b = rows[i + 1]!;
      by.sheet(a.slice(3, 7), b.slice(3, 7));
      for (const [root, tip] of [[2, 3], [7, 6]] as const) {
        by.face((i < 4 ? low : high)[root]!, a[tip]!, b[tip]!);
      }
    }
    by.face(low[2]!, high[2]!, rows[4]![3]!);
    by.face(low[7]!, high[7]!, rows[4]![6]!);
    by.sheet([low[1]!, low[2]!], [high[1]!, high[2]!]);
  }
  private wrist(low: number[], high: number[]): void {
    const back = [low[0]!, low[1]!, high[1]!, high[0]!];
    const end = [[-1.52, -1.12], [1.52, -1.12], [1.52, 2.58], [-1.52, 2.58]].map(([y, z]) =>
      this.corner([-6.12, y!, z!], [-4.5, 0, 0], 0.87));
    this.by.tube(back, end);
    this.by.shut(end);
  }
  private thumb(low: number[], high: number[]): void {
    // Grow the thenar pad directly from the palm. Its place in the outer wall is left open.
    const root = [low[0]!, low[7]!, high[7]!, high[0]!];
    const pad = [[-2.13, -4.3, 0.13], [-0.72, -3.34, 0.18], [-0.38, -3.26, 2.89], [-1.97, -4.12, 3.21]];
    const tip = [[1.82, -4.53, 0.63], [2.1, -3.4, 0.37], [2.55, -3.38, 1.79], [2.16, -4.5, 2.04]];
    const joint = pad.map(([x, y, z]) => this.corner([x!, y!, z!], [-1.53, -2.9, 1.44]));
    const nail = tip.map(([x, y, z]) => this.corner([x!, y!, z!], [0.62, -3.38, 1.15]));
    this.by.tube(root, joint);
    this.by.tube(joint, nail);
    this.by.shut(nail);
  }
}
