import { Bare } from './bare';
import { Bone } from './bones';
import { Ink, Looks, Trait } from './inks';
import type { Joints } from './joints';
import type { Corner, Mesh } from './mesh';
import { Space, type V } from './space';
import type { Tailor } from './tailor';

// A half of a thing that has two sides alike: its corners by name, to the right of the middle, before it, and up; and
// its faces by those names. A corner in the middle is the same for both.
interface Half { readonly corners: Readonly<Record<string, V>>; readonly faces: readonly string[] }

// The head, where somebody is looked at first and so where the faces go: to the brow, the eyes, the nose, the cheek
// and the jaw, the ears, and the line of the hair.
export class HeadMesh {
  private static readonly face: Half = { corners: {
    hair0: [0, 7.3, 9.3], hair1: [4.7, 5.2, 8.9], temple: [7.6, 1.8, 5.5],
    fore0: [0, 9.5, 5.6], fore1: [4.9, 7.9, 5.3], brow0: [0, 9.8, 3.1], brow1: [3.3, 9.3, 3.8], brow2: [6.3, 6.7, 3.1],
    bridge: [0, 9.5, 1.2], in: [1.7, 8.5, 1], out: [5.3, 7, 0.9], over: [3.4, 8.6, 2.1], under: [3.5, 8.3, 0],
    tip: [0, 11.7, -2.2], wing: [1.9, 9.4, -3], base: [0, 9.9, -3.7], cheek: [6, 7, -1.7], hollow: [5.2, 6.1, -5],
    corner: [2.6, 8.7, -5.6], lip0: [0, 10.1, -4.9], lip1: [0, 9.8, -6.4], chin: [0, 9.6, -9.1],
      chin1: [2.7, 8.3, -9.2], jaw: [6.1, 2.4, -6.6],
    throat: [0, 4, -10], ear0: [7.8, -0.8, 2.2], ear1: [7.3, -0.8, -3.3], nape: [5.6, -3.5, -6],
    behind: [6.4, -6.2, 0] },
  faces: ['hair0 hair1 fore1', 'hair0 fore1 fore0', 'hair1 temple fore1', 'fore0 fore1 brow1', 'fore0 brow1 brow0',
    'fore1 brow2 brow1',
    'fore1 temple brow2', 'brow0 brow1 in', 'brow0 in bridge', 'brow1 over in', 'brow1 brow2 over', 'brow2 out over',
    'bridge in wing', 'bridge wing tip',
    'wing base tip', 'in under wing', 'under cheek wing', 'under out cheek', 'out brow2 cheek', 'brow2 temple cheek',
    'temple ear0 cheek',
    'ear0 ear1 cheek', 'ear1 jaw cheek', 'cheek jaw hollow', 'wing cheek hollow', 'wing hollow corner',
    'wing corner base', 'base corner lip0',
    'lip1 corner chin1', 'lip1 chin1 chin', 'hollow jaw chin1', 'hollow chin1 corner', 'chin chin1 throat',
    'chin1 jaw throat', 'ear1 nape jaw', 'ear0 behind ear1', 'ear1 behind nape'] };
  private static readonly eyes: Half = { corners: HeadMesh.face.corners, faces: ['in over under', 'over out under'] };
  // What the eye looks with, a hair before the white of it.
  private static readonly irises: Half = { corners: { over: [3.0, 8.85, 1.93], rim: [3.95, 8.6, 1.78],
    out: [4.1, 8.28, 0.83],
    under: [3.4, 8.55, 0.35], in: [2.6, 8.76, 0.87] }, faces: ['in over under', 'over rim under', 'rim out under'] };
  private static readonly brows: Half = { corners: { brow0: [1.25, 9.94, 3.04], brow1: [3.55, 9.55, 4.12],
    brow2: [6.2, 7.02, 2.85] }, faces: ['brow0 brow1 brow2'] };
  private static readonly lips: Half = { corners: HeadMesh.face.corners, faces: ['lip0 corner lip1'] };
  private static readonly ears: Half = { corners: { root: [7.9, 0.9, 1.5], ear: [8.7, 0, 2.5], back: [9.2, -1.6, 1.4],
    lobe: [7.7, 0.6, -2.6] }, faces: ['root ear back', 'root back lobe'] };
  // Short hair: the crown, and round it from the brow to the nape.
  private static readonly hair: Half = { corners: {
    top: [0, -1, 12.35], a0: [0, 6.4, 11.4],
      a1: [4.9, 3.9, 11.1], a2: [6.3, -1.6, 10.7], a3: [4.4, -6.7, 10], a4: [0, -8.6, 9.8],
    b0: [0, 8.6, 8], b1: [5.5, 6.4, 7.2], b2: [8.1, 2.6, 4.5], b3: [9, -3.8, 4], b4: [5.8, -9.2, 3.2],
      b5: [0, -10.8, 3],
    c2: [8, 1.3, 1], c3: [8, -3.6, -2.2], c4: [5.2, -7.6, -5.8], c5: [0, -8.9, -6.2] },
  faces: ['top a0 a1', 'top a1 a2', 'top a2 a3', 'top a3 a4', 'a0 b0 b1', 'a0 b1 a1', 'a1 b1 b2', 'a1 b2 a2', 'a2 b2 b3', 'a2 b3 a3', 'a3 b3 b4',
    'a3 b4 a4', 'a4 b4 b5', 'b2 c2 c3', 'b2 c3 b3', 'b3 c3 c4', 'b3 c4 b4', 'b4 c4 c5', 'b4 c5 b5'] };
  // What is darker for lying in or under something.
  private static readonly shade: Readonly<Record<string, number>> = { in: 0.72, over: 0.7, under: 0.86, throat: 0.6,
    base: 0.72, jaw: 0.88,
    nape: 0.7, behind: 0.7, chin1: 0.92, hollow: 0.94 };
  // Which numbers of a face move a corner, and how far each goes at 1.
  private static readonly traits: Readonly<Record<string, readonly (readonly [number,
    V])[]>> = { brow0: [[Trait.brow, [0, 0.1, 0.9]], [Trait.slope, [0, 0, -0.6]]],
    brow1: [[Trait.brow, [0, 0.1, 1]], [Trait.slope, [0, 0, -0.25]]],
    brow2: [[Trait.brow, [0, 0, 0.8]], [Trait.slope, [0, 0, 1]]],
    over: [[Trait.eyes, [0, 0.1, 0.55]], [Trait.slope, [0, 0, 0.2]]], out: [[Trait.slope, [0, 0, 0.4]]],
    under: [[Trait.eyes, [0, 0, -0.35]]],
    jaw: [[Trait.jaw, [1, 0, -0.5]]], hollow: [[Trait.jaw, [0.8, 0, 0]], [Trait.cheeks, [0.9, 0.5, 0]]],
    chin1: [[Trait.jaw, [0.8, 0, 0]], [Trait.chin, [0, 1, -0.5]]],
    chin: [[Trait.chin, [0, 1.2, -0.7]]], tip: [[Trait.nose, [0, 1.3, -0.8]]], wing: [[Trait.nose, [0, 0, -0.5]]],
    base: [[Trait.nose, [0, 0.3, -0.5]]],
    bridge: [[Trait.nose, [0, 0.4, 0]]], cheek: [[Trait.cheeks, [0.5, 0.5, 0.3]]],
    ear: [[Trait.ears, [0.9, -2.4, 3.6]]] };
  private readonly j: Joints;
  constructor(private readonly by: Mesh, to: Tailor) {
    const { face, eyes, irises, lips, ears, hair } = HeadMesh;
    this.j = to.j;
    by.part('head', () => {
      this.neck();
      this.half(face, Ink.skin); this.half(eyes, Ink.white); this.half(irises, Ink.eye); this.half(lips, Ink.lip);
      by.apart(); this.half(HeadMesh.brows, Ink.hair);
      by.apart(); this.half(ears, Ink.skin);
    });
    by.part('hair', () => { this.half(hair, Ink.hair); }, true);
  }
  // From the ring that the trunk ends in, whatever is worn there.
  private neck(): void {
    const { by, j, j: { head, face } } = this, { at, r, f } = Bare.spine(j, 6.85), ink = Ink.skin;
    by.tube(by.hoop({ on: at, r, f, w: 5.6, d: 5.6, push: -0.4, bones: [Bone.chest, Bone.neck, 0.35], ink,
      dark: 0.88 }, 8),
      by.hoop({ r, f, ink, on: Space.plus(head, face.u, -5), w: 4.9, d: 5.1, push: 0.3,
      bones: [Bone.neck, Bone.head, 0.7],
        dark: 0.62 }, 8));
  }
  // A swept fringe, fuller at the temples and cut just below the jaw.
  private static readonly bob: Readonly<Record<string, V>> = {
    b0: [0.5, -1.8, -0.5], b1: [0.9, 0.4, -1.6], b2: [1, 1.1, -0.7], b3: [-0.8, 1.3, 0],
    c2: [1.8, 1.2, -9.6], c3: [-1.1, 1.6, -8.5], c4: [-2.1, 1.2, -5.3], c5: [-2, 0, -6],
  };
  private traits(name: string, ink: number, side: number): Corner['traits'] {
    const { face: { r, f, u } } = this.j, bob = HeadMesh.bob[name];
    if (ink === Ink.hair && bob) { return [[Looks.build, [bob[0], bob[1] * side, bob[2]]]]; }
    const own = HeadMesh.traits[name];
    return own?.map(([n, [right, before, up]]) => [n, Space.plus(Space.plus(Space.plus([0, 0, 0], r, right * side), f,
      before), u, up)]);
  }
  private half({ corners, faces }: Half, ink: number): void {
    const { by } = this, made: Record<string, number> = {};
    for (const side of [1, -1]) {
      for (const told of faces) {
        by.face(...told.split(' ').map(name => made[corners[name]![0] ? `${name} ${side}` : name]
          ??= this.put([name, corners[name]!], side, ink)) as [number, number, number]);
      }
    }
  }
  // A tenth larger than life, to be read when it is small.
  private put([name, [right, before, up]]: readonly [string, V], side: number, ink: number): number {
    const { head, face } = this.j;
    return this.by.corner({ at: Space.off(head, face, [right * 1.09 * side, before * 1.09, up * 1.09]), on: head,
      bones: [Bone.head], ink, dark: HeadMesh.shade[name], traits: this.traits(name, ink, side) });
  }
}
