import { Bone } from '../figure/bones';
import { Ink } from '../figure/inks';
import type { Mesh } from '../figure/mesh';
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
    const { hand, end } = to.j.arms[1], { short, long } = PeopleMesh;
    this.hand = Space.between(hand, end, 0.55);
    by.part('kerchief', () => { this.kerchief(); });
    by.part('waves', () => { this.waves(); }, true);
    by.part('forelock', () => { this.forelock(); }, true);
    by.part('earrings', () => { this.earrings(); });
    by.part('trimmed', () => { this.beard(PeopleMesh.trimmed); }, true);
    by.part('knot', () => { this.knot(); });
    by.part('cap', () => { this.cap(); });
    by.part('locks', () => { this.locks(); }, true);
    by.part('beard', () => { this.beard(short); }, true);
    by.part('great beard', () => { this.beard([...short.slice(0, 2), ...long]); }, true);
    by.part('horns', () => { for (const side of [-1, 1]) { this.horn(side); } });
    by.part('points', () => { for (const side of [-1, 1]) { this.point(side); } });
    by.part('axe', () => { this.axe(); });
    by.part('hammer', () => { this.hammer(); });
    by.part('spear', () => { this.spear(); });
    for (const wings of ['feather', 'skin'] as const) {
      by.part(`${wings} wings`, () => { this.wings(wings); });
    }
    by.part('halves', () => { this.halves(); });
    by.part('patches', () => { this.patches(); });
  }
  // A headcloth drawn back from the brow. The narrow gold band follows its slope behind the ear.
  private kerchief(): void {
    const { by, to: { j: { head, face } } } = this;
    const rows = [[1.9, 3.1, 6.9, 9.7], [0.8, 3.1, 9.1, 11.8], [-0.7, 3.1, 10.2, 12.3],
      [-1.8, 3.1, 10.7, 12.5], [-4, 3.45, 11.2, 12.8], [-10.1, 3.6, 9.8, 11.35], [-13.2, 2.8, 6.1, 7.2]] as const;
    const rings = rows.map(([y, z, w, d], i) => by.hoop({ on: Space.off(head, face, [0, y, z]),
      r: face.r, f: [0.51, 0, 0.86], w, d, ink: Ink.hood,
      dark: i === 2 || i === 3 ? 0.67 : 1, bones: [Bone.head] }, 10));
    this.to.limbs(rings);
    for (const n of [...rings[2]!, ...rings[3]!]) { by.dye(n, Ink.gold); }
    this.close(rings[6]!, [0, -10, 3]);
  }
  private waves(): void {
    for (const side of [-1, 1]) {
      this.by.apart();
      const rows: Row[] = [
        [[0, 7.2, 10.8], [1, 6.6, 12.2], [2, 4.6, 11.5]],
        [[4, 8.8, 7.3], [5.7, 8, 10.8], [6, 5.2, 11.2]],
        [[7, 5.8, 5.5], [9.8, 4.5, 8.1], [8.6, 2, 9.1]],
        [[8, 3.5, 4.5], [9.7, 2.9, 5.4], [9.5, 0, 7]],
        [[9, -1, 3.8], [10.8, -2, 4.8], [9.4, -5, 6]],
        [[6, -7, 0], [7.7, -7, 2], [7, -8, 4]]];
      this.sheets(rows.map(row => row.map(([x, y, z], i) => this.at([side * x, y, z], [Bone.head], i ? 1.12 : 0.8))));
    }
  }
  private forelock(): void {
    const rows: Row[] = [
      [[-6, 5.4, 8], [-3, 6.9, 11.8], [3, 5.4, 11.7]],
      [[-4, 8.2, 7.3], [-1, 9.4, 9.7], [3.7, 8.6, 8.2]],
      [[0, 9, 7], [1.9, 9.6, 7.9], [3.5, 8.8, 6.8]],
      [[0.4, 9.9, 5.1], [1, 10, 5.6], [2.2, 9.8, 5.8]]];
    this.sheets(rows.map(row => row.map(off => this.at(off, [Bone.head]))));
  }
  private earrings(): void {
    const { by, to: { j: { head, face } } } = this;
    for (const side of [-1, 1]) {
      const on = Space.off(head, face, [9.1 * side, 0.1, -4.3]);
      const ring = by.hoop({ ...face, on, w: 0.58, d: 0.58, ink: Ink.gold, bones: [Bone.head] }, 4);
      for (const height of [2.7, -0.95]) {
        by.shut(ring, by.corner({ at: Space.plus(on, face.u, height), on, bones: [Bone.head], ink: Ink.gold }));
      }
    }
  }
  // The hair wound low at the nape, with the tie buried inside the hair.
  private knot(): void {
    const { by, to: { j: { head, face } } } = this;
    const rows = [[-7, -5, 3.8], [-10.4, 0, 6.7], [-10.6, 5, 4.6]] as const;
    const rings = rows.map(([back, up, w]) => by.hoop({ ...face, on: Space.off(head, face, [0, back, up]),
      w, d: w * 0.75, ink: Ink.hair, bones: [Bone.head] }, 7));
    this.to.limbs(rings);
    this.close(rings[0]!, [0, -10, 0]);
    this.close(rings[2]!, [0, -10, 0]);
  }
  // A flat end needs a centre inside the volume. The centre of the hoop itself lies in the plane
  // of the end, so the arena cannot tell its outside from its inside when culling back faces.
  private close(ring: number[], inside: V): void {
    const { head, face } = this.to.j;
    for (const n of ring) { this.by.about(n, Space.off(head, face, inside)); }
    this.by.shut(ring);
  }
  private cap(): void {
    const { by, to: { j: { head, face } } } = this;
    const rows = [[0, 6.1, 9.4, 11.2], [0, 8.1, 9.6, 11.1], [2, 11.7, 10, 10], [1, 15, 6, 6]] as const;
    const rings = rows.map(([x, z, w, d]) => by.hoop({ ...face, on: Space.off(head, face, [x, -1, z]),
      w, d, ink: Ink.hood, bones: [Bone.head] }, 8));
    this.to.limbs(rings);
    this.close(rings[3]!, [1, -1, 12]);
    for (const n of rings[0]!) { by.dye(n, Ink.trim); }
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
  private static readonly trimmed: readonly Row[] = [
    [[0, 11.3, -6.9], [3.8, 10.2, -6.2], [7.72, 7.03, -4.2], [8.6, 0.45, -1.5]],
    [[0, 12, -9.7], [4.4, 10.2, -9.5], [8.05, 5.4, -8], [8, 0.3, -6.9]],
    [[0, 10.6, -12.1], [3.3, 9, -11.6], [5.8, 5.1, -9.8], [5.6, 1.1, -8.3]],
    [[0, 3.6, -10.9], [1.9, 3.3, -10.7], [3.1, 2.1, -9.5], [4, 0.6, -8.1]]];
  private static readonly short: readonly Row[] = [
    [[0, 11.1, -6.6], [3.4, 9.7, -6], [6.5, 6.4, -3], [7.9, 0.6, -0.6]],
    [[0, 11.9, -9.8], [3.8, 10, -9.6], [6.8, 5.6, -7.6], [7.4, 0.8, -6]],
    [[0, 9.6, -15.6], [2.6, 8.6, -14], [4.4, 5, -12], [4.8, 2, -10]]];
  private static readonly long: readonly Row[] = [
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
  private shaft(low: number, high: number): void {
    const rings = [this.ring(low, [1.2, 1.2], Ink.wood), this.ring(high, [1.2, 1.2], Ink.wood)];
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
}
