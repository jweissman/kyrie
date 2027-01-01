import { Bone } from './bones';
import { Ink } from './inks';
import type { Corner, Mesh } from './mesh';
import { Space, type V } from './space';
import type { Tailor } from './tailor';

// A cloak for each thickness of coat. It lies on the shoulders as the coat does, on the same corners and bones a little
// further out, and hangs free from the shoulder blades down, behind the arms and no wider than lets them swing; over
// the hands' reach it widens to its foot.
export class CloaksMesh {
  static readonly thick = { cloak: 1.2, 'cloak.mail': 2.3 } as const;
  // Each row of what hangs: how high, how far behind, how wide to either side, and how far its edges come forward.
  private static readonly rows = [[66, 15.5, 12.5, 1.5], [44, 20.5, 18, 3.5], [8, 24, 26, 9]] as const;
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    for (const [name, off] of Object.entries(CloaksMesh.thick)) { by.part(name, () => { this.cloak(off + 1.5); },
      true); }
  }
  private cloak(off: number): void {
    const { by } = this, { cloak: ink } = Ink, { blades } = this.to.over({ off, ink }, false);
    const rows = [this.top(blades), ...CloaksMesh.rows.map((_, n) => this.row(n, off))], last = rows.pop()!;
    rows.push(this.hem(rows.at(-1)!, last, ink));
    for (let i = 1; i < rows.length; i++) { by.sheet(rows[i - 1]!, rows[i]!); }
    by.sheet(this.hem(rows.at(-2)!, last, Ink.hem), last);
  }
  // The line that its hem begins at, a little over its foot, of one colour above and another beneath.
  private hem(over: readonly number[], foot: readonly number[], ink: number): number[] {
    const { by } = this, part = 0.76;
    return foot.map((n, i) => {
      const a = by.told(over[i]!), b = by.told(n);
      return by.corner({ ...b, at: Space.between(a.at, b.at, part), on: Space.between(a.on, b.on, part),
        bones: [b.bones[0], a.bones[0], 1 - part], ink });
    });
  }
  // Seven corners along the lower edge of the yoke, on the line between its own three.
  private top(blades: readonly number[]): number[] {
    const { by } = this, [left, middle, right] = [5, 6, 7].map(n => by.told(blades[n]!)) as [Corner, Corner, Corner];
    return Array.from({ length: 7 }, (_, i) => {
      if (i % 3 === 0) { return blades[5 + i / 3]!; }
      const [a, b, part] = i < 3 ? [left, middle, i / 3] : [right, middle, 2 - i / 3],
        [one, two = one, by2 = 0] = a.bones;
      return by.corner({ ...a, at: Space.between(a.at, b.at, part), on: Space.between(a.on, b.on, part),
        bones: [one, two, by2 * (1 - part)], dark: i % 2 ? 0.9 : 1 });
    });
  }
  private row(n: number, off: number): number[] {
    const ink = n === CloaksMesh.rows.length - 1 ? Ink.hem : Ink.cloak;
    const [high, behind, wide, edge] = CloaksMesh.rows[n]!, fold = 0.06 + 0.05 * n, on: V = [0, 0, high];
    const back = behind + off - 2.7, bones: Corner['bones'] = n ? [Bone.cloak + n - 1] : [Bone.chest, Bone.cloak, 0.5];
    return Array.from({ length: 7 }, (_, i) => {
      const side = i / 3 - 1, out = i % 2 ? 1 - fold : 1;
      return this.by.corner({ at: [(edge * side * side * side * side - back) * out, side * wide, high],
        on: Space.plus(on, [-back * 0.4, side * wide * 0.4, 0]), bones, ink, dark: i % 2 ? 0.82 : 1 });
    });
  }
}
