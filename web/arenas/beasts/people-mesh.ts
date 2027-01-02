import { Bone } from '../figure/bones';
import { Ink } from '../figure/inks';
import type { Mesh } from '../figure/mesh';
import { SpearHeld } from '../figure/spear-held';
import { Space, type V } from '../figure/space';
import type { Tailor } from '../figure/tailor';
import { Hide } from './hide';
import { Wings } from './wings';

// Places about the head: so far to the right of its middle, before it, and up.
type Row = readonly V[];

// What the peoples have that the callings do not (Peoples), on the same body as everybody's: long hair, a beard, horns,
// and the arms that soldiers carry.
export class PeopleMesh {
  private readonly hand: V;
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    const { hand, end } = to.j.arms[1], { short, flowing } = PeopleMesh;
    this.hand = Space.between(hand, end, 0.55);
    by.part('locks', () => { this.locks(); }, true);
    by.part('beard', () => { this.beard(short); }, true);
    by.part('great beard', () => { this.beard([...short.slice(0, 2), ...flowing]); }, true);
    by.part('horns', () => { for (const side of [-1, 1]) { this.horn(side); } });
    by.part('points', () => { for (const side of [-1, 1]) { this.point(side); } });
    by.part('axe', () => { this.axe(); });
    by.part('hammer', () => { this.hammer(); });
    by.part('spear', () => { this.spear(); });
    by.part('pike', () => { this.pike(); });
    by.part('crest', () => { this.crest(); });
    for (const wings of ['feather', 'skin'] as const) {
      by.part(`${wings} wings`, () => { this.wings(wings); });
    }
    by.part('halves', () => { this.halves(); });
    by.part('patches', () => { this.patches(); });
  }
  // Behind their shoulders, raised and half shut.
  private wings(wings: 'feather' | 'skin'): void {
    const { chest, neck } = this.to.j, root: V = [chest[0] - 8, 3, neck[2] - 8];
    new Wings(new Hide(this.by), { root, first: 0, tilt: 1.35 }, { wing: 96, vane: 46, wings },
      { on: [Bone.chest], held: { up: -0.3, hand: -0.1, raised: 0.72 }, ink: Ink.cloak });
  }
  // Faces of a coat again, a little out from it, in another colour.
  private sewn(faces: readonly (readonly [number, number, number])[], ink: number): void {
    const { by } = this, own = new Map([...new Set(faces.flat())].map((n): [number, number] => {
      const { at, on, ...corner } = by.told(n), out = Space.unit([at[0] - on[0], at[1] - on[1], 0]);
      return [n, by.corner({ ...corner, at: Space.plus(at, out, 0.45), on, ink })];
    }));
    for (const [a, b, c] of faces) { by.face(own.get(a)!, own.get(b)!, own.get(c)!); }
  }
  // A livery: the left side of a coat in one colour, and the right in another.
  private halves(): void {
    const { by } = this, all = ['jerkin', 'jerkin.under'].flatMap(part => by.faced(part));
    this.sewn(all.filter(face => face.every(n => by.told(n).at[1] > -0.5)), Ink.trim);
  }
  // A coat that has been mended with whatever there was.
  private patches(): void {
    const all = this.by.faced('jerkin');
    for (const [from, ink] of PeopleMesh.mends) { this.by.apart(); this.sewn(all.slice(from, from + 2), ink); }
  }
  private static readonly mends = [[2, Ink.trim], [10, Ink.hood], [22, Ink.cloak], [28, Ink.trim]] as const;
  // The right half of each row of a beard, from the middle out.
  private static readonly short: readonly Row[] = [
    [[0, 11.1, -6.6], [3.4, 9.7, -6], [6.5, 6.4, -3], [7.9, 0.6, -0.6]],
    [[0, 11.9, -9.8], [3.8, 10, -9.6], [6.8, 5.6, -7.6], [7.4, 0.8, -6]],
    [[0, 9.6, -15.6], [2.6, 8.6, -14], [4.4, 5, -12], [4.8, 2, -10]]];
  private static readonly flowing: readonly Row[] = [
    [[0, 13, -16], [4.6, 11, -15.4], [6.8, 6.6, -13], [5.6, 3.4, -11]],
    [[0, 11.6, -27], [2, 11, -25], [3.6, 9.4, -21], [4, 7, -16]]];
  // How high each row of long hair is, how far out it lies, and how far it hangs on the chest and not on the head.
  private static readonly falls = [[5.6, 1.06, 0], [-3, 1.1, 0], [-11, 1.02, 0.4], [-20, 1.14, 1]] as const;
  private at(off: V, bones: readonly [number, number?, number?], dark = 1): number {
    const { head, face } = this.to.j, on = Space.off(head, face, [0, 1, off[2] * 0.6]);
    return this.by.corner({ at: Space.off(head, face, off), on, bones, ink: Ink.hair, dark });
  }
  private sheets(rows: readonly (readonly number[])[]): void {
    for (let i = 1; i < rows.length; i++) { this.by.sheet(rows[i - 1]!, rows[i]!); }
  }
  private beard(rows: readonly Row[]): void {
    this.sheets(rows.map((row, i) => [...row.slice(1).reverse().map(([x, y, z]): V => [-x, y, z]), ...row]
      .map(off => this.at(off, [Bone.head], 1 - 0.06 * i))));
  }
  // From under the crown, behind the ears and over the nape, and down between the shoulders.
  private locks(): void {
    this.sheets(PeopleMesh.falls.map(([up, out, low], i) => Array.from({ length: 7 }, (_, n) => {
      const t = (n / 6 - 0.5) * 3.1;
      return this.at([Math.sin(t) * 9 * out, -Math.cos(t) * 10.6 * out - 0.6 - low * 2, up],
        low ? [Bone.head, Bone.chest, low * 0.75] : [Bone.head], 1 - 0.05 * i);
    })));
  }
  private horn(side: number): void {
    const { by, to: { j: { head, face } } } = this;
    by.apart();
    this.to.limbs(([[3.6, 6, 11, 1.7], [5.6, 6.4, 16.5, 1.3], [7.4, 3, 21.5, 0.2]] as const).map(([x, y, z, w]) =>
      by.hoop({ on: Space.off(head, face, [x * side, y, z]), r: [0, 1, 0], f: [1, 0, 0], w, d: w, bones: [Bone.head],
        ink: Ink.white }, 4)));
  }
  // Of an ear: out from the side of the head, back and up.
  private point(side: number): void {
    const { by, to: { j: { head, face } } } = this, bones = [Bone.head] as const, ink = Ink.skin;
    by.apart();
    const on = Space.off(head, face, [9 * side, -1, 2]);
    const [a, b, c, tip] = ([[7.4, 2, 1], [8, 0, 5.4], [7.4, -3, 2], [13, -5.5, 7.6]] as const).map(([x, y, z]) =>
      by.corner({ at: Space.off(head, face, [x * side, y, z]), on, bones, ink })) as [number, number, number, number];
    for (const [one, other] of [[a, b], [b, c], [c, a]] as const) { by.face(one, other, tip); }
  }
  private ring(up: number, [w, d]: readonly [number, number], ink: number): number[] {
    return this.by.hoop({ on: Space.plus(this.hand, Space.up, up), r: [0, 1, 0], f: [1, 0, 0], w, d,
      bones: [Bone.right], ink }, 4);
  }
  private shaft(low: number, high: number, w = 1.2): void {
    const rings = [this.ring(low, [w, w], Ink.wood), this.ring(high, [w, w], Ink.wood)];
    this.to.limbs(rings);
    this.by.shut(rings[1]!);
  }
  // Its edge lies forward, as far as a hand is wide.
  private axe(): void {
    const { by, hand } = this, bones = [Bone.right] as const;
    this.shaft(-12, 38);
    for (const side of [-1, 1]) {
      by.apart();
      const [a, b, c, d] = ([[1, 36], [1, 29], [13, 22], [12.4, 40]] as const).map(([ahead, up], i) =>
        by.corner({ at: Space.plus(hand, [ahead, i < 2 ? side * 1.3 : side * 0.1, up], 1), bones, ink: Ink.steel,
          on: Space.plus(hand, [6, -side * 6, up], 1) })) as [number, number, number, number];
      by.face(a, b, c);
      by.face(a, c, d);
    }
  }
  private hammer(): void {
    this.shaft(-10, 32);
    const { by, hand } = this;
    by.apart();
    const all = [-7, 8].map(ahead => by.hoop({ on: Space.plus(hand, [ahead, 0, 32], 1), r: [0, 1, 0], f: [0, 0, 1],
      w: 3.8, d: 4.4, bones: [Bone.right], ink: Ink.steel }, 4, 0.5));
    this.to.limbs(all);
    for (const end of all) {
      for (const n of end) { by.about(n, Space.plus(hand, [0, 0, 32], 1)); }
      by.shut(end);
    }
  }
  private spear(): void {
    this.shaft(-58, 62);
    const { by, hand } = this, foot = this.ring(60, [1.6, 1], Ink.steel), wide = this.ring(68, [3.4, 1], Ink.steel);
    this.to.limbs([foot, wide]);
    by.shut(wide, by.corner({ at: Space.plus(hand, Space.up, 82), on: Space.plus(hand, Space.up, 72),
      bones: [Bone.right], ink: Ink.steel }));
  }
  // A captain's, half as long again as they are: held nearer its foot, its head long and broad, and a knot of red under
  // that, by which it is seen from above.
  private pike(): void {
    const { by, hand } = this, { steel, hood } = Ink, tip = Space.plus(hand, Space.up, PeopleMesh.long.point);
    this.shaft(-PeopleMesh.long.foot, 94, 1.8);
    const knot = [this.ring(82, [1.9, 1.9], hood), this.ring(87, [4.8, 4.8], hood), this.ring(93, [2, 2], hood)];
    this.to.limbs(knot);
    const blade = [this.ring(93, [2.2, 1.7], steel), this.ring(102, [6.4, 1.9], steel)];
    this.to.limbs(blade);
    by.shut(blade[1]!, by.corner({ at: tip, on: Space.plus(hand, Space.up, 106), bones: [Bone.right], ink: steel }));
  }
  // How far its foot and its point are from the hand.
  private static readonly long = { foot: 64, point: SpearHeld.long } as const;
  // Of a helm: a ridge of horsehair from the brow over the crown and down behind, by how far before the middle of the
  // head it is, how high its foot is, and its top.
  private crest(): void {
    const { by, to: { j: { head, face } } } = this, bones = [Bone.head] as const, ink = Ink.hood;
    const rows = ([[9.4, 9, 13], [6, 14, 24], [-1, 17, 29.5], [-8, 14.6, 28], [-14, 7, 21], [-17.5, -3, 9]] as const)
      .map(([before, low, high], i) => ([[-2.3, low], [0, high], [2.3, low]] as const).map(([x, up]) =>
        by.corner({ at: Space.off(head, face, [x, before * (up === high ? 1.16 : 1), up]), bones, ink,
          on: Space.off(head, face, [0, before, low - 2]), dark: i % 2 ? 1 : 0.9 })));
    for (let i = 1; i < rows.length; i++) { by.sheet(rows[i - 1]!, rows[i]!); }
  }
}
