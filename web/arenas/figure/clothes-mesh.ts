import { Bare } from './bare';
import { Bone } from './bones';
import { BodyMesh } from './body-mesh';
import { Cloths } from './cloths';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space, type V } from './space';
import { Tailor } from './tailor';

// What is worn, as meshes on the same joints, each a part of its own that is put on or left off.
export class ClothesMesh {
  private readonly to: Tailor;
  constructor(private readonly by: Mesh) {
    this.to = new Tailor(by);
    by.part('robe', () => { this.robe(); }, true);
    by.part('tunic', () => { this.tunic(); }, true);
    by.part('hose', () => { for (const side of BodyMesh.sides) { this.to.leg(side, 0.5, [Ink.hose, Ink.hose]); } });
    by.part('belt', () => { this.belt(); });
    by.part('shafts', () => { for (const side of BodyMesh.sides) { this.shaft(side); } });
    by.part('shoes', () => { for (const side of BodyMesh.sides) { this.shoe(side); } });
    by.part('cloak', () => { this.cloak(); }, true);
    by.part('hat', () => { this.hat(); }, true);
    by.part('staff', () => { this.staff(); });
  }
  // To the floor, with sleeves that widen to the hand and hang from it.
  private robe(): void {
    const { by, to } = this, { sockets } = to.trunk({ off: 1.2, ink: Ink.cloth }, 2);
    for (const side of BodyMesh.sides) {
      const [above] = Tailor.sleeve(side, { off: 1.1, ink: Ink.cloth }), fore = Bone.fore + side;
      to.arm(side, sockets[side]!, above, [[0.86, 5.4, 8.6, -4.2, [fore], Ink.cloth]]);
      const { elbow, hand, front } = to.j.arms[side];
      const [over, hem] = to.limb([elbow, hand], front, [[0.86, 5.4, 8.6, -4.2, [fore], Ink.trim],
        [1.02, 5.9, 9.8, -5.2, [fore], Ink.trim]], [Tailor.inner(side), 0]) as [number[], number[]];
      by.tube(over, hem);
    }
    to.skirt(Ink.cloth, [[0, 4.4], [1, 5], [2, 6.5]], Ink.trim);
  }
  // To the knee, with sleeves to the wrist.
  private tunic(): void {
    const { to } = this, cut = { off: 0.9, ink: Ink.cloth }, { sockets } = to.trunk(cut, 2);
    for (const side of BodyMesh.sides) { to.arm(side, sockets[side]!, ...Tailor.sleeve(side, cut)); }
    to.skirt(Ink.cloth, [[0, 5], [3, 5.6]], Ink.trim);
  }
  private belt(): void {
    const { by, to: { j } } = this, { at, r, f } = Bare.spine(j, 2.05), bones = [Bone.hips, Bone.chest, 0.35] as const;
    const ring = (up: number, more: number): number[] =>
      by.hoop({ on: Space.plus(at, Space.up, up), r, f, w: 12.4 + more, d: 9 + more, push: 0.3, bones,
      ink: Ink.belt }, 10);
    by.tube(ring(-1.6, 1.2), ring(1.6, 1.1));
  }
  // The shaft of a boot, which a long skirt leaves nothing to be seen of; and the shoe below it.
  private shaft(side: 0 | 1): void {
    const { by, to } = this, { knee, ankle, front } = to.j.legs[side],
      [shin, foot] = [Bone.shin + side, Bone.foot + side];
    const { shoe: ink } = Ink, [top, low] = to.limb([knee, ankle], front, [[0.42, 6.4, 6.7, -1, [shin], ink],
      [0.95, 3.9, 4.2, 0, [shin, foot, 0.4], ink]], [Tailor.inner(side), 0.5]) as [number[], number[]];
    by.tube(top, low);
  }
  private shoe(side: 0 | 1): void {
    const { by, to } = this, { knee, ankle, front, toe } = to.j.legs[side],
      [shin, foot] = [Bone.shin + side, Bone.foot + side];
    const { shoe: ink } = Ink, [low] = to.limb([knee, ankle], front, [[0.95, 3.9, 4.2, 0, [shin, foot, 0.4], ink]],
      [Tailor.inner(side), 0.5]) as [number[]];
    const r = Space.unit(Space.cross(Space.up, toe));
    const sole = ([[3.5, -5.2], [4.8, 7], [2.7, 13.6], [-2.7, 13.6], [-4.8, 7],
      [-3.5, -5.2]] as const).map(([right, far]) =>
      by.corner({ at: Space.plus(Space.plus(Space.plus(ankle, r, right), toe, far), Space.up, -5.8), on: ankle,
      bones: [foot],
        ink, dark: 0.85 }));
    by.tube([3, 2, 1, 0, 5, 4].map(i => low[i]!), sole);
    by.shut(sole);
  }
  // From the shoulders nearly to the floor, open before: seven corners across, and five rows down.
  private cloak(): void {
    const { by, to: { j } } = this, { chest, high } = j, across = 7;
    const row = (on: V, [wide, deep, turn]: readonly [number, number, number],
      bones: readonly [number, number?, number?], fold: number): number[] =>
      Array.from({ length: across }, (_, i) => {
        // From the left shoulder round behind to the right.
        const t = (i / (across - 1) * 2 - 1) * turn, out = i % 2 ? 1 - fold : 1 + fold * 0.4;
        return by.corner({ at: Space.plus(on, [-Math.cos(t) * deep * out, Math.sin(t) * wide * out, 0]), on, bones,
          ink: Ink.cloak, dark: i % 2 ? 0.84 : 1 });
      });
    const low = (n: number): V => [Cloths.ring(j, n * 2).ahead - 3, 0, Cloths.cloak[n]!],
      top = Space.plus(chest, high.u, 12);
    const rows = [row(top, [7.4, 7, 2.5], [Bone.chest, Bone.neck, 0.3], 0),
      row(Space.plus(chest, high.u, 8.6), [22.5, 11.5, 2.05], [Bone.chest], 0.02),
      row(Space.plus(chest, high.u, -6), [25.5, 14, 1.5], [Bone.chest], 0.05),
      row(low(0), [24, 17, 1.5], [Bone.cloak], 0.1), row(low(1), [26, 22, 1.35], [Bone.cloak + 1], 0.16)];
    for (let i = 1; i < rows.length; i++) {
      for (let k = 1; k < across; k++) {
        const [a, b] = [rows[i - 1]!, rows[i]!];
        by.face(a[k - 1]!, b[k - 1]!, a[k]!);
        by.face(a[k]!, b[k - 1]!, b[k]!);
      }
    }
  }
  // A wide brim and a soft peak that has fallen back.
  private hat(): void {
    // Worn a little back, so that there is a face under it.
    const { by, to: { j: { head, face } } } = this, n = 10, { r } = face,
      tips = (way: V): V => Space.turn(way, r, -0.3);
    const f = tips(face.f), u = tips(face.u), own = { r, f, bones: [Bone.head] as const, ink: Ink.hat };
    const ring = (up: number, back: number, [w, d]: readonly [number, number], dark = 1): number[] =>
      by.hoop({ ...own, on: Space.plus(Space.plus(head, u, up), f, -back), w, d, dark: () => dark }, n);
    const band = [8, 0, [10.2, 11.8]] as const, cone = ring(16, 2, [7.4, 8.2]);
    by.tube(ring(6.6, 0, [17.5, 18.5]), ring(...band, 0.8));
    by.tube(ring(...band), cone);
    by.shut(cone, by.corner({ at: Space.plus(Space.plus(head, u, 28), f, -11), on: Space.plus(head, u, 20),
      bones: [Bone.head],
      ink: Ink.hat }));
  }
  // As tall as they are, held by its middle, with a knot of wood at its head.
  private staff(): void {
    const { by, to: { j } } = this, { hand, end } = j.arms[1], on = Space.between(hand, end, 0.55),
      bones = [Bone.right] as const;
    const ring = (up: number, w: number): number[] =>
      by.hoop({ on: Space.plus(on, Space.up, up), r: [0, 1, 0], f: [1, 0, 0], w, d: w, bones, ink: Ink.wood }, 5);
    const rings = [ring(-58, 1.1), ring(52, 1.5), ring(58, 3.2), ring(64, 2)] as const;
    for (let i = 1; i < rings.length; i++) { by.tube(rings[i - 1]!, rings[i]!); }
    by.shut(rings[3]);
  }
}
