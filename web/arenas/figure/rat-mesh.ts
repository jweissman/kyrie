import { Ink } from './inks';
import type { Hung, Mesh } from './mesh';
import type { V } from './space';

// The bones of a rat, which lie in the same rows as a person's do (Bones), by numbers of their own: its haunches, its
// shoulders, its head, the lengths of its tail, and its legs, the two behind first and the left of each first.
export const RatBone = { rump: 0, fore: 1, head: 3, tail: 4, leg: 8 } as const;

// A rat in as few faces as tell one: a long low body that narrows to its snout, two ears, two eyes, four short legs and
// a tail. It is made facing east, in hundredths of a square, and dyed as hair, with what is bare of fur as skin.
export class RatMesh {
  static readonly parts: readonly string[] = ['rat', 'rat-ears'];
  // Along it, from behind: how far on, how high its middle is, how wide and how deep it is there, and its bones.
  private static readonly body: readonly (readonly [number, number, number, number, Hung['bones']])[] = [
    [-21, 6.5, 4, 3.6, [RatBone.rump]], [-15, 8, 8.5, 7.4, [RatBone.rump]], [-7, 8.8, 10, 8.6, [RatBone.rump]],
    [1, 8.4, 8.8, 7.8, [RatBone.rump, RatBone.fore, 0.5]], [8, 7.8, 7, 6.6, [RatBone.fore]],
    [13, 8, 5, 5, [RatBone.fore, RatBone.head, 0.5]], [18, 8, 5.6, 5, [RatBone.head]],
    [23, 7, 3.6, 3.2, [RatBone.head]], [27, 6.2, 1.6, 1.5, [RatBone.head]]];
  private static readonly tail: readonly (readonly [number, number, number])[] = [[-20, 6, 2.4], [-28, 4, 2],
    [-36, 2.8, 1.6], [-44, 2.2, 1.2]];
  // Where each leg leaves the body.
  static readonly legs: readonly V[] = [[-12, -7, 5.5], [-12, 7, 5.5], [8, -5, 5], [8, 5, 5]];
  constructor(private readonly mesh: Mesh) {
    mesh.part('rat', () => {
      this.trunk();
      this.tailed();
      for (const [i, at] of RatMesh.legs.entries()) { this.leg(at, RatBone.leg + i); }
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
  private leg([x, y, z]: V, bone: number): void {
    const { mesh } = this, round = { r: [1, 0, 0], f: [0, 1, 0], bones: [bone] } as const;
    mesh.apart();
    const foot = mesh.hoop({ ...round, on: [x + 0.5, y * 1.1, 1.2], w: 1.5, d: 1.2, ink: Ink.skin }, 3);
    mesh.tube(mesh.hoop({ ...round, on: [x, y, z], w: 2.6, d: 2.1, ink: Ink.hair }, 3), foot);
    mesh.shut(foot, mesh.corner({ at: [x + 5, y * 1.15, 0.6], on: [x + 1, y * 1.1, 1.4], bones: [bone],
      ink: Ink.skin }));
  }
  private eye(side: number): void {
    const bones = [RatBone.head] as const, on: V = [20, side * 2, 8.5];
    const [a, b, c, d] = ([[19.6, 4.6, 9.9], [21.6, 4.3, 9.4], [20.4, 4, 11.1], [20.5, 5.4, 10.4]] as const)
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
