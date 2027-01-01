import type { Arm, Joints, Leg } from './joints';
import type { Lofts, Ring, Thick } from './lofts';
import type { Ink } from './solids';
import { Space, type Turned, type V } from './space';

// The body itself, on its joints: the trunk, the head, the arms and the legs, in what is worn next to the skin.
export class Bare {
  static readonly inks = { skin: { rgb: [205, 158, 122], of: 1 }, linen: { rgb: [122, 112, 98], of: 2 },
    hair: { rgb: [74, 49, 34], of: 3 }, eye: { rgb: [44, 32, 27], of: 4 },
      ear: { rgb: [188, 138, 106], of: 1 } } as const;
  private static readonly trunk: readonly Thick[] = [[0, 9.5, 8, -1], [1, 13.4, 9.4, -1], [2, 11.4, 7.8, 0.3],
    [3, 13.6, 9.2, 0.9],
    [4, 16, 10.4, 1.2], [5, 16.4, 8.4, 0], [6, 11, 6.6, -0.8], [7, 5.8, 5.4, -0.3]];
  constructor(private readonly by: Lofts, private readonly j: Joints) {
    this.body();
    this.head();
    for (const arm of j.arms) { this.arm(arm); }
    for (const leg of j.legs) { this.leg(leg); }
  }
  // A place on the spine, from the seat, 0, to the foot of the neck, 7; and how the body is turned there.
  static spine({ hips, waist, chest, neck, low, high }: Joints, at: number): { at: V; r: V; f: V } {
    const all = [Space.plus(hips, low.u, -7), hips, waist, Space.between(waist, chest, 0.55), chest,
      Space.plus(chest, high.u, 7),
      Space.plus(chest, high.u, 10.5), Space.between(chest, neck, 0.95)], i = Math.min(all.length - 2, Math.floor(at));
    const part = Math.min(1, Math.max(0, (at - 0.5) / 3));
    return { at: Space.between(all[i]!, all[i + 1]!, at - i), r: Space.unit(Space.between(low.r, high.r, part)),
      f: Space.unit(Space.between(low.f, high.f, part)) };
  }
  private body(): void {
    const { j, by } = this, { skin, linen } = Bare.inks;
    by.skin(by.smooth(Bare.trunk).map(([at, w, d, push]): Ring => {
      const full = at > 2 && at < 6 ? j.breath * 0.5 : 0;
      return { ...Bare.spine(j, at), w: w + full, d: d + full, push, square: 0.86 };
    }), along => along < 0.24 ? linen : skin);
    by.limb(skin, [Space.plus(j.neck, j.high.u, -6), Space.plus(j.head, j.face.u, -5)], j.face.f,
      [[0, 6.6], [0.3, 5], [0.7, 4.7], [1, 4.8]]);
  }
  // By heights from the middle of the head: how wide, how deep, and how far before its middle.
  private rings(all: readonly (readonly [number, number, number, number])[]): Ring[] {
    const { head, face: { u, r, f } } = this.j;
    return this.by.smooth(all).map(([z, w, d, push]) => ({ at: Space.plus(head, u, z), r, f, w, d, push }));
  }
  private head(): void {
    const { by, j: { face, head } } = this, { skin, hair, eye, ear } = Bare.inks;
    by.skin(this.rings([[-9.6, 2.4, 2, 4], [-8.2, 4.6, 4.2, 2.8], [-5, 6.6, 7.2, 1.2], [-1, 7.9, 9.2, 0],
      [4, 8.1, 9.8, -0.4],
      [8.5, 6.8, 8.4, -0.6], [11.2, 3.6, 4.6, -0.6], [12, 0.2, 0.2, -0.6]]), skin);
    by.skin(this.rings([[1.6, 0.6, 0.6, 8.8], [-1, 1.1, 1.3, 9.2], [-2.9, 1.6, 1.8, 9.2], [-3.7, 0.8, 0.8, 8.4]]),
      skin);
    for (const side of [-1, 1]) {
      by.ball(eye, this.put(head, face, [side * 3.4, 8.5, 0.5]), face, [1.05, 0.9, 0.7]);
      by.ball(ear, this.put(head, face, [side * 8, 0, -1]), face, [1.1, 2, 2.8]);
    }
    // Short hair, higher at the brow than behind, the nape left bare.
    by.skin(this.rings([[-4.6, 5.8, 4.4, -5], [-1, 7.7, 6.8, -3.8], [3, 8.7, 8.7, -2.1], [6.5, 8.5, 9.8, -0.9],
      [9.6, 6.8, 8.4, -0.7],
      [12, 3.8, 4.8, -0.7], [13, 0.2, 0.2, -0.7]]), hair);
  }
  private put(at: V, { r, f, u }: Turned, [right, before, up]: V): V {
    return Space.plus(Space.plus(Space.plus(at, r, right), f, before), u, up);
  }
  // From the root of the neck over the shoulder and down, one solid, so that the shoulder is no ball set on a chest.
  private arm({ root, shoulder, elbow, hand, end, front }: Arm): void {
    const { by, j: { high } } = this, { skin } = Bare.inks;
    const cap = Space.plus(shoulder, high.u, -0.6);
    by.limb(skin, [root, cap, elbow], front, [[0, 4.2, 5], [0.28, 5, 6], [0.5, 5.6, 6.4], [0.66, 5.9, 6.3, 0.2],
      [0.82, 5, 5.5, 0.4], [1, 4.1, 4.1]]);
    by.limb(skin, [elbow, hand], front, [[0, 4.1, 4.2], [0.25, 4.9, 4.7], [0.65, 3.8, 3.5], [1, 2.8, 2.5]]);
    by.limb(skin, [Space.between(hand, end, -0.15), end], front,
      [[0, 2.7, 2.6], [0.4, 2.5, 3.9, 0.3], [0.8, 2.2, 3.5, 0.5], [1, 1.3, 2, 0.5]]);
    by.ball(skin, Space.plus(Space.between(hand, end, 0.45), front, 3.6), high, [1.4, 1.5, 2]);
  }
  private leg({ top, knee, ankle, front, toe }: Leg): void {
    const { by } = this, { skin, linen } = Bare.inks, cloth = (along: number): Ink => along < 0.76 ? linen : skin;
    by.limb(cloth, [top, knee], front, [[0, 7.7, 8.4], [0.3, 7.5, 8.3, 0.4], [0.7, 6, 6.4, 0.2], [1, 4.9, 5.1]]);
    by.limb(skin, [Space.plus(knee, Space.unit(Space.from(ankle, knee)), 3), knee, ankle], front,
      [[0, 4.3, 4.3], [0.2, 4.9, 5.2, 0.5],
      [0.5, 4.8, 4.9, 0.2], [0.64, 5.5, 5.9, -1], [0.8, 4.3, 4.6, -0.7], [1, 3, 3.3]]);
    const r = Space.unit(Space.cross(Space.up, toe)), f = Space.unit(Space.cross(toe, r));
    by.skin(by.smooth([[-4.6, 1.8, 1.8, -3.2], [-3, 3.1, 3.2, -2.4], [0, 3.5, 4.4, -1.6], [4, 3.8, 3.1, -2.8],
      [8.5, 4.5, 2.2, -3.8],
      [11.5, 3.7, 1.6, -4.4], [13, 1.6, 0.9, -5]]).map(([far, w, d, push]) =>
      ({ at: Space.plus(ankle, toe, far), r, f, w, d, push })), skin);
  }
}
