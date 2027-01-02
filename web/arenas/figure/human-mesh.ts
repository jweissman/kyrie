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
      ...to.limb([top, knee], front, [[0.57, 4.05, 4.28, -0.68, [thigh], ink],
        [0.87, 5.02, 5.27, 0.12, [thigh, shin, 0.28], ink]], inner),
      ...to.limb([knee, ankle], front, [[0.095, 4.36, 4.64, 0.26, [thigh, shin, 0.81], ink],
        [0.45, 5.55, 5.86, -1.34, [shin], ink]], inner),
    ];
    // The patella sits ahead of the shin. The inside head of the calf hangs lower.
    for (const i of [0, 1, 2, 3, 4, 5]) {
      const kneeCap = by.told(rings[2]![i]!), calf = by.told(rings[3]![i]!);
      if (i === 1) { kneeCap.at = Space.plus(kneeCap.at, front, 0.58); }
      kneeCap.dark = i < 3 ? 0.96 : 0.74;
      if (i === (side ? 5 : 3)) { calf.at = Space.plus(calf.at, Space.up, -0.85); }
    }
    to.limbs(rings);
    for (const n of rings[0]!) { by.about(n, knee); }
    by.shut(rings[0]!);
  }
  // The lower leg above a boot still shows when a long robe is swept back by a stride.
  private stocking(side: 0 | 1): void {
    const { knee, ankle, front } = this.to.j.legs[side], shin = Bone.shin + side;
    this.to.limbs(this.to.limb([knee, ankle], front, [
      [0.012, 4.1, 4.38, -0.12, [shin], Ink.hose], [0.47, 5.54, 5.8, -0.96, [shin], Ink.hose]],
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
    const frame = { r, f, u: Space.up };
    const rings = [1, 0.64].map(k => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) =>
      by.corner({ at: Space.off(on, frame, [x! * k * 2.26, 0.66 + k * 0.57, z! * k * 1.65]),
        on: at, bones, ink: Ink.gold, dark: z! > 0 ? 1.16 : 0.84 })));
    by.tube(rings[0]!, rings[1]!);
    const back = rings[0]!.map(n => by.corner({ ...by.told(n),
      at: Space.plus(by.told(n).at, f, -1.34), dark: 0.42 }));
    by.tube(back, rings[0]!);
    by.face(rings[1]![0]!, rings[1]![3]!,
      by.corner({ at: Space.off(on, frame, [1.52, 1.42, 0]), on: at, bones, ink: Ink.gold }));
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
  // A placket and three pairs of crossed ties.
  private laces(): void {
    const { by, to } = this, bones = [Bone.chest] as const, on = to.j.chest;
    const rows = [[9.48, 87.36, 1.68], [12.96, 79.6, 1.56], [12.12, 77.4, 0.4]] as const;
    const seam = rows.map(([x, z, w]) => [-1, 1].map(side =>
      by.corner({ at: [x, w * side, z], on, bones, ink: Ink.trim, dark: 0.68 })));
    by.sheet(seam[0]!, seam[1]!);
    by.sheet(seam[1]!, seam[2]!);
    for (const z of [85, 83, 81]) {
      for (const way of [-1, 1]) {
        const pair = [-1, 1].map(sign => [-1, 1].map(k => {
          const high = z + sign * way * 0.73 + k * 0.14;
          return by.corner({ at: [13.38 - (high - 79.6) * 0.38 + 0.07 * way, sign * 1.62, high], on,
            bones, ink: Ink.gold, dark: 0.79 });
        }));
        by.sheet(pair[0]!, pair[1]!);
      }
    }
  }
}
