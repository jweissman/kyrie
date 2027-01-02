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
  private static readonly skull = [
    'hair0 hair1 fore1', 'hair0 fore1 fore0', 'hair1 temple fore1', 'fore0 fore1 brow1', 'fore0 brow1 brow0',
    'fore1 brow2 brow1', 'fore1 temple brow2', 'brow0 brow1 in', 'brow0 in bridge', 'out brow2 cheek',
    'brow2 temple cheek', 'temple ear0 cheek', 'ear0 ear1 cheek', 'ear1 jaw cheek', 'cheek jaw hollow',
    'wing cheek hollow', 'wing hollow corner', 'wing corner base', 'lip1 chin1 chin', 'hollow jaw chin1',
    'hollow chin1 corner', 'chin chin1 throat', 'chin1 jaw throat', 'ear1 nape jaw', 'ear0 behind ear1',
    'ear1 behind nape'];
  private static readonly face: Half = { corners: {
    hair0: [0, 7.3, 9.3], hair1: [4.7, 5.2, 8.9], temple: [7.6, 1.8, 5.5],
    fore0: [0, 9.5, 5.6], fore1: [4.9, 7.9, 5.3], brow0: [0, 9.8, 3.1], brow1: [3.3, 9.3, 3.8], brow2: [6.3, 6.7, 3.1],
    bridge: [0, 9.5, 1.2], in: [1.7, 8.5, 1], out: [5.3, 7, 0.9], over: [3.4, 8.6, 2.1], under: [3.5, 8.3, 0],
    tip: [0, 11.7, -2.2], wing: [1.9, 9.4, -3], base: [0, 9.9, -3.7], cheek: [6, 7, -1.7], hollow: [5.2, 6.1, -5],
    corner: [2.6, 8.7, -5.6], lip0: [0, 10.1, -4.9], lip1: [0, 9.8, -6.4], chin: [0, 9.6, -9.1],
      chin1: [2.7, 8.3, -9.2], jaw: [6.1, 2.4, -6.6],
    throat: [0, 4, -10], ear0: [7.8, -0.8, 2.2], ear1: [7.3, -0.8, -3.3], nape: [5.6, -3.5, -6],
    behind: [6.4, -6.2, 0] },
  faces: [...HeadMesh.skull, 'brow1 over in', 'brow1 brow2 over', 'brow2 out over', 'bridge in wing', 'bridge wing tip',
    'wing base tip', 'in under wing', 'under cheek wing', 'under out cheek', 'base corner lip0', 'lip1 corner chin1'] };
  private static readonly eyes: Half = { corners: HeadMesh.face.corners, faces: ['in over under', 'over out under'] };
  // What the eye looks with, a hair before the white of it.
  private static readonly irises: Half = { corners: { over: [3.0, 8.85, 1.93], rim: [3.95, 8.6, 1.78],
    out: [4.1, 8.28, 0.83],
    under: [3.4, 8.55, 0.35], in: [2.6, 8.76, 0.87] }, faces: ['in over under', 'over rim under', 'rim out under'] };
  private static readonly brows: Half = { corners: { brow0: [1.05, 10.07, 3.17], brow1: [3.56, 9.57, 4.12],
    brow2: [6.1, 7.36, 2.87] }, faces: ['brow0 brow1 brow2'] };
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
  faces: ['top a0 a1', 'top a1 a2', 'top a2 a3', 'top a3 a4', 'a0 b0 b1', 'a0 b1 a1', 'a1 b1 b2', 'a1 b2 a2',
    'a2 b2 b3', 'a2 b3 a3', 'a3 b3 b4',
    'a3 b4 a4', 'a4 b4 b5', 'b2 c2 c3', 'b2 c3 b3', 'b3 c3 c4', 'b3 c4 b4', 'b4 c4 c5', 'b4 c5 b5'] };
  // A second cut for close portraits. The eye, lid and socket share an eight-sided rim. The upper and lower
  // lips meet at a recessed seam. Both cuts use the same measurements and bones.
  private static readonly planes: Readonly<Record<string, V>> = {
    ...HeadMesh.face.corners,
    in: [1.65, 8.62, 0.95], innerTop: [2.42, 8.77, 1.61], over: [3.36, 8.65, 1.89],
    outerTop: [4.43, 8.12, 1.68], out: [5.34, 7.2, 1.08], outerLow: [4.46, 7.97, 0.54],
    under: [3.4, 8.43, 0.26], innerLow: [2.39, 8.69, 0.47],
    lip0: [0, 10.12, -5.03], bow: [0.8, 10.09, -4.81], line: [0, 10.23, -5.55], crease: [1.5, 9.81, -5.53],
    low: [0, 10.21, -5.71], fold: [1.5, 9.79, -5.65], lower: [1.42, 9.64, -6.22], lip1: [0, 9.94, -6.41],
    ridge: [0, 10.79, -0.74], flare: [1.12, 10.93, -2.58], ala: [1.72, 9.84, -2.1],
  };
  private static readonly portrait: Half = { corners: HeadMesh.planes, faces: [
    ...HeadMesh.skull,
    'brow1 innerTop in', 'brow1 over innerTop', 'brow1 brow2 over', 'brow2 outerTop over', 'brow2 out outerTop',
    'bridge in ala', 'bridge ala ridge', 'ridge ala tip', 'tip ala flare', 'ala wing flare',
    'wing base flare', 'flare base tip', 'in wing ala', 'in innerLow wing', 'innerLow under wing',
    'under cheek wing', 'under outerLow cheek', 'outerLow out cheek',
    'base corner bow', 'base bow lip0', 'lower corner chin1', 'lip1 lower chin1'] };
  private static readonly whites: Half = { corners: HeadMesh.planes, faces: [
    'in innerTop innerLow', 'innerLow innerTop under', 'innerTop over under', 'over outerTop under',
    'under outerTop outerLow', 'outerLow outerTop out'] };
  private static readonly pupils: Half = { corners: {
    in: [2.61, 8.93, 1.06], innerTop: [2.82, 8.97, 1.57], over: [3.32, 8.9, 1.76],
    outerTop: [3.9, 8.68, 1.56], out: [4.08, 8.51, 1.04], outerLow: [3.86, 8.5, 0.64],
    under: [3.37, 8.67, 0.4], innerLow: [2.83, 8.86, 0.61] }, faces: HeadMesh.whites.faces };
  private static readonly lids: Half = { corners: { ...HeadMesh.planes,
    arch: [3.36, 8.76, 2.15], rim: [4.48, 8.21, 1.96], lash: [2.39, 8.86, 1.78] },
  faces: ['in lash innerTop', 'lash arch innerTop', 'innerTop arch over', 'over arch outerTop',
    'arch rim outerTop', 'rim out outerTop'] };
  private static readonly mouth: Half = { corners: HeadMesh.planes, faces: [
    'lip0 bow line', 'bow crease line', 'bow corner crease',
    'low fold lip1', 'fold lower lip1', 'fold corner lower'] };
  private static readonly seam: Half = { corners: HeadMesh.planes,
    faces: ['line crease low', 'low crease fold', 'crease corner fold'] };
  private static readonly thickBrows: Half = { corners: { brow0: [1.05, 10.08, 3.17], brow1: [3.56, 9.58, 4.12],
    brow2: [6.1, 7.37, 2.87], crest: [3.3, 9.71, 3.5], inner: [1.05, 10.07, 3.67] },
  faces: ['brow0 inner brow1', 'brow0 brow1 crest', 'brow1 brow2 crest'] };
  private static readonly moustache: Half = { corners: { base: [0, 10.24, -3.83], part: [0, 10.49, -4.75],
    curl: [2.05, 10.1, -4.6], end: [3.8, 9.09, -6.58], edge: [2.15, 10.04, -5.36] },
  faces: ['base curl part', 'curl edge part', 'curl end edge'] };
  private static readonly glint: Half = { corners: { gleam: [3.12, 8.95, 1.39], spark: [3.4, 8.91, 1.32],
    fleck: [3.21, 8.93, 1.11] }, faces: ['gleam spark fleck'] };
  private static readonly swept: Half = { ...HeadMesh.hair, corners: { ...HeadMesh.hair.corners,
    a0: [0, 6.8, 12.4], a1: [5.4, 4.5, 11.7], a2: [7.4, -2, 11.2], b0: [0, 8.6, 7.7],
    b1: [6, 7.2, 8.7], b2: [9.2, 4.2, 5.8], b3: [10, -4, 3.2], c2: [8, 1.4, 0.9] } };
  private static readonly coif: Half = { ...HeadMesh.hair, corners: { ...HeadMesh.hair.corners,
    top: [0, -1, 10.5], a0: [0, 6.65, 10.7], a1: [4.85, 4.1, 9.97], a2: [6.3, -1.6, 9.24],
    a3: [4.4, -6.7, 7.5], a4: [0, -8.6, 6.9],
    b0: [0, 9, 7.6], b1: [5.7, 6.8, 7.5], b2: [8.4, 3.1, 4.8], c2: [8.3, 2.1, 0.7] } };
  // Where no hair covers the join, take the dome right to the edge of the forehead and smooth them together.
  private static readonly scalp: Half = { corners: { ...HeadMesh.face.corners,
    top: [0, -0.9, 11.68], a0: [0, 4.1, 11.25], a1: [4.12, 3.1, 10.3], a2: [5.64, -1.65, 9.64],
    a3: [4.1, -5.86, 9.18], a4: [0, -7, 9.16], b3: [7.39, -3.52, 4.17], b4: [4.6, -8, 3.83],
    b5: [0, -9.47, 3.77], c4: [4.4, -7.6, -1.07], c5: [0, -8.66, -1.06], rear: [0, -4.5, -6.7] },
  faces: ['top a0 a1', 'top a1 a2', 'top a2 a3', 'top a3 a4', 'a0 hair0 hair1', 'a0 hair1 a1',
    'a1 hair1 temple', 'a1 temple a2', 'a2 temple b3', 'a2 b3 a3', 'a3 b3 b4', 'a3 b4 a4', 'a4 b4 b5',
    'temple ear0 b3', 'b3 ear0 behind', 'b3 behind b4', 'b4 behind c4', 'b4 c4 b5', 'b5 c4 c5',
    'behind nape c4', 'c4 nape rear', 'c4 rear c5'] };
  private static readonly shell: Half = { corners: { ...HeadMesh.ears.corners,
    rimTop: [9.25, -0.9, 2.55], foldIn: [8.55, 0.43, 0.25], tipLow: [8.84, -0.93, -1.55] },
  faces: ['root ear foldIn', 'ear rimTop foldIn', 'rimTop back foldIn', 'back tipLow foldIn', 'foldIn tipLow lobe',
    'foldIn lobe root'] };
  // What is darker for lying in or under something.
  private static readonly shade: Readonly<Record<string, number>> = { in: 0.72, over: 0.7, under: 0.86, throat: 0.6,
    edge: 0.8, line: 0.7, low: 0.55, tip: 1.08, wing: 0.82, base: 0.55, jaw: 0.88,
    foldIn: 0.64, tipLow: 0.88, innerTop: 0.78, outerTop: 0.77, innerLow: 0.91, outerLow: 0.91, flare: 0.89, ala: 0.81,
    lip0: 0.86, bow: 0.88, crease: 0.79, lower: 1.12,
    nape: 0.7, behind: 0.7, chin1: 0.92, hollow: 0.94 };
  // Which numbers of a face move a corner, and how far each goes at 1.
  private static readonly traits: Readonly<Record<string, readonly (readonly [number,
    V])[]>> = { brow0: [[Trait.brow, [0, 0.1, 0.9]], [Trait.slope, [0, 0, -0.6]]],
    brow1: [[Trait.brow, [0, 0.1, 1]], [Trait.slope, [0, 0, -0.25]]],
    brow2: [[Trait.brow, [0, 0, 0.8]], [Trait.slope, [0, 0, 1]]],
    temple: [[Trait.temples, [1.1, 0, 0]]], fore1: [[Trait.temples, [0.8, 0.2, 0]], [Trait.forehead, [0, 0.52, 0.7]]],
    fore0: [[Trait.forehead, [0, 0.7, 0.8]]], hair0: [[Trait.forehead, [0, 0.13, 0.75]]],
    hair1: [[Trait.temples, [0.65, 0, 0]], [Trait.forehead, [0, 0.22, 0.85]]],
    b0: [[Trait.forehead, [0, -0.18, 1.1]]], b1: [[Trait.forehead, [0, -0.18, 1.1]]],
    b2: [[Trait.temples, [0.96, 0, 0]]], b3: [[Trait.temples, [0.8, 0, 0]]],
    a1: [[Trait.temples, [0.48, 0, 0]]], a2: [[Trait.temples, [0.7, 0, 0]]],
    ear0: [[Trait.temples, [0.58, 0, 0]]], ear1: [[Trait.temples, [0.3, 0, 0]]],
    innerTop: [[Trait.spacing, [0.6, -0.18, 0]], [Trait.eyes, [0, 0.04, 0.36]]],
    innerLow: [[Trait.spacing, [0.6, -0.18, 0]], [Trait.eyes, [0, 0, -0.23]]],
    in: [[Trait.spacing, [0.6, -0.18, 0]]], rim: [[Trait.spacing, [0.6, -0.18, 0]], [Trait.eyes, [0, 0, 0.42]]],
    over: [[Trait.eyes, [0, 0.1, 0.55]], [Trait.spacing, [0.6, -0.18, 0]]],
    out: [[Trait.slope, [0, 0, 0.4]], [Trait.spacing, [0.6, -0.18, 0]]],
    under: [[Trait.eyes, [0, 0, -0.35]], [Trait.spacing, [0.6, -0.18, 0]]],
    part: [[Trait.nose, [0, 0.2, -0.16]]],
    arch: [[Trait.eyes, [0, 0.1, 0.55]], [Trait.spacing, [0.6, -0.18, 0]]],
    corner: [[Trait.mouth, [1.1, -0.38, 0.12]]],
    lip0: [[Trait.lips, [0, 0.35, 0.26]]], lip1: [[Trait.lips, [0, 0.39, -0.34]]],
    line: [[Trait.lips, [0, 0.46, 0]]],
    bow: [[Trait.lips, [0, 0.32, 0.29]], [Trait.mouth, [0.27, -0.08, 0]]],
    crease: [[Trait.lips, [0, 0.37, 0]], [Trait.mouth, [0.56, -0.14, 0]]],
    lower: [[Trait.lips, [0, 0.34, -0.27]], [Trait.mouth, [0.56, -0.14, 0]]],
    jaw: [[Trait.jaw, [1, 0, -0.5]]], hollow: [[Trait.jaw, [0.8, 0, 0]], [Trait.cheeks, [0.9, 0.5, 0]]],
    chin1: [[Trait.jaw, [0.8, 0, 0]], [Trait.chin, [0, 1, -0.5]]],
    chin: [[Trait.chin, [0, 1.2, -0.7]]], tip: [[Trait.nose, [0, 1.3, -0.8]]],
    wing: [[Trait.nose, [0, 0, -0.5]], [Trait.breadth, [0.66, 0, 0]]],
    ala: [[Trait.nose, [0, 0.2, -0.45]], [Trait.breadth, [0.57, 0, 0]]],
    flare: [[Trait.nose, [0, 0.88, -0.64]], [Trait.breadth, [0.46, 0, 0]]],
    ridge: [[Trait.nose, [0, 0.86, -0.45]], [Trait.bridge, [0, 0.57, 0]]],
    base: [[Trait.nose, [0, 0.3, -0.5]]],
    bridge: [[Trait.nose, [0, 0.4, 0]], [Trait.bridge, [0, 0.86, 0]]], cheek: [[Trait.cheeks, [0.5, 0.5, 0.3]]],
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
    by.part('moustache', () => { this.half(HeadMesh.moustache, Ink.hair); }, true);
    by.part('portrait', () => {
      this.neck();
      this.half(HeadMesh.portrait, Ink.skin);
      by.within('scalp', () => { this.half(HeadMesh.scalp, Ink.skin); });
      this.half(HeadMesh.whites, Ink.white);
      this.half(HeadMesh.mouth, Ink.lip);
      this.half(HeadMesh.seam, Ink.eye);
      by.apart(); this.half(HeadMesh.shell, Ink.skin);
      by.apart(); this.half(HeadMesh.pupils, Ink.eye);
      this.half(HeadMesh.thickBrows, Ink.hair);
      this.half(HeadMesh.lids, Ink.eye);
      this.half(HeadMesh.glint, Ink.white);
    });
    by.part('coif', () => { this.half(HeadMesh.coif, Ink.hair, true); }, true);
    by.part('swept', () => { this.half(HeadMesh.swept, Ink.hair, true); }, true);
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
  private static readonly follows: Readonly<Record<string, string>> = {
    outerTop: 'innerTop', outerLow: 'innerLow', lash: 'innerTop', fold: 'crease', low: 'line',
    foldIn: 'ear0', tipLow: 'ear1', rimTop: 'ear', root: 'ear0', back: 'ear0', lobe: 'ear1',
    gleam: 'rim', spark: 'rim', fleck: 'rim', inner: 'brow0', crest: 'brow1',
  };
  private traits(name: string, ink: number, side: number, swept: boolean): Corner['traits'] {
    const { face: { r, f, u } } = this.j, bob = HeadMesh.bob[name];
    const key = HeadMesh.follows[name] ?? name;
    const own = HeadMesh.traits[key];
    const moves = own?.map(([n, [right, before, up]]) => [n, Space.plus(Space.plus(Space.plus([0, 0, 0], r,
      right * side), f, before), u, up)] as const);
    if (swept || ink !== Ink.hair || !bob) { return moves; }
    return [[Looks.build, [bob[0], bob[1] * side, bob[2]]], ...moves ?? []];
  }
  private half({ corners, faces }: Half, ink: number, swept = false): void {
    const { by } = this, made: Record<string, number> = {};
    for (const side of [1, -1]) {
      for (const told of faces) {
        by.face(...told.split(' ').map(name => made[corners[name]![0] ? `${name} ${side}` : name]
          ??= this.put([name, corners[name]!], side, ink, swept)) as [number, number, number]);
      }
    }
  }
  // A tenth larger than life, to be read when it is small.
  private put([name, [right, before, up]]: readonly [string, V], side: number, ink: number,
  swept: boolean): number {
    const { head, face } = this.j;
    return this.by.corner({ at: Space.off(head, face, [right * 1.09 * side, before * 1.09, up * 1.09]), on: head,
      bones: [Bone.head], ink, dark: HeadMesh.shade[name], traits: this.traits(name, ink, side, swept) });
  }
}
