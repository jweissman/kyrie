import { Bare } from './bare';
import { Bone } from './bones';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space, type V } from './space';
import { Tailor } from './tailor';

// The more closely cut parts of a human figure. The wrists and ankles meet the same rings as the plain body.
export class HumanMesh {
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    for (const side of [0, 1] as const) {
      const hand = side ? 'right' : 'left';
      by.part(hand + ' fingers', () => this.hand(side, false));
      by.part(hand + ' grip', () => this.hand(side, true));
    }
    by.part('stockings', () => { this.stocking(0); this.stocking(1); });
    by.part('breeches', () => { this.breeches(0); this.breeches(1); });
    by.part('boots', () => { this.boot(0); this.boot(1); });
    by.part('cuffs', () => { this.cuff(0); this.cuff(1); });
    by.part('clasp', () => this.buckle(0));
    by.part('buckle', () => this.buckle(1.9));
    by.part('collar', () => this.collar(1));
    by.part('gorget', () => this.collar(2.3));
  }
  // The index finger leads. The other fingers turn back into the palm, farther round a haft.
  private hand(side: 0 | 1, held: boolean): void {
    const { by, to } = this, { elbow, hand, front, way } = to.j.arms[side];
    const palm = Bone.hand + side, bones = [palm] as const, ink = Ink.skin, sign = side ? 1 : -1;
    const [wrist] = to.limb([elbow, hand], front, [[1, 2.8, 2.5, 0, [Bone.fore + side, palm, 0.5]]],
      [Tailor.inner(side), 0]);
    const f = Space.square(front, way), r = Space.cross(way, f), frame = { r, f, u: way };
    const on = Space.plus(hand, way, 4.6);
    const knuckles = by.hoop({ on, r, f, w: held ? 2.65 : 1.86, d: 3.44, push: 0.24, bones, ink }, 6);
    by.tube(wrist!, knuckles);
    const reach = held ? 6.45 : 8.85, bend = sign * (held ? 1.72 : 0.87);
    const tips = [[1.23, 0, -0.36], [0.98, 2.96, -0.59], [-0.98, 2.96, -0.59],
      [-1.23, 0, -0.36], [-0.87, -2.29, -1.4], [0.87, -2.29, -1.4]] as const;
    const edge = tips.map(([x, y, z]) => by.corner({ at: Space.off(hand, frame, [x + bend, y, reach + z]),
      on, bones, ink, dark: y < 0 ? 0.83 : 0.94 }));
    by.tube(knuckles, edge);
    // A break between the index and the other fingers, with a shaded web.
    const web = [1, -1].map(x => by.corner({ at: Space.off(hand, frame, [x * 0.74 + bend, 1.47, reach - 1.06]),
      on, bones, ink, dark: 0.66 }));
    by.face(edge[0]!, edge[1]!, web[0]!);
    by.face(edge[2]!, edge[3]!, web[1]!);
    by.shut([web[0]!, edge[1]!, edge[2]!, web[1]!]);
    by.shut([edge[0]!, web[0]!, web[1]!, edge[3]!, edge[4]!, edge[5]!]);
    // A separate thumb with a broad root beside the wrist. The tip opposes the fingers.
    by.apart();
    const thumb = [[0.36, 2.2, 1.44, 1.48], [held ? 2.28 : 1.87, 4.05, 4.49, 0.89]] as const;
    const [base, joint] = thumb.map(([x, y, z, w]) =>
      by.hoop({ on: Space.off(hand, frame, [x * sign, y, z]), r, f: way, w, d: w * 1.14, bones, ink }, 4));
    by.tube(base!, joint!);
    for (const n of joint!) { by.about(n, on); }
    by.shut(joint!);
  }
  // Under a tunic and tucked into boots. The cloth above mid-thigh is entirely covered, even at a run.
  private breeches(side: 0 | 1): void {
    const { by, to } = this, { top, knee, ankle, front } = to.j.legs[side];
    const thigh = Bone.thigh + side, shin = Bone.shin + side, ink = Ink.hose;
    const inner = [Tailor.inner(side), 0.5] as const;
    const rings = [
      ...to.limb([top, knee], front, [[0.45, 3.95, 4.05, -0.6, [thigh], ink],
        [0.92, 4.7, 4.84, -0.26, [thigh, shin, 0.28], ink]], inner),
      ...to.limb([knee, ankle], front, [[0.12, 4.86, 4.97, 0, [thigh, shin, 0.81], ink],
        [0.47, 5.64, 5.8, -0.97, [shin], ink]], inner),
    ];
    to.limbs(rings);
    for (const n of rings[0]!) { by.about(n, knee); }
    by.shut(rings[0]!);
  }
  // The lower leg above a boot still shows when a long robe is swept back by a stride.
  private stocking(side: 0 | 1): void {
    const { knee, ankle, front } = this.to.j.legs[side], shin = Bone.shin + side;
    this.to.limbs(this.to.limb([knee, ankle], front, [
      [0.23, 3.4, 3.8, -0.45, [shin], Ink.hose], [0.47, 5.54, 5.8, -0.96, [shin], Ink.hose]],
    [Tailor.inner(side), 0.5]));
  }
  private boot(side: 0 | 1): void {
    const { by, to } = this, { knee, ankle, front, toe } = to.j.legs[side];
    const foot = Bone.foot + side, bones = [foot] as const, ink = Ink.shoe;
    const [low] = to.limb([knee, ankle], front, [[0.95, 3.9, 4.2, 0, [Bone.shin + side, foot, 0.4], ink]],
      [Tailor.inner(side), 0.5]);
    const frame = { r: Space.unit(Space.cross(Space.up, toe)), f: toe, u: Space.up };
    const shape: V[] = [[3.6, -5, -3.74], [4.67, 6.7, -2.05], [3.12, 11.78, -2.85],
      [-3.12, 11.78, -2.85], [-4.67, 6.7, -2.05], [-3.6, -5, -3.74]];
    const upper = shape.map(off => by.corner({ at: Space.off(ankle, frame, off), on: ankle, bones, ink }));
    const sole = shape.map(([x, y]) => by.corner({ at: Space.off(ankle, frame, [1.04 * x, 1.04 * y, -5.95]),
      on: ankle, bones, ink, dark: 0.52 }));
    by.tube([3, 2, 1, 0, 5, 4].map(i => low![i]!), upper);
    by.tube(upper, sole);
    by.shut(sole);
  }
  private cuff(side: 0 | 1): void {
    const { elbow, hand, front } = this.to.j.arms[side], fore = Bone.fore + side;
    this.to.limbs(this.to.limb([elbow, hand], front, [
      [0.79, 4.72, 4.53, 0, [fore, Bone.hand + side, 0.34], Ink.trim],
      [1.01, 3.92, 3.7, 0, [fore, Bone.hand + side, 0.5], Ink.trim]], [Tailor.inner(side), 0]));
  }
  // The fastening projects just past the belt. Both follow the same bend at the waist.
  private buckle(more: number): void {
    const { by, to } = this, { at, r, f } = Bare.spine(to.j, 2.05);
    const bones = [Bone.hips, Bone.chest, 0.35] as const, on = Space.plus(at, f, 10 + more);
    const rings = [0.34, 1.6].map(d => by.hoop({ on: Space.plus(on, f, d), r, f: Space.up, w: 2.1, d: 1.65,
      bones, ink: Ink.gold }, 4, 0.5));
    to.limbs(rings);
    for (const n of rings[1]!) { by.about(n, on); }
    by.shut(rings[1]!);
  }
  private collar(off: number): void {
    const { by, to } = this, { at, r, f } = Bare.spine(to.j, 6.85);
    const bones = [Bone.chest, Bone.neck, 0.35] as const, ink = off > 2 ? Ink.steel : Ink.trim;
    const high = by.hoop({ on: Space.plus(at, Space.up, 0.7), r, f, w: 5.96 + off * 0.7,
      d: 5.96 + off * 0.7, push: -0.4, bones, ink }, 8);
    const low = high.map((n, i) => {
      const { at: p } = by.told(n), forward = i === 2;
      const edge = Space.plus(at, Space.from(at, p), forward ? 1.64 : 1.42);
      return by.corner({ at: Space.plus(edge, Space.up, forward ? -6 : -1.76), on: at, bones, ink, dark: 0.83 });
    });
    by.tube(low, high);
  }
}
