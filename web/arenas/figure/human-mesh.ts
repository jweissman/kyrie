import { Bare } from './bare';
import { Bone } from './bones';
import { Grip } from './grip';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space, type V } from './space';
import { Tailor } from './tailor';

// The more closely cut parts of a human figure. The wrists and ankles meet the same rings as the plain body.
export class HumanMesh {
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    for (const side of [0, 1] as const) {
      const hand = side ? 'right' : 'left';
      by.skin(hand + ' fingers', () => this.hand(side, false));
      if (side === 0) { by.skin('left grip', () => this.hand(side, true)); }
    }
    by.skin('right grip', () => { new Grip(by); });
    by.part('stockings', () => { this.stocking(0); this.stocking(1); });
    by.part('breeches', () => { this.breeches(0); this.breeches(1); });
    by.part('boots', () => { this.boot(0); this.boot(1); });
    by.part('cuffs', () => { this.cuff(0); this.cuff(1); });
    by.part('laces', () => this.laces());
    by.part('clasp', () => this.buckle(0));
    by.part('buckle', () => this.buckle(1.9));
    by.part('collar', () => this.collar(1));
    by.part('gorget', () => this.collar(2.3));
  }
  // The knuckles form a shallow arch. Behind the shield the fingers close together.
  private hand(side: 0 | 1, held: boolean): void {
    const { by, to } = this, { elbow, hand, front, way } = to.j.arms[side];
    const palm = Bone.hand + side, bones = [palm] as const, ink = Ink.skin, sign = side ? 1 : -1;
    const [wrist] = to.limb([elbow, hand], front, [[1, 2.8, 2.5, 0, [Bone.fore + side, palm, 0.5]]],
      [Tailor.inner(side), 0]);
    const f = Space.square(front, way), r = Space.cross(way, f), frame = { r, f, u: way };
    const on = Space.plus(hand, way, 3.5);
    const palmEnd = by.hoop({ on, r, f, w: held ? 2.52 : 1.96, d: 3.12, push: 0.14, bones, ink }, 6);
    by.tube(wrist!, palmEnd, [0, 2, 3, 4, 5]);
    const base = [wrist![1]!, wrist![2]!, palmEnd[2]!, palmEnd[1]!];
    const joint = [[1, 0], [-1, 0], [-1, 1], [1, 1]].map(([x, z]) =>
      by.corner({ at: Space.off(hand, frame, [x! * 1.12 + sign * 1.02, 4.82 - z! * 1.45, 2.88 + 1.37 * z!]),
        on, bones, ink }));
    by.tube(base, joint);
    if (held) {
      by.shut(joint);
      const curled = by.hoop({ on: Space.off(hand, frame, [sign * 0.86, 0, 6.36]),
        r, f, w: 1.76, d: 2.92, bones, ink }, 6);
      by.tube(palmEnd, curled);
      for (const n of curled) { by.about(n, on); }
      by.shut(curled);
      return;
    }
    const thumb = [[1, 0], [-1, 0], [-1, 1], [1, 1]].map(([x, z]) =>
      by.corner({ at: Space.off(hand, frame, [x! * 0.7 + sign * 2.03, 4.95 - z! * 1.43, 5.54 + 0.38 * z!]),
        on, bones, ink }));
    by.tube(joint, thumb);
    by.shut(thumb);
    // Two long edges across the palm, five points to each. Neighbouring fingers share one web.
    const rows = [1, -1].map(x => [3.38, 1.7, 0, -1.63, -3.03].map((y, i) => {
      const high = 1 - (y / 3.4) ** 2, u = 4.85 + high * 0.61;
      const spread = x * (1.13 + 0.46 * high) + sign * 0.16;
      return by.corner({ at: Space.off(hand, frame, [spread, y, u]), on, bones, ink,
        dark: i === 0 || i === 4 ? 0.96 : 0.84 });
    }));
    const [a, b] = rows as [number[], number[]];
    this.web(palmEnd, a, b);
    for (let i = 0; i < 4; i++) {
      const root = [a[i]!, b[i]!, b[i + 1]!, a[i + 1]!];
      const y = [2.56, 0.87, -0.86, -2.37][i]!, x = sign * (0.54 + i * 0.24);
      const length = [9.04, 9.46, 8.82, 7.78][i]!;
      const tip = Space.off(hand, frame, [x, y * 1.01, length]);
      const end = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([dx, dy]) =>
        by.corner({ at: Space.off(tip, frame, [dx! * 0.83, dy! * (i === 3 ? 0.5 : 0.61),
          -dx! * sign * 0.14]), on: Space.between(on, tip, 0.61), bones, ink,
        dark: dy! > 0 ? 0.98 : 0.82 }));
      by.tube(root, end);
      by.shut(end);
    }
  }
  private web(p: number[], a: number[], b: number[]): void {
    const { by } = this;
    for (const [i, line] of [a, b].entries()) {
      const near = p[i + 1]!, mid = p[i * 3]!, far = p[5 - i]!;
      by.face(near, line[0]!, line[1]!);
      by.face(near, line[1]!, mid);
      by.face(mid, line[1]!, line[2]!);
      by.face(mid, line[2]!, line[3]!);
      by.face(mid, line[3]!, far);
      by.face(far, line[3]!, line[4]!);
    }
    by.sheet([p[1]!, p[2]!], [a[0]!, b[0]!]);
    by.sheet([p[5]!, p[4]!], [a[4]!, b[4]!]);
  }
  // Under a tunic and tucked into boots. The cloth above mid-thigh is entirely covered, even at a run.
  private breeches(side: 0 | 1): void {
    const { by, to } = this, { top, knee, ankle, front } = to.j.legs[side];
    const thigh = Bone.thigh + side, shin = Bone.shin + side, ink = Ink.hose;
    const inner = [Tailor.inner(side), 0.5] as const;
    const rings = [
      ...to.limb([top, knee], front, [[0.57, 3.45, 3.6, -0.78, [thigh], ink],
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
    // A low ridge over the instep breaks the slope between the shaft and the toe.
    const instep = shape.map(([x, y]) => by.corner({ at: Space.off(ankle, frame,
      [x * 0.93, y * (y > 0 ? 0.66 : 0.93), y > 10 ? -1.55 : 0.08]), on: ankle, bones, ink, dark: 0.94 }));
    const sole = shape.map(([x, y]) => by.corner({ at: Space.off(ankle, frame, [1.04 * x, 1.04 * y, -5.95]),
      on: ankle, bones, ink, dark: 0.52 }));
    by.tube([3, 2, 1, 0, 5, 4].map(i => low![i]!), instep);
    by.tube(instep, upper);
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
    // The loose end slips under the belt, just to one side. A glint of brass at its tip.
    const end = [[-3.4, 10.86, 0.9], [-3.7, 11.12, -2.3], [-5.1, 11.9, -7.9], [-5.3, 12, -8.8]] as const;
    const strap = end.map(([x, y, z], i) => [-1, 1].map(sign =>
      by.corner({ at: Space.off(at, { r, f, u: Space.up }, [x + sign * 1.12, y + more, z + 0.2 * sign]),
        on: at, bones: i < 2 ? bones : [Bone.hips, Bone.skirt, 0.24], ink: Ink.belt, dark: i === 1 ? 0.68 : 1 })));
    by.sheet(strap[0]!, strap[1]!);
    by.sheet(strap[1]!, strap[2]!);
    by.sheet(strap[2]!, strap[3]!);
    by.face(strap[3]![0]!, strap[3]![1]!, by.corner({
      at: Space.off(at, { r, f, u: Space.up }, [-5.42, 12 + more, -9.8]),
      on: at, bones: [Bone.hips, Bone.skirt, 0.24], ink: Ink.gold }));
  }
  // The opening sits on the front seam, sharing the bend at the top of the chest.
  private laces(): void {
    const { by, to } = this, bones = [Bone.chest] as const, on = to.j.chest;
    const rows = [[10.3, 86.6, 1.52], [12.68, 80, 1.2], [12.43, 78.2, 0.41]] as const;
    const seam = rows.map(([x, z, w]) => [-1, 1].map(side =>
      by.corner({ at: [x, w * side, z], on, bones, ink: Ink.trim, dark: 0.69 })));
    by.sheet(seam[0]!, seam[1]!);
    by.sheet(seam[1]!, seam[2]!);
    for (const [i, z] of [85, 83.4, 81.8].entries()) {
      const pair = [-1, 1].map(sign => [-1, 1].map(k => {
        const high = z + sign * (i % 2 ? -0.43 : 0.43) + k * 0.24;
        return by.corner({ at: [12.96 - (high - 80) * 0.35, sign * 1.42, high], on,
          bones, ink: Ink.belt, dark: 1.16 });
      }));
      by.sheet(pair[0]!, pair[1]!);
    }
  }
  private collar(off: number): void {
    const { by, to } = this, { at, r, f } = Bare.spine(to.j, 6.85);
    const bones = [Bone.chest, Bone.neck, 0.35] as const, ink = off > 2 ? Ink.steel : Ink.trim;
    const high = by.hoop({ on: Space.plus(at, Space.up, 0.4), r, f, w: 5.96 + off * 0.7,
      d: 5.96 + off * 0.7, push: -0.4, bones, ink }, 8);
    const low = high.map((n, i) => {
      const { at: p } = by.told(n), forward = i === 2;
      const edge = Space.plus(at, Space.from(at, p), forward ? 1.65 : i > 4 ? 1.21 : 1.38);
      const dip = forward ? -5.86 : i === 1 || i === 3 ? -2.06 : -1.64;
      return by.corner({ at: Space.plus(edge, Space.up, dip), on: at, bones, ink, dark: 0.84 });
    });
    by.tube(low, high);
    // Fold the raw edge under. This also closes the gap between the facing and the shoulder in profile.
    const edge = low.map(n => {
      const p = by.told(n).at;
      return by.corner({ on: at, at: Space.plus(Space.between(p, at, 0.15), Space.up, -1.07),
        bones, ink, dark: 0.46 });
    });
    by.tube(edge, low);
  }
}
