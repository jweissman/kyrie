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
  // Split the temple along the outer corner of the eye. A diagonal from brow to cheek
  // would fill the socket and hide the far eye against the field at three quarters.
  private static readonly skull = [
    'hair0 hair1 fore1', 'hair0 fore1 fore0', 'hair1 temple fore1', 'fore0 fore1 brow1',
    'fore1 brow2 brow1', 'fore1 temple brow2', 'out brow2 temple',
    'out temple cheek', 'temple ear0 cheek', 'ear0 ear1 cheek', 'ear1 jaw hollow', 'cheek ear1 hollow',
    'wing cheek hollow', 'wing hollow corner', 'wing corner base', 'hollow jaw chin1',
    'hollow chin1 corner', 'chin chin1 throat', 'chin1 jaw throat', 'ear1 nape jaw', 'ear0 behind ear1',
    'ear1 behind nape'];
  private static readonly face: Half = { corners: {
    hair0: [0, 7.3, 9.3], hair1: [4.7, 5.2, 8.9], temple: [7.6, 1.8, 5.5],
    fore0: [0, 9.27, 5.6], fore1: [4.9, 7.9, 5.3], brow0: [0, 9.8, 3.1],
    inner: [1.21, 9.68, 3.01], brow1: [3.81, 9.18, 3.61], brow2: [5.92, 7.32, 2.83],
    bridge: [0, 9.41, 1.4], in: [1.58, 8.53, 0.93], out: [5.22, 7.14, 1.05],
    over: [3.22, 8.78, 1.57], under: [3.48, 8.56, 0.52], tear: [2.37, 8.86, 1.01], far: [4.38, 8.43, 1.08],
    tip: [0, 11.64, -2.41], wing: [1.94, 9.46, -3.19], base: [0, 10.05, -3.73],
    cheek: [5.78, 7.27, -1.39], hollow: [5.4, 6.83, -4.3],
    corner: [2.94, 8.93, -5.48], lip0: [0, 10.1, -4.9], lip1: [0, 9.99, -6.18], chin: [0, 9.28, -9.16],
      chin1: [2.75, 8.12, -8.8], jaw: [6.25, 2.06, -6.91],
    throat: [0, 4, -10], ear0: [7.8, -0.8, 2.2], ear1: [7.37, 0.45, -2.58], nape: [5.6, -3.5, -6],
    behind: [6.4, -6.2, 0] },
  faces: [...HeadMesh.skull, 'fore0 brow1 inner', 'fore0 inner bridge', 'inner in bridge', 'inner over in',
    'inner brow2 over', 'brow2 out over', 'lip1 chin1 chin', 'bridge in wing', 'bridge wing tip',
    'wing base tip', 'in under wing', 'under cheek wing', 'under out cheek', 'base corner lip0', 'lip1 corner chin1'] };
  private static readonly eyes: Half = { corners: HeadMesh.face.corners,
    faces: ['in over tear', 'in tear under', 'over out far', 'far out under'] };
  private static readonly irises: Half = { corners: HeadMesh.face.corners,
    faces: ['tear over under', 'over far under'] };
  private static readonly brows: Half = { corners: HeadMesh.face.corners, faces: ['inner brow1 brow2'] };
  private static readonly lips: Half = { corners: HeadMesh.face.corners, faces: ['lip0 corner lip1'] };
  private static readonly ears: Half = { corners: { root: [7.45, 1.21, 1.34], ear: [8.78, -0.01, 2.61],
    back: [9.28, -1.38, 1.76],
    lobe: [7.37, 0.45, -2.58] }, faces: ['root ear back', 'root back lobe'] };
  // Short hair: the crown, and round it from the brow to the nape.
  private static readonly hair: Half = { corners: {
    top: [0, -1, 12.35], a0: [0, 6.4, 10.93],
      a1: [4.87, 3.9, 10.88], a2: [6.55, -1.6, 10.06], a3: [4.8, -6.7, 9.21], a4: [0, -8.6, 9.8],
    b0: [0, 8.86, 7.46], b1: [5.24, 6.58, 7.58], b2: [8.1, 2.6, 4.5], b3: [8.64, -3.8, 4.8], b4: [5.8, -9.2, 3.2],
      b5: [0, -10.29, 2.58],
    c2: [7.74, 1.52, 0.46], c3: [7.61, -3.41, -2.94], c4: [4.88, -7, -5.31], c5: [0, -7.38, -5.8] },
  faces: ['top a0 a1', 'top a1 a2', 'top a2 a3', 'top a3 a4', 'a0 b0 b1', 'a0 b1 a1', 'a1 b1 b2', 'a1 b2 a2',
    'a2 b2 b3', 'a2 b3 a3', 'a3 b3 b4',
    'a3 b4 a4', 'a4 b4 b5', 'b2 c2 c3', 'b2 c3 b3', 'b3 c3 c4', 'b3 c4 b4', 'b4 c4 c5', 'b4 c5 b5'] };
  // A second cut for close portraits. The eye, lid and socket share a rim. The upper and lower
  // lips meet at a recessed seam. Both cuts use the same measurements and bones.
  private static readonly planes: Readonly<Record<string, V>> = {
    ...HeadMesh.face.corners,
    brow1: [3.75, 9.16, 3.58], brow2: [5.96, 7.31, 2.79],
    inner: [1.12, 9.68, 3.21], start: [1.03, 9.68, 2.73], crest: [3.51, 9.17, 3.02],
    in: [1.47, 8.54, 0.91], innerTop: [2.79, 8.83, 1.62], over: [3.34, 8.8, 1.69],
    outerTop: [3.92, 8.49, 1.56], out: [5.16, 7.12, 1.04], outerLow: [3.88, 8.41, 0.61],
    under: [3.36, 8.62, 0.4], innerLow: [2.86, 8.67, 0.6],
    tear: [2.63, 8.89, 1.09], far: [4.09, 8.53, 1.1],
    orbital: [3.96, 8.45, -0.46],
    arch: [3.36, 8.91, 1.94], rim: [4.37, 8.2, 1.75], lash: [2.35, 8.84, 1.62],
    lip0: [0, 10.19, -4.99], bow: [0.74, 10.16, -4.85], line: [0, 10.18, -5.52], crease: [1.43, 9.88, -5.47],
    low: [0, 10.16, -5.66], fold: [1.43, 9.88, -5.6], lower: [1.48, 9.81, -6.13],
    ridge: [0, 10.75, -0.89], flare: [0.86, 11.33, -2.92], ala: [1.68, 10.21, -2.51],
    nostril: [1.06, 10.36, -3.14], cleft: [0, 9.43, -7.12],
    chinTop: [1.98, 9.16, -7.82],
  };
  private static readonly portrait: Half = { corners: HeadMesh.planes, faces: [
    ...HeadMesh.skull,
    'brow0 in bridge', 'fore0 brow1 inner', 'fore0 inner brow0', 'brow0 inner start', 'brow0 start in',
    'start crest in', 'crest lash in', 'crest arch lash', 'crest brow2 arch', 'brow2 rim arch', 'brow2 out rim',
    'bridge in ala', 'bridge ala ridge', 'ridge ala tip', 'tip ala flare',
    'wing base nostril', 'nostril base tip', 'nostril tip flare',
    'ala nostril flare', 'ala wing nostril', 'in wing ala', 'in innerLow wing', 'innerLow under wing',
    'under orbital wing', 'under outerLow orbital', 'outerLow out orbital', 'out cheek orbital',
    'orbital cheek wing',
    'base corner bow', 'base bow lip0', 'lower corner chin1', 'lip1 lower cleft', 'cleft lower chinTop',
    'lower chin1 chinTop', 'chinTop chin1 chin', 'cleft chinTop chin'] };
  // The iris fills the gap between the whites. Its top and bottom follow the lids as they close.
  private static readonly whites: Half = { corners: HeadMesh.planes, faces: [
    'in innerTop tear', 'in tear innerLow',
    'outerLow far out', 'out far outerTop'] };
  private static readonly pupils: Half = { corners: HeadMesh.planes, faces: [
    'tear innerTop innerLow', 'innerLow innerTop under', 'innerTop over under', 'over outerTop under',
    'under outerTop outerLow', 'outerLow outerTop far'] };
  private static readonly lids: Half = { corners: HeadMesh.planes,
  faces: ['in lash innerTop', 'lash arch innerTop', 'innerTop arch over', 'over arch outerTop',
    'arch rim outerTop', 'rim out outerTop'] };
  private static readonly mouth: Half = { corners: HeadMesh.planes, faces: [
    'lip0 bow line', 'bow crease line', 'bow corner crease',
    'low fold lip1', 'fold lower lip1', 'fold corner lower'] };
  private static readonly seam: Half = { corners: HeadMesh.planes,
    faces: ['line crease low', 'low crease fold', 'crease corner fold'] };
  private static readonly thickBrows: Half = { corners: HeadMesh.planes,
    faces: ['start inner crest', 'inner brow1 crest', 'brow1 brow2 crest'] };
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
    foldIn: [8.23, 0.06, 0.25], tipLow: [8.84, -0.93, -1.55] },
  faces: ['root ear foldIn', 'ear back foldIn', 'back tipLow foldIn', 'foldIn tipLow lobe',
    'foldIn lobe root'] };
  // What is darker for lying in or under something.
  private static readonly shade: Readonly<Record<string, number>> = { in: 0.83, over: 0.8, under: 1, throat: 0.6,
    orbital: 0.94, nostril: 0.35, cleft: 0.87, chinTop: 1.01, tear: 0.78, far: 0.83,
    tuft: 0.89, fork: 0.94, curl: 1.06, whisker: 1.02, side: 0.8, point: 1.15, lock: 0.97, angle: 0.92,
    bottom: 0.64, part: 0.83, brush: 1.16, bristle: 1.08, end: 0.72,
    lash: 0.79, rim: 0.85, edge: 0.8, line: 0.7, low: 0.55, tip: 1.12, wing: 0.86, base: 0.68, jaw: 0.88,
    foldIn: 0.64, tipLow: 0.88, innerTop: 0.75, outerTop: 0.74, innerLow: 0.91, outerLow: 0.91, flare: 1, ala: 0.98,
    lip0: 0.91, bow: 0.94, crease: 0.79, lower: 1.12,
    nape: 0.7, behind: 0.7, b1: 0.92, c3: 0.81, c4: 0.74, a2: 1.06, chin1: 0.92, hollow: 0.94 };
  // Which numbers of a face move a corner, and how far each goes at 1.
  private static readonly traits: Readonly<Record<string, readonly (readonly [number,
    V])[]>> = { brow0: [[Trait.brow, [0, 0.1, 0.9]], [Trait.slope, [0, 0, -0.45]]],
    brow1: [[Trait.brow, [0, 0.1, 1]], [Trait.slope, [0, 0, -0.25]]],
    brow2: [[Trait.brow, [0, 0, 0.8]], [Trait.slope, [0, 0, 0.72]]],
    temple: [[Trait.temples, [1.1, 0, 0]]], fore1: [[Trait.temples, [0.8, 0.2, 0]], [Trait.forehead, [0, 0.52, 0.7]]],
    fore0: [[Trait.forehead, [0, 0.7, 0.8]]], hair0: [[Trait.forehead, [0, 0.13, 0.75]]],
    hair1: [[Trait.temples, [0.65, 0, 0]], [Trait.forehead, [0, 0.22, 0.85]]],
    b0: [[Trait.forehead, [0, -0.18, 1.1]]], b1: [[Trait.forehead, [0, -0.18, 1.1]]],
    b2: [[Trait.temples, [0.96, 0, 0]]], b3: [[Trait.temples, [0.8, 0, 0]]],
    a1: [[Trait.temples, [0.48, 0, 0]]], a2: [[Trait.temples, [0.7, 0, 0]]],
    ear0: [[Trait.temples, [0.58, 0, 0]]], ear1: [[Trait.temples, [0.3, 0, 0]]],
    orbital: [[Trait.cheeks, [0.31, 0.58, 0.26]], [Trait.spacing, [0.4, -0.1, 0]]],
    innerTop: [[Trait.spacing, [0.6, -0.18, 0]], [Trait.eyes, [0, 0.04, 0.29]]],
    innerLow: [[Trait.spacing, [0.6, -0.18, 0]], [Trait.eyes, [0, 0, -0.23]]],
    in: [[Trait.spacing, [0.6, -0.18, 0]]], rim: [[Trait.spacing, [0.6, -0.18, 0]], [Trait.eyes, [0, 0, 0.3]]],
    over: [[Trait.eyes, [0, 0.1, 0.46]], [Trait.spacing, [0.6, -0.18, 0]]],
    out: [[Trait.slope, [0, 0, 0.25]], [Trait.spacing, [0.6, -0.18, 0]]],
    under: [[Trait.eyes, [0, 0, -0.3]], [Trait.spacing, [0.6, -0.18, 0]]],
    nostril: [[Trait.nose, [0, 0.53, -0.52]], [Trait.breadth, [0.45, 0, 0]]],
    cleft: [[Trait.chin, [0, 0.56, -0.27]], [Trait.lips, [0, 0.26, -0.23]]],
    bristle: [[Trait.mouth, [1.06, -0.22, 0]], [Trait.lips, [0, 0.2, 0]]],
    curl: [[Trait.mouth, [0.6, -0.11, 0]], [Trait.jaw, [0.38, 0, -0.15]]],
    fork: [[Trait.mouth, [0.53, -0.13, 0]], [Trait.chin, [0, 0.69, -0.27]]],
    whisker: [[Trait.jaw, [0.49, 0, 0]], [Trait.cheeks, [0.55, 0.23, 0]]],
    chinTop: [[Trait.jaw, [0.58, 0, 0]], [Trait.chin, [0, 1.11, -0.55]]],
    arch: [[Trait.eyes, [0, 0.1, 0.46]], [Trait.spacing, [0.6, -0.18, 0]]],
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
  // Each cut begins on the lip and returns underneath to the throat. The shared rim uses the
  // very same landmarks and displacements as the skin, even for a broad jaw or a projecting chin.
  private static readonly whiskers: Half = { corners: { ...HeadMesh.planes,
    part: [0, 10.59, -4.74], brush: [1.64, 10.27, -4.36], bristle: [2.83, 10.14, -5.06],
    curl: [4.04, 9.75, -6.47] },
  faces: ['base brush part', 'base wing brush', 'brush wing bristle', 'wing hollow bristle',
    'bristle hollow curl', 'bristle curl corner', 'part brush bristle', 'part bristle bow',
    'part bow lip0', 'bow bristle corner'] };
  private static readonly cropped: Half = { corners: { ...HeadMesh.planes,
    tuft: [0, 10.7, -7.46], fork: [1.6, 10.39, -7.13], whisker: [7.18, 5.63, -4.54],
    side: [7.47, 2.88, -6.23], curl: HeadMesh.whiskers.corners.curl!, angle: [5.98, 6.42, -8.19],
    point: [0, 10.44, -10.16], lock: [2.95, 9.29, -10.12], underJaw: [3.28, 5.65, -10.26],
    bottom: [0, 7.96, -10.86] },
  faces: ['lip1 lower tuft', 'lower fork tuft', 'lower corner fork', 'corner curl fork',
    'corner hollow curl', 'hollow whisker curl', 'hollow ear1 whisker',
    'ear1 side whisker', 'ear1 jaw side', 'whisker side curl', 'side angle curl', 'side jaw angle',
    'tuft fork point', 'fork lock point', 'fork curl lock', 'curl angle lock', 'angle underJaw lock',
    'angle jaw underJaw', 'jaw throat underJaw', 'underJaw throat bottom', 'underJaw bottom lock',
    'lock bottom point'] };
  private static readonly full: Half = { ...HeadMesh.cropped, corners: { ...HeadMesh.cropped.corners,
    tuft: [0, 11.04, -7.62], angle: [6.38, 6.38, -8.22],
    point: [0, 10.86, -11.71], lock: [3.21, 9.97, -11.14], underJaw: [4.05, 6.47, -10.94],
    bottom: [0, 7.16, -12.04] } };
  private static readonly short: Half = { corners: { ...HeadMesh.face.corners,
    tuft: [0, 11.16, -9.18], curl: [3.91, 9.56, -7.4], side: [6.91, 5.35, -6.81],
    underJaw: [3.26, 7.27, -11.57], bottom: [0, 8.56, -14.66] },
  faces: ['lip1 corner tuft', 'corner curl tuft', 'corner hollow curl', 'hollow side curl',
    'hollow ear1 side', 'ear1 jaw side', 'jaw underJaw side', 'side underJaw curl', 'curl underJaw tuft',
    'underJaw bottom tuft', 'underJaw throat bottom', 'underJaw jaw throat'] };
  private static readonly long: Half = { corners: { ...HeadMesh.short.corners,
    underJaw: [4.06, 6.73, -12.49], point: [0, 12.4, -15.33], lock: [4.12, 10.76, -15.9],
    end: [2.42, 9.22, -21.54], bottom: [0, 10.15, -24.13] },
  faces: [...HeadMesh.short.faces.slice(0, 6), 'jaw underJaw side', 'side underJaw curl', 'curl underJaw lock',
    'curl lock tuft', 'lock point tuft', 'point lock end', 'lock underJaw end', 'end bottom point',
    'end underJaw bottom', 'underJaw throat bottom', 'underJaw jaw throat'] };
  private beards(): void {
    const { whiskers, cropped, full, short, long } = HeadMesh;
    for (const [part, cut] of [['moustache', whiskers], ['trimmed', cropped], ['full beard', full],
      ['beard', short], ['great beard', long]] as const) {
      this.by.skin(part, () => this.half(cut, Ink.hair));
    }
  }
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
    this.beards();
    by.part('portrait', () => {
      this.neck();
      this.half(HeadMesh.portrait, Ink.skin);
      by.within('scalp', () => { this.half(HeadMesh.scalp, Ink.skin); });
      this.half(HeadMesh.whites, Ink.white);
      this.half(HeadMesh.mouth, Ink.lip);
      this.half(HeadMesh.seam, Ink.eye);
      this.half(HeadMesh.pupils, Ink.eye);
      this.half(HeadMesh.lids, Ink.eye);
      by.apart(); this.half(HeadMesh.shell, Ink.skin);
      by.apart(); this.half(HeadMesh.thickBrows, Ink.hair);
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
      by.hoop({ r, f, ink, on: Space.plus(head, face.u, -5), w: 4.1, d: 4.3, push: 0.3,
      bones: [Bone.neck, Bone.head, 0.7],
        dark: 0.62 }, 8));
  }
  // A swept fringe, fuller at the temples and cut just below the jaw.
  private static readonly bob: Readonly<Record<string, V>> = {
    b0: [0.36, 0, -0.81], b1: [0.6, 0.22, -0.86], b2: [0.64, 0.94, -0.6], b3: [-0.51, 1, 0],
    c2: [0.35, 0.96, -3.84], c3: [-0.24, 1.56, -8.54], c4: [-1.91, 1.86, -8.3], c5: [-2.4, 0, -9.8],
  };
  private static readonly follows: Readonly<Record<string, string>> = {
    tear: 'in', far: 'in', tuft: 'chin', side: 'jaw',
    point: 'chin', angle: 'jaw', lock: 'chin1', bottom: 'chin', brush: 'bow', end: 'chin1',
    part: 'lip0', underJaw: 'chin1',
    outerTop: 'innerTop', outerLow: 'innerLow', lash: 'innerTop', fold: 'crease', low: 'line',
    foldIn: 'ear0', tipLow: 'ear1', root: 'ear0', back: 'ear0', lobe: 'ear1',
    start: 'brow0', inner: 'brow0', crest: 'brow1',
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
    // Catch the light on the iris itself so the highlight cannot lift off in profile.
    const dark = ink === Ink.white ? (name === 'over' || name === 'out' ? 0.55 : 0.72)
      : ink === Ink.lip && name === 'corner' ? 0.5
      : name === 'innerTop' && ink === Ink.eye ? 2.35 : HeadMesh.shade[name];
    return this.by.corner({ at: Space.off(head, face, [right * 1.09 * side, before * 1.09, up * 1.09]), on: head,
      bones: [Bone.head], ink, dark, traits: this.traits(name, ink, side, swept) });
  }
}
