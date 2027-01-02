import { Bone, Bones } from './bones';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space, type V } from './space';
import type { Tailor } from './tailor';

// What is held, told at rest as standing upright in the hand that has it; a pose then says which way it stands
// (Stances).
export class ArmsMesh {
  private readonly hand: V;
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    this.hand = Bones.grip(to.j.arms[1]);
    by.part('staff', () => { this.staff(); });
    by.part('club', () => { this.club(); });
    by.part('sword', () => { this.sword(); });
    by.part('shield', () => { this.shield(); });
    by.part('great shield', () => { this.great(); });
  }
  private at(up: number): V { return Space.plus(this.hand, Space.up, up); }
  private ring([up, w, d = w]: readonly [number, number, number?], ink: number, n: number): number[] {
    return this.by.hoop({ on: this.at(up), r: [0, 1, 0], f: [1, 0, 0], w, d, bones: [Bone.right], ink }, n);
  }
  private point(up: number, on: number, ink: number): number {
    return this.by.corner({ at: this.at(up), on: this.at(on), bones: [Bone.right], ink });
  }
  // As tall as they are, held by its middle, with a knot of wood at its head.
  private staff(): void {
    const { by, to } = this;
    const rings = ([[-Bones.shaft, 1.1], [52, 1.5], [58, 3.2], [64, 2]] as const).map(r => this.ring(r, Ink.wood, 5));
    to.limbs(rings);
    by.shut(rings[3]!);
  }
  // A length of ash, thicker to its end.
  private club(): void {
    const rings = ([[-6, 1.2], [6, 1.3], [24, 2.7], [31, 2.3]] as const).map(r => this.ring(r, Ink.wood, 5));
    this.to.limbs(rings);
    this.by.shut(rings[3]!);
    this.by.shut(rings[0]!);
  }
  private bar(y: number, w: number, z: number, shade: number): number[] {
    return [-w, w].map(x => this.by.corner({ at: Space.plus(this.at(z), [x, y, 0]), on: this.at(4.26),
      ink: Ink.gold, bones: [Bone.right], dark: shade }));
  }
  // A straight blade with two edges, its guard across, and a faceted pommel.
  private sword(): void {
    const { by, to } = this, { steel, gold, leather } = Ink;
    const blade = [this.ring([4, 2.1, 0.7], steel, 4), this.ring([38, 1.6, 0.5], steel, 4)];
    to.limbs(blade);
    by.shut(blade[1]!, this.point(45, 40, steel));
    // A raised centre and two blunt tips. The top and underside of the bar
    // both need an outward normal when seen along the blade.
    const [a, b] = this.bar(0, 1.46, 3.48, 0.76), [c, d] = this.bar(0, 1.35, 5.42, 1.14);
    for (const y of [-6.62, 6.62]) {
      const [e, f] = this.bar(y, 0.86, 4.15, 0.78);
      const g = by.corner({ at: Space.plus(this.at(5.16), [0, y, 0]), on: this.at(4.26),
        ink: gold, bones: [Bone.right] });
      by.sheet([a!, b!], [e!, f!]);
      by.sheet([e!, g], [a!, c!]);
      by.sheet([f!, g], [b!, d!]);
      by.face(g, c!, d!);
      by.face(e!, f!, g);
    }
    const end = this.ring([-5.4, 1.7], gold, 4);
    by.tube(this.ring([-4.62, 0.97], leather, 3), this.ring([3.48, 0.97], leather, 3));
    by.shut(end, this.point(-3.8, -5.4, gold));
    by.shut(end, this.point(-7, -5.4, gold));
  }
  // A round shield on the outer side of the left fore-arm: wood and hide, with iron at its rim and its boss.
  private shield(): void {
    const { elbow, hand, front, way } = this.to.j.arms[0], out = Space.cross(way, front);
    this.round({ on: Space.plus(Space.between(elbow, hand, 0.55), out, 5), out, r: front, f: way }, Bone.fore,
      { wide: 16.5, deep: 1, field: Ink.shield, iron: Ink.steel });
  }
  // A larger and a deeper one, which the left hand has by a grip at its middle: it stands as that says (Pose.left).
  private great(): void {
    const { hand, end } = this.to.j.arms[0];
    this.round({ on: Space.plus(Space.between(hand, end, 0.55), [1, 0, 0], 3), out: [1, 0, 0], r: [0, 1, 0],
      f: Space.up }, Bone.left, { wide: 26, deep: 2.8, field: Ink.hood, iron: Ink.gold });
  }
  private round({ on, out, r, f }: Record<'on' | 'out' | 'r' | 'f', V>, bone: number,
    { wide, deep, field, iron }: Record<'wide' | 'deep' | 'field' | 'iron', number>): void {
    const { by, to } = this, { wood } = Ink, large = wide / 16.5, rim = wide - 1.9 * large, boss = 4.6 * large;
    const top = 2 + 1.6 * deep, rings = ([[0.4, wide, iron], [1.6, wide, iron], [2, rim, iron], [2, rim, field],
      [top, boss, field], [top + 0.4, boss, iron], [0.4, wide, wood]] as const).map(([off, w, ink]) =>
      by.hoop({ on: Space.plus(on, out, off), r, f, w, d: w, bones: [bone], ink }, 12));
    to.limbs(rings.slice(0, 3));
    by.tube(rings[3]!, rings[4]!);
    by.shut(rings[5]!, by.corner({ at: Space.plus(on, out, top + 3 * large), on, bones: [bone], ink: iron }));
    for (const n of rings[6]!) { by.about(n, Space.plus(on, out, 6)); }
    by.shut(rings[6]!);
  }
}
