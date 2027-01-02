import { Bare } from './bare';
import { BodyMesh } from './body-mesh';
import { Bone } from './bones';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space } from './space';
import { Tailor, type Trunk } from './tailor';

// What is worn of cloth and leather, as meshes on the same joints, each a part of its own that is put on or left off;
// and the shoulders of each apart, which a cloak hides.
export class ClothesMesh {
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    const cut = to.fitted ? 'fitted ' : '';
    by.skin(cut + 'robe', () => { this.robe(cut + 'robe'); }, true);
    by.skin(cut + 'tunic', () => { this.tunic(cut + 'tunic'); }, true);
    by.skin(cut + 'mail', () => { this.coat(Ink.mail, cut + 'mail'); }, true);
    by.skin(cut + 'jerkin', () => { this.coat(Ink.leather, cut + 'jerkin'); }, true);
    if (to.fitted) {
      by.skin('lining', () => to.lining(false), true);
      by.skin('gown', () => to.lining(true), true);
      return;
    }
    by.part('hose', () => { for (const side of BodyMesh.sides) { to.leg(side, 0.5, [Ink.hose, Ink.hose]); } });
    by.part('belt', () => { this.belt(0); });
    by.part('girdle', () => { this.belt(1.9); });
    by.part('shafts', () => { for (const side of BodyMesh.sides) { this.shaft(side); } });
    by.part('shoes', () => { for (const side of BodyMesh.sides) { this.shoe(side); } });
  }
  // To the floor, with sleeves that widen to the hand and hang from it.
  private robe(of: string): void {
    const { by, to } = this, { cloth, trim } = Ink,
      { sockets } = to.trunk({ off: 1.2, ink: cloth }, of, 2);
    for (const side of BodyMesh.sides) {
      const { above } = Tailor.sleeve(side, { off: 1.1, ink: cloth }, to.fitted), fore = Bone.fore + side;
      to.arm(side, { socket: sockets[side]!, above, of,
        below: [[0.4, 5.9, 6.6, -1.4, [fore], cloth], [0.86, 5.4, 8.6, -4.2, [fore], cloth]] });
      const { elbow, hand, front } = to.j.arms[side];
      const [over, hem] = to.limb([elbow, hand], front, [[0.86, 5.4, 8.6, -4.2, [fore], trim],
        [1.02, 5.9, 9.8, -5.2, [fore], trim]], [Tailor.inner(side), 0]) as [number[], number[]];
      by.tube(over, hem);
    }
    to.skirt(cloth, [0, 1, 2], trim);
  }
  // To over the knee, with sleeves to the wrist.
  private tunic(of: string): void {
    const { by, to } = this, cut = { off: 0.9, ink: Ink.cloth };
    let sockets: Trunk['sockets'] = [];
    by.within(Tailor.mid(of), () => { ({ sockets } = to.trunk(cut, of, 2)); });
    for (const side of BodyMesh.sides) {
      to.arm(side, { socket: sockets[side]!, ...Tailor.sleeve(side, cut, to.fitted), of });
    }
    to.skirt(Ink.cloth, [0, 3], Ink.trim, of);
  }
  // A coat of mail or of leather over a tunic: to the middle of the thigh, and mail to the elbow too.
  private coat(ink: number, of: string): void {
    const { to } = this, { sockets } = to.trunk({ off: 2.3, ink }, of, 2);
    for (const side of BodyMesh.sides) {
      const { above } = Tailor.sleeve(side, { off: 2.2, ink }, to.fitted);
      const upper = Bone.upper + side, joint = Bone.joint + side;
      const edge = to.arm(side, { socket: sockets[side]!, of, above: ink === Ink.mail ? above
        : [above[0]!, to.fitted ? [0.38, 6.44, 6.9, 0, [joint, upper, 0.51], ink]
          : [0.3, 7.6, 8, 0, [joint, upper, 0.25], ink]],
        below: ink === Ink.mail ? [[0.16, 6.6, 6.6, 0, [Bone.fore + side], ink]] : [] });
      if (to.fitted) { this.lining(side, edge, ink === Ink.mail); }
    }
    to.skirt(ink, [4]);
  }
  // Turn from the rim of the armour to the shirt. A second complete sleeve would
  // cut through the cap as the arm lifts. The mail already reaches past the elbow.
  private lining(side: 0 | 1, edge: number[], long: boolean): void {
    const { by, to } = this, { shoulder, elbow, hand, front } = to.j.arms[side];
    const { above, below } = Tailor.sleeve(side, { off: 0.9, ink: Ink.cloth }, true);
    const inner = [Tailor.inner(side), 0] as const;
    by.apart();
    const top = edge.map(n => by.corner({ ...by.told(n), ink: Ink.cloth, dark: 0.48 }));
    const upper = long ? [] : to.limb([shoulder, elbow], front, above.slice(1), inner);
    to.limbs([top, ...upper, ...to.limb([elbow, hand], front, [below[0]!,
      [1.03, 4.58, 4.42, 0, [Bone.fore + side, Bone.hand + side, 0.6], Ink.cloth]], inner)]);
  }
  private belt(more: number): void {
    const { by, to: { j } } = this, { at, r, f } = Bare.spine(j, 2.05);
    const own = { r, f, push: 0.3, bones: [Bone.hips, Bone.chest, 0.35] as const, ink: Ink.belt };
    by.tube(by.hoop({ ...own, on: Space.plus(at, Space.up, -1.6), w: 13.6 + more, d: 10.2 + more }, 10),
      by.hoop({ ...own, on: Space.plus(at, Space.up, 1.6), w: 13.5 + more, d: 10.1 + more }, 10));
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
    const way = { r: Space.unit(Space.cross(Space.up, toe)), f: toe, u: Space.up };
    const sole = ([[3.5, -5.2], [4.8, 7], [2.7, 13.6], [-2.7, 13.6], [-4.8, 7],
      [-3.5, -5.2]] as const).map(([right, far]) =>
      by.corner({ at: Space.off(ankle, way, [right, far, -5.8]), on: ankle, bones: [foot], ink, dark: 0.85 }));
    by.tube([3, 2, 1, 0, 5, 4].map(i => low[i]!), sole);
    by.shut(sole);
  }
}
