import { Bare } from './bare';
import { Bone, Bones } from './bones';
import { HeadMesh } from './head-mesh';
import { Ink } from './inks';
import type { Arm, Leg } from './joints';
import type { Hoop, Mesh } from './mesh';
import { Space, type V } from './space';

// How thick a limb is at a part of its way, and what it hangs on there.
type Round = readonly [part: number, wide: number, deep: number, push: number, bones: Hoop['bones'], ink?: number];

// The body bare, in fewer than five hundred faces with its head: rings of six or eight where the form turns, at the
// shoulder, the elbow, the knee and the calf, as the solids have them (Bare).
export class BodyMesh {
  private readonly j = Bones.still;
  constructor(private readonly by: Mesh) {
    const collar = this.trunk();
    for (const side of [0, 1] as const) { this.arm(this.j.arms[side], side); this.leg(this.j.legs[side], side); }
    new HeadMesh(by, this.j, collar);
  }
  private trunk(): readonly number[] {
    const { by, j } = this, { hips, chest, neck } = Bone, { skin, cloth } = Ink;
    // The side that an arm hangs by is a little in its shade.
    const side = (way: V): number => 1 - 0.2 * Math.max(0, Math.abs(way[1]) - 0.55) / 0.45;
    const rings = ([[0.35, 10.6, 8.6, -1, [hips]], [1.1, 13.4, 9.4, -1, [hips]], [2.1, 11.4, 7.8, 0.3, [hips, chest, 0.4]],
      [3.95, 13.9, 10.3, 1.2, [chest]], [5.5, 13.4, 7.4, -0.4, [chest]], [6.85, 5.6, 5.6, -0.4, [chest, neck, 0.35]]] as const);
    const hoops = rings.map(([part, w, d, push, bones], i) => {
      const { at, r, f } = Bare.spine(j, part);
      return by.hoop({ on: at, r, f, w, d, push, bones, ink: i < 2 ? cloth : skin, dark: i === 2 || i === 3 ? side : i === 5 ? () => 0.88 : undefined }, 8);
    });
    // Between the two upper rings the sides are left open, and the arms grow from the six corners about each opening.
    for (let i = 1; i < hoops.length; i++) { by.tube(hoops[i - 1]!, hoops[i]!, i === 4 ? [0, 3, 4, 7] : []); }
    const [, , , low, high] = hoops as [number[], number[], number[], number[], number[]];
    this.sockets = [[high[4]!, high[3]!, low[3]!, low[4]!, low[5]!, high[5]!], [low[0]!, low[1]!, high[1]!, high[0]!, high[7]!, low[7]!]];
    return hoops.at(-1)!;
  }
  // The corners of the trunk that each arm grows from, in the order of its own rings.
  private sockets: readonly (readonly number[])[] = [];
  // inner: the way to the body, which is the darker side of it.
  private limb([from, to]: readonly [V, V], front: V, rounds: readonly Round[], [inner, start]: readonly [V, number]): [number[], number[]] {
    const u = Space.unit(Space.from(from, to)), f = Space.square(front, u), r = Space.cross(u, f);
    const dark = (way: V): number => 1 - 0.24 * Math.max(0, Space.dot(way, inner));
    return rounds.map(([part, w, d, push, bones, ink = Ink.skin]) =>
      this.by.hoop({ on: Space.between(from, to, part), r, f, w, d, push, bones, ink, dark }, 6, start)) as [number[], number[]];
  }
  private arm({ shoulder, elbow, hand, end, front }: Arm, side: 0 | 1): void {
    const { by } = this, [upper, fore, palm] = [Bone.upper + side, Bone.fore + side, Bone.hand + side], { skin: ink } = Ink;
    const inner: readonly [V, number] = [[0, side ? -1 : 1, 0], 0], socket = this.sockets[side]!;
    // Whatever is higher on the chest goes the further with the arm.
    for (const [n, corner] of socket.entries()) { by.hang(corner, [Bone.chest, upper, [[0.4, 0.3, 0.12, 0.2, 0.12, 0.3], [0.2, 0.12, 0.3, 0.4, 0.3, 0.12]][side]![n]!]); }
    const [cap, bent] = this.limb([shoulder, elbow], front, [[0.16, 6, 6.6, 0, [Bone.chest, upper, 0.85]], [1, 4.3, 4.4, 0, [upper, fore, 0.5]]], inner);
    const [full, wrist] = this.limb([elbow, hand], front, [[0.3, 5, 4.8, 0, [fore]], [1, 2.8, 2.5, 0, [fore, palm, 0.5]]], inner);
    by.tube(socket, cap);
    by.tube(cap, bent);
    by.tube(bent, full);
    by.tube(full, wrist);
    // The hand: the knuckles, the fingers shut by a point, and a thumb before them.
    const way = Space.unit(Space.from(hand, end)), f = Space.square(front, way), r = Space.cross(way, f), on = Space.plus(hand, way, 4);
    const put = (ahead: number, before: number): number => by.corner({ at: Space.plus(Space.plus(on, way, ahead), f, before), on, bones: [palm], ink });
    const knuckles = by.hoop({ on, r, f, w: 2.4, d: 3.8, push: 0.4, bones: [palm], ink }, 6), thumb = put(0.8, 6);
    by.tube(wrist, knuckles);
    by.shut(knuckles, put(4.4, 0.6));
    by.face(wrist[1]!, knuckles[1]!, thumb);
    by.face(wrist[0]!, knuckles[0]!, thumb);
    by.face(wrist[0]!, wrist[1]!, thumb);
  }
  private leg({ top, knee, ankle, front, toe }: Leg, side: 0 | 1): void {
    const { by } = this, [thigh, shin, foot] = [Bone.thigh + side, Bone.shin + side, Bone.foot + side], { cloth, skin: ink } = Ink;
    const inner: readonly [V, number] = [[0, side ? -1 : 1, 0], 0.5], bend: Round = [1, 4.9, 5.2, 0.4, [thigh, shin, 0.5]];
    const [high, hem] = this.limb([top, knee], front, [[0, 7.8, 8.6, 0, [Bone.hips, thigh, 0.7], cloth], [0.85, 6, 6.3, 0.2, [thigh, shin, 0.1], cloth]], inner);
    const [bare, bent] = this.limb([top, knee], front, [[0.85, 5.3, 5.6, 0.3, [thigh, shin, 0.1]], bend], inner);
    const [calf, low] = this.limb([knee, ankle], front, [[0.3, 5.5, 5.9, -1, [shin]], [0.95, 3.1, 3.4, 0, [shin, foot, 0.4]]], inner);
    by.tube(high, hem);
    by.tube(bare, bent);
    by.tube(bent, calf);
    by.tube(calf, low);
    // The foot: heel, ball and toes about its sole, each below the corner of the ankle's ring it lies nearest to.
    const r = Space.unit(Space.cross(Space.up, toe));
    const sole = ([[2.8, -4.4], [4, 7], [2.2, 12.4], [-2.2, 12.4], [-4, 7], [-2.8, -4.4]] as const).map(([right, far]) =>
      by.corner({ at: Space.plus(Space.plus(Space.plus(ankle, r, right), toe, far), Space.up, -5.6), on: ankle, bones: [foot], ink, dark: 0.9 }));
    by.tube([3, 2, 1, 0, 5, 4].map(i => low[i]!), sole);
    by.shut(sole);
  }
}
