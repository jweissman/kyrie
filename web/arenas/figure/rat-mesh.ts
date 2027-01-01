import { Ink } from './inks';
import type { Hung, Mesh } from './mesh';
import { Space, type V } from './space';

// The bones of a rat, which lie in the same rows as a person's do (Bones), by numbers of their own: its haunches, its
// shoulders, its head, the lengths of its tail, and the two lengths of each of its legs, the two behind first and the
// left of each first.
export const RatBone = { rump: 0, fore: 1, head: 3, tail: 4, leg: 8 } as const;

// A rat in as few faces as tell one: a long low body that narrows to its snout, two ears, two eyes, four short legs and
// a tail. It is made facing east, in hundredths of a square, and dyed as hair, with what is bare of fur as skin.
export class RatMesh {
  static readonly parts: readonly string[] = ['rat', 'rat-ears'];
  // Along it, from behind: how far on, how high its middle is, how wide and how deep it is there, and its bones.
  static readonly body: readonly (readonly [number, number, number, number, Hung['bones']])[] = [
    [-21, 6.5, 4, 3.6, [RatBone.rump]], [-15, 8, 8.5, 7.4, [RatBone.rump]], [-7, 8.8, 10, 8.6, [RatBone.rump]],
    [1, 8.4, 8.8, 7.8, [RatBone.rump, RatBone.fore, 0.5]], [8, 7.8, 7, 6.6, [RatBone.fore]],
    [13, 8, 5, 5, [RatBone.fore, RatBone.head, 0.5]], [18, 8, 5.6, 5, [RatBone.head]],
    [23, 7, 3.6, 3.2, [RatBone.head]], [27, 6.2, 1.6, 1.5, [RatBone.head]]];
  static readonly tail: readonly (readonly [number, number, number])[] = [[-20, 6, 2.4], [-28, 4, 2],
    [-36, 2.8, 1.6], [-44, 2.2, 1.2]];
  // Each leg: where it leaves the body, its knee, or its elbow, and its foot.
  static readonly legs: readonly (readonly [V, V, V])[] = ([[-12, -7], [-12, 7], [9, -5], [9, 5]] as const)
    .map(([x, y]) => x < 0 ? [[x, y * 0.6, 6.5], [x + 6, y * 0.95, 5], [x - 0.5, y * 1.14, 0.9]]
      : [[x, y * 0.6, 6.5], [x - 4, y * 0.95, 4.6], [x + 1, y * 1.1, 0.9]]);
  constructor(private readonly mesh: Mesh) {
    mesh.part('rat', () => {
      this.trunk();
      this.tailed();
      for (const [i, at] of RatMesh.legs.entries()) { this.leg(at, RatBone.leg + i * 2); }
      for (const side of [-1, 1]) { this.eye(side); }
    });
    mesh.part('rat-ears', () => { for (const side of [-1, 1]) { this.ear(side); } }, true);
  }
  private trunk(): void {
    const { mesh } = this, rings = RatMesh.body.map(([x, z, w, d, bones]) => mesh.hoop({ on: [x, 0, z], r: [0, 1, 0],
      f: [0, 0, 1], w, d, ink: Ink.hair, bones, inner: [[0, 0, -1], 0.45] }, 7, 0.25));
    for (let i = 1; i < rings.length; i++) { mesh.tube(rings[i - 1]!, rings[i]!); }
    mesh.shut(rings[0]!);
    mesh.shut(rings.at(-1)!, mesh.corner({ at: [28.8, 0, 6], on: [24, 0, 6.5], bones: [RatBone.head], ink: Ink.skin }));
  }
  private tailed(): void {
    const { mesh } = this, { tail } = RatMesh, last = RatBone.tail + tail.length - 1;
    mesh.apart();
    const rings = tail.map(([x, z, w], i) => mesh.hoop({ on: [x, 0, z], r: [0, 1, 0], f: [0, 0, 1], w, d: w,
      ink: Ink.skin, bones: i ? [RatBone.tail + i - 1, RatBone.tail + i, 0.5] : [RatBone.rump] }, 3, 0.25));
    for (let i = 1; i < rings.length; i++) { mesh.tube(rings[i - 1]!, rings[i]!); }
    mesh.shut(rings.at(-1)!, mesh.corner({ at: [-52, 0, 2], on: [-46, 0, 2.1], bones: [last], ink: Ink.skin }));
  }
  private static across(a: V, b: V): V { return Space.unit([a[2] - b[2], 0, b[0] - a[0]]); }
  // Of two lengths, the upper of them mostly within its haunch.
  private leg([top, knee, [x, y, z]]: readonly [V, V, V], bone: number): void {
    const { mesh } = this, behind = top[0] < 0, low = [bone + 1] as const;
    // Each ring lies across the way that the leg goes there.
    const one = RatMesh.across(top, knee), two = RatMesh.across(knee, [x, y, z]);
    const bent = Space.unit(Space.between(one, two, 0.5)), r: V = [0, 1, 0];
    mesh.apart();
    const rings = [mesh.hoop({ on: top, r, f: one, w: 2, d: behind ? 4 : 2.8, ink: Ink.hair, bones: [bone] }, 4),
      mesh.hoop({ on: knee, r, f: bent, w: 1.7, d: behind ? 2.7 : 2, ink: Ink.hair, bones: [bone, bone + 1, 0.5] }, 4),
      mesh.hoop({ on: [x, y, z + 0.5], r, f: two, w: 1.1, d: 1.2, ink: Ink.skin, bones: low }, 4)] as const;
    mesh.tube(rings[0], rings[1]);
    mesh.tube(rings[1], rings[2]);
    mesh.shut(rings[2], mesh.corner({ at: [x + 4.2, y * 1.05, 0.5], on: [x + 1, y, z + 0.5], bones: low,
      ink: Ink.skin }));
  }
  private eye(side: number): void {
    const bones = [RatBone.head] as const, on: V = [20, side * 2, 8.5];
    const [a, b, c, d] = ([[19.6, 4, 9.6], [21.6, 3.6, 9.1], [20.4, 3.4, 10.7], [20.5, 4.6, 10.1]] as const)
      .map(([x, y, z]) => this.mesh.apart().corner({ at: [x, side * y, z], on, bones, ink: Ink.eye })) as
      [number, number, number, number];
    for (const face of [[a, b, d], [b, c, d], [c, a, d]] as const) { this.mesh.face(...face); }
  }
  private ear(side: number): void {
    this.mesh.apart();
    const [root, ...rim] = ([[14, 3.4, 11.4], [13.2, 2, 14.4], [12.6, 3.8, 16.2], [12.6, 6.2, 15.6], [13, 7, 13.2],
      [13.8, 5.4, 11.4]] as const).map(([x, y, z], i) => this.mesh.corner({ at: [x, side * y, z],
      on: [9, side * 3, 11], bones: [RatBone.head], ink: Ink.skin, dark: i ? 1 : 0.7 }));
    for (let i = 1; i < rim.length; i++) { this.mesh.face(root!, rim[i - 1]!, rim[i]!); }
  }
}
