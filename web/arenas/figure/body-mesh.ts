import { Bone } from './bones';
import { HeadMesh } from './head-mesh';
import { Ink } from './inks';
import type { Mesh } from './mesh';
import { Space } from './space';
import { Tailor } from './tailor';

// The body bare, in fewer than five hundred faces with its head: rings of six or eight where the form turns, at the
// shoulder, the elbow, the knee and the calf, as the solids have them (Bare). It is made in parts, so that what is
// worn takes the place of what it hides.
export class BodyMesh {
  static readonly sides = [0, 1] as const;
  constructor(private readonly by: Mesh, private readonly to: Tailor) {
    const { sides } = BodyMesh, cut = { off: 0, ink: Ink.skin };
    by.skin('trunk', () => {
      const { foot, sockets } = to.trunk(cut, 'trunk', 0, Ink.cloth);
      by.shut(foot);
      for (const side of sides) {
        const { above, below } = Tailor.sleeve(side, cut);
        // No sleeve to stand away from the upper arm. One slope from shoulder to elbow suffices.
        to.arm(side, { socket: sockets[side]!, above: [above[0]!, above[2]!], below, of: 'trunk' });
      }
    });
    by.part('hands', () => { for (const side of sides) { this.hand(side); } });
    by.part('legs', () => { for (const side of sides) { to.leg(side, 0, [Ink.cloth, Ink.skin]); } });
    by.part('feet', () => { for (const side of sides) { this.foot(side); } });
    new HeadMesh(by, to);
  }
  // The hand from the wrist: the knuckles, a sloping edge across the fingertips, and a thumb before them.
  private hand(side: 0 | 1): void {
    const { by, to } = this, { elbow, hand, end, front } = to.j.arms[side],
      [fore, palm] = [Bone.fore + side, Bone.hand + side];
    const [wrist] = to.limb([elbow, hand], front, [[1, 2.8, 2.5, 0, [fore, palm, 0.5]]],
      [Tailor.inner(side), 0]) as [number[]];
    const way = Space.unit(Space.from(hand, end)), f = Space.square(front, way), r = Space.cross(way, f);
    const on = Space.plus(hand, way, 4), { skin: ink } = Ink, bones = [palm] as const;
    const tips = [[5, -0.65], [4.8, 1.4], [2.2, 4.6], [-1.6, 3.8]] as const;
    const [thumb, pad, long, short] = tips.map(([before, ahead]) =>
      by.corner({ at: Space.off(on, { r, f, u: way }, [side ? 0.65 : -0.65, before, ahead]), on, bones, ink })) as
        [number, number, number, number];
    const knuckles = by.hoop({ on, r, f, w: 2.3, d: 3.6, push: 0.4, bones, ink }, 6);
    by.tube(wrist, knuckles, [0, 2, 3, 4, 5]);
    by.face(wrist[1]!, wrist[2]!, thumb);
    by.face(knuckles[1]!, knuckles[2]!, pad);
    for (const i of [1, 2]) {
      by.face(wrist[i]!, knuckles[i]!, thumb);
      by.face(thumb, knuckles[i]!, pad);
    }
    for (const [i, k] of knuckles.entries()) { by.face(k, knuckles[(i + 1) % 6]!, i < 3 ? long : short); }
    for (const i of [0, 3]) { by.face(knuckles[i]!, long, short); }
  }
  // The foot: heel, ball and toes about its sole, each below the corner of the ankle's ring it lies nearest to.
  private foot(side: 0 | 1): void {
    const { by, to } = this, { knee, ankle, front, toe } = to.j.legs[side],
      [shin, foot] = [Bone.shin + side, Bone.foot + side];
    const [low] = to.limb([knee, ankle], front, [[0.95, 3.1, 3.4, 0, [shin, foot, 0.4]]],
      [Tailor.inner(side), 0.5]) as [number[]];
    const r = Space.unit(Space.cross(Space.up, toe)), { skin: ink } = Ink;
    const sole = ([[2.8, -4.4], [4, 7], [2.2, 12.4], [-2.2, 12.4], [-4, 7],
      [-2.8, -4.4]] as const).map(([right, far]) =>
      by.corner({ at: Space.plus(Space.plus(Space.plus(ankle, r, right), toe, far), Space.up, -5.6), on: ankle,
      bones: [foot], ink, dark: 0.9 }));
    by.tube([3, 2, 1, 0, 5, 4].map(i => low[i]!), sole);
    by.shut(sole);
  }
}
