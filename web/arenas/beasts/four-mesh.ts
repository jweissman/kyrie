import { Space, type V } from '../figure/space';
import { FourBone as B, type FourFrame } from './four-frame';
import { Coat, type Cut, type Hide } from './hide';
import type { Four } from './kinds';
import type { Limb } from './rig';
import { Wings } from './wings';

// A beast on four legs in the round, from its measures: one skin from its rump to its nape, a head and a jaw set on
// that,
// four legs of three lengths, and a tail.
export class FourMesh {
  constructor(private readonly hide: Hide, private readonly to: FourFrame) {
    this.trunk();
    if (to.m.trunk) { this.elephant(to.m.trunk); }
    else { this.head(); this.jaw(); this.ears(); this.horns(); }
    if (to.m.mane) { this.mane(); }
    this.tail();
    new Wings(hide, to.wing, to.m);
    for (const [i, limb] of to.limbs.entries()) { this.leg(limb, i < 2); }
  }
  // How wide and how deep its trunk is at its hips and at its shoulders, where its legs grow out of it.
  private get flank(): readonly [hind: number,
    fore: number] { const { girth } = this.to.m; return [girth * 0.45, girth * 0.5]; }
  // So far along it, so wide and so deep, in parts of its girth and its depth; over: how far its back is over its line.
  private across(x: number, [wide, thick]: readonly [number, number], on: Cut['on'], over = 0): Cut {
    const { high, long, girth, deep, croup } = this.to.m, d = thick * deep / 2 + over / 2;
    const top = high * (croup + (1 - croup) * Math.min(1, x / long + 0.5));
    return { at: [x, 0, top + over - d], w: wide * girth / 2, d, on };
  }
  // Its back is told by its own line, which goes from its croup over its loins to its hump; and its belly by how deep
  // it is
  // under that.
  private trunk(): void {
    const { m, neck, nape, skull } = this.to, { high, long, girth, deep, waist, hump, head, broad } = m,
      half = long / 2;
    const thin = head * broad, slant = m.rise * 0.5, low = deep * 0.38;
    const chest: V = [half + deep * 0.1 + Math.sin(Math.max(0, slant)) * low, 0,
      (neck[2] + high - deep / 2 + hump * 0.4) / 2];
    this.hide.tube([
      this.across(-half - deep * 0.36, [0.36, 0.4], [B.rump], -deep * 0.2),
      this.across(-half - deep * 0.14, [0.82, 0.78], [B.rump], -deep * 0.04),
      this.across(-half + deep * 0.16, [0.92, (waist + 0.92) / 2], [B.rump]),
      this.across(-long * 0.08, [0.8, waist], [B.rump, B.chest, 0.5], -deep * 0.02),
      this.across(half - long * 0.27, [0.98, 1], [B.chest], hump * 0.5),
      this.across(half - deep * 0.02, [0.94, 1], [B.chest], hump),
      { at: chest, w: girth * 0.33, d: low, on: [B.chest, B.neck, 0.4], tilt: slant },
      { at: nape, w: thin * 1.09, d: thin * 1.31, on: [B.neck, B.nape, 0.5] },
      { at: skull, w: thin * 0.87, d: thin * 0.92, on: [B.nape, B.head, 0.6] }],
        { sides: m.trunk ? 6 : 8, start: 0.5, under: 0.4, belly: true });
  }
  // A place on the head: so far along it, and so far over it, each in parts of how long it is.
  private on(along: number, over = 0, side = 0): V {
    const { skull, face, m: { head } } = this.to, u = Space.unit(Space.from(skull, face));
    return [skull[0] + (u[0] * along - u[2] * over) * head, side * head,
      skull[2] + (u[2] * along + u[0] * over) * head];
  }
  // A cross-section of it there, in the same parts.
  private cut([along, over]: readonly [number, number], [w, d]: readonly [number, number], bone: number,
    ink?: number): Cut {
    const { head } = this.to.m;
    return { at: this.on(along, over), w: w * head, d: d * head, on: [bone], ...ink !== undefined && { ink } };
  }
  // A domed forehead, fan ears and a tapering trunk turned up at the tip, all on the existing head joint.
  private elephant(length: number): void {
    const { head, ear, horn } = this.to.m, on = [B.head] as const, h = horn / head, e = ear / head;
    this.hide.tube([this.cut([-0.26, 0.1], [0.34, 0.4], B.head), this.cut([0.2, 0.14], [0.46, 0.49], B.head),
      this.cut([0.55, 0.1], [0.36, 0.35], B.head), this.cut([0.75, 0], [0.17, 0.22], B.head)], { sides: 7 });
    const [x, , z] = this.on(0.64, 0.04);
    const line = [[0, 0, 0.2], [0.12, -0.24, 0.145], [0.1, -0.65, 0.105], [0.19, -0.92, 0.085],
      [0.35, -1, 0.065], [0.44, -0.93, 0.05]] as const;
    this.hide.tube(line.map(([u, v, w]) => ({ at: [x + u * length, 0, z + v * length], w: w * head, on })),
      { sides: 5, ends: [false, true] });
    for (const s of [-1, 1]) {
      this.hide.flap(this.beside(s, [[0.25, 0.38, 0.27], [-0.16, 0.38, e], [-0.4, 0.12, e * 1.18],
        [-0.35, -0.38, e * 1.15], [0.1, -0.54, e * 0.86], [0.32, -0.2, 0.31]]), [on], { thick: head * 0.035 });
      const ivory = this.beside(s, [[0.47, -0.12, 0.2], [0.55 + h * 0.54, -0.17, 0.27],
        [0.52 + h, 0.1, 0.31]]);
      this.hide.tube(ivory.map((at, i) => ({ at, w: head * [0.08, 0.055, 0.01][i]!, on })),
        { sides: 3, ink: Coat.horn });
      this.hide.eye(this.on(0.52, 0.19, s * 0.37), [0.6, s, 0.25], head * 0.047, { on: B.head });
    }
  }
  // The cheek turns into the muzzle at the stop. Its width at the nose
  // varies independently of the mass of the lower jaw.
  private head(): void {
    const { snout, jaw, head, broad: half } = this.to.m, brow = 1 - snout;
    if (this.to.m.beak) { this.beak(brow); return; }
    const { foot, horns, ear } = this.to.m, hoof = foot === 'hoof', tusks = horns === 'tusks';
    const nose = this.to.m.muzzle ?? 0.06 + 0.075 * jaw;
    const stop = ear ? half * (hoof ? 0.76 : 0.65) : half * 0.64;
    const cheek = brow * 0.76, crown = ear ? 1 : 0.62;
    this.hide.tube([this.cut([-0.13, 0.02], [half * 0.69, half * 0.7], B.head),
      this.cut([0.12, 0.025], [half, half * crown], B.head),
      this.cut([cheek, 0.04], [half * 0.99, half * 0.94 * crown], B.head),
      this.cut([brow + snout * 0.08, -half * 0.11], [stop, stop * 0.92], B.head),
      this.cut([1, tusks ? 0.02 : -half * 0.2], [nose, nose * (hoof ? 1.1 : 0.91)], B.head, Coat.bare)],
    { sides: 6, under: 0.38 });
    for (const side of [-1, 1]) {
      const at = this.on(cheek + 0.045, half * 0.41 * crown, side * half * 0.82);
      this.hide.eye(at, [0.63, side, 0.5], head * (hoof ? 0.05 : 0.067), { on: B.head, lift: 0.27 });
    }
  }
  // The head of a bird upon it, round, with a beak as heavy as its jaw.
  private beak(brow: number): void {
    const { snout, jaw, head, broad: half } = this.to.m, thick = half * (0.42 + 0.3 * jaw), at = brow - 0.1;
    this.hide.tube([this.cut([-0.16, 0.02], [half * 0.6, half * 0.65], B.head),
      this.cut([0.06, 0.05], [half, half], B.head),
      this.cut([at * 0.8, 0.05], [half * 0.95, half * 0.9], B.head),
        this.cut([at, 0.02], [half * 0.6, half * 0.6], B.head)], { sides: 6, under: 0.3 });
    this.hide.tube([this.cut([at - 0.05, 0.03], [thick, thick], B.head),
      this.cut([at + snout * 0.5, 0.05], [thick * 0.66, thick * 0.8], B.head),
      this.cut([at + snout * 0.95, -thick * 0.9], [thick * 0.14, thick * 0.24], B.head)],
        { sides: 4, ink: Coat.horn, under: 0.25 });
    for (const side of [-1, 1]) {
      const [x, , z] = this.on(at * 0.8, half * 0.42);
      this.hide.eye([x, side * half * head * 0.86, z], [0.6, side, 0.4], head * 0.08, { on: B.head });
    }
  }
  private jaw(): void {
    if (this.to.m.beak) { return; }
    const { snout, jaw, broad: half } = this.to.m, brow = 1 - snout;
    const thin = Math.max(0.04 + 0.1 * jaw, this.to.m.muzzle ?? 0);
    this.hide.tube([this.cut([brow * 0.4, -half * 0.75], [half * 0.6, half * 0.4], B.jaw),
      this.cut([brow * 1.05, -0.05 - thin], [thin * 1.05, thin * 0.55], B.jaw),
      this.cut([0.9, -0.051 - thin * 0.96], [thin * 0.8, thin * 0.38], B.jaw)],
    { sides: 4, start: 0.5, ink: Coat.under, under: 0.3, ends: [false, true] });
  }
  // Places on the head to one side of it, each so far along, over and out.
  private beside(side: number, places: readonly V[]): V[] {
    return places.map(([along, over, out]) => this.on(along, over, side * out));
  }
  private ears(): void {
    const { ear, ears, head, broad: half } = this.to.m, long = ear / head, root = half * 0.62;
    const by = ears === 'side' ? 0.85 : 0.15, rise = ears === 'side' ? 0.3 : 1;
    const edge: V[] = ears === 'round' ? [[0.2, half * 0.71, half * 0.46],
      [0.19, half * 0.72 + long * 0.72, half * 0.61],
      [0.06, half * 0.74 + long * 0.91, half * 0.72 + long * 0.4],
      [-0.08, half * 0.72 + long * 0.55, half * 0.86 + long * 0.49],
      [-0.07, half * 0.48, half * 0.78]]
      : [[0.27, half * 0.61, root * 0.22], [0.038, half * 0.78 + long * rise, root + long * by],
        [-0.04, half * 0.46, root + 0.064]];
    for (const side of ear ? [-1, 1] : []) {
      this.hide.flap(this.beside(side, edge), [[B.head]], { thick: head * 0.05, dark: 0.85 });
    }
  }
  // The line that each kind of horn goes along, and how thick it is where it begins, in parts of the head.
  private get curves(): Record<NonNullable<Four['horns']>, readonly [readonly V[], number]> {
    const { horn, head, broad: half } = this.to.m, long = horn / head;
    return {
      tusks: [[[0.72, -0.1, 0.11], [0.8, -0.02, 0.11 + long * 0.5], [0.78, long * 0.75, 0.13 + long * 0.45]], 0.045],
      bull: [[[0.02, half * 0.7, half * 0.5], [0.02, half * 0.85, half * 0.6 + long * 0.55],
        [0.12, half * 0.7 + long * 0.6, half * 0.6 + long * 0.85]], 0.07],
      ram: [[[0.05, half * 0.8, half * 0.4], [-0.25, half + long * 0.25, half * 0.7],
        [-0.35, -long * 0.1, half + long * 0.15], [0, -long * 0.3, half + long * 0.3]], 0.1],
      antlers: [[[0, half * 0.7, half * 0.4], [-0.3, half + long * 0.3, half * 0.5 + long * 0.45],
        [-0.1, half + long * 0.8, half * 0.5 + long * 0.66]], 0.075] };
  }
  private horns(): void {
    const { horns, head } = this.to.m, on = [B.head] as const;
    for (const side of horns ? [-1, 1] : []) {
      const [line, thick] = this.curves[horns!], places = this.beside(side, line), last = places.length - 1;
      this.hide.tube(places.map((at, i) => ({ at, w: thick * head * (1 - 0.72 * i / last), on })),
        { sides: 3, ink: Coat.horn, under: 0.2 });
      if (horns === 'antlers') { this.tines(side, places[1]!); }
    }
  }
  // Wide apart, with one tine over the brow and one fork, each thick enough to be seen from far off.
  private tines(side: number, fork: V): void {
    const { horn, head, broad: half } = this.to.m, long = horn / head, on = [B.head] as const;
    const [root, brow, tip] = this.beside(side, [[-0.1, half + long * 0.1, half * 0.5 + long * 0.15],
      [0.5, half + long * 0.38, half * 0.5 + long * 0.2], [0.3, half + long * 0.72, half * 0.5 + long * 0.62]]);
    this.hide.spike(root!, brow!, { w: head * 0.05, on });
    this.hide.spike(fork, tip!, { w: head * 0.055, on });
  }
  // Hair that stands along the neck, a thin ridge from the withers to between the ears.
  private mane(): void {
    const { m: { mane, high, deep, long, head }, nape, skull } = this.to, thick = head * 0.25;
    const along: readonly (readonly [V, Cut['on']])[] = [[[long / 2 - deep * 0.3, 0, high - 1], [B.chest]],
      [[long / 2 + deep * 0.12, 0, high + deep * 0.06], [B.chest, B.neck, 0.5]],
        [[nape[0] - thick, 0, nape[2] + thick], [B.neck, B.nape, 0.5]],
      [[skull[0] - thick * 0.3, 0, skull[2] + thick * 0.9], [B.head]]];
    this.hide.tube(along.map(([at, on], i) => ({ at, w: head * 0.07, d: mane * [0.5, 1, 1, 0.6][i]!, on })),
      { sides: 3, ink: Coat.mane, under: 0, start: 0.75 });
  }
  private tail(): void {
    const { tail: places, m: { brush, tail } } = this.to, wide = brush;
    if (!tail) { return; }
    const on: readonly Cut['on'][] = [[B.rump, B.tail, 0.5], [B.tail, B.tail + 1, 0.5], [B.tail + 1, B.tail + 2, 0.5],
      [B.tail + 2]];
    const ink = this.to.m.foot === 'hoof' ? Coat.mane : Coat.hide;
    this.hide.tube(places.map((at, i) => ({ at, w: wide * [0.55, 1, 0.9, 0.22][i]!, on: on[i]! })),
      { sides: brush < 3 ? 3 : 4, ink });
  }
  private leg({ first, places: [top, knee, heel, end] }: Limb, hind: boolean): void {
    const { m: { limb, high, deep, foot } } = this.to, t = limb * 2.4 * Math.sqrt(high / 52), body = hind ? B.rump
      : B.chest;
    const y = top[1], side = Math.sign(y), slim = foot === 'hoof' ? 0.72 : foot === 'pad' ? 1.14 : 0.92,
      flank = this.flank[hind ? 0 : 1];
    // On a low animal the first section would fall below the next one if it
    // started halfway down the belly. Keep the root above the joint.
    const root = high * (hind ? this.to.m.croup : 1) - Math.min(deep * 0.5, high * 0.29);
    const wide = Math.min(deep, high * 0.56) * (hind ? 0.34 : 0.27), low = foot === 'hoof' ? high * 0.06 : t * 0.58,
      into = t * 1.2;
    // It grows out of the flank: as wide as that where it begins, within its skin, and out of it only below.
    this.hide.tube([
      { at: [top[0], side * (flank * 0.97 - into), root], w: into, d: wide,
        on: [body, first, 0.35] },
      { at: [top[0] + (knee[0] - top[0]) * 0.45, (y + side * (flank - t * 1.35)) / 2,
        top[2] + (knee[2] - top[2]) * 0.58], w: t * 1.35, d: wide * 0.84, on: [body, first, 0.85] },
      { at: knee, w: t * 1.05, d: t * (hind ? 1.7 : 1.45), on: [first, first + 1, 0.5] },
      { at: heel, w: t * slim * 0.8, d: t * slim, on: [first + 1, first + 2, 0.5] },
      { at: [end[0], y, low], w: t * slim * 0.72, d: t * slim * 0.72, on: [first + 2] }],
        { sides: 5, start: 0.25, under: 0, ends: [false, false] });
    this.foot(end, t, first + 2);
  }
  private foot([x, y]: V, t: number, bone: number): void {
    const { foot, high } = this.to.m, on = [bone] as const, hoof = foot === 'hoof';
    if (foot === 'pad') {
      this.hide.tube([{ at: [x, y, t * 1.15], w: t * 0.92, on }, { at: [x, y, 0], w: t * 1.14, on }],
        { sides: 5, ink: Coat.bare, ends: [false, true] });
      return;
    }
    if (hoof) {
      this.hide.tube([{ at: [x, y, high * 0.085], w: t * 0.65, on },
        { at: [x + t * 0.35, y, 0], w: t * 0.92, d: t * 1.2, on }],
        { sides: 4, start: 0.5, ink: Coat.bare, under: 0, ends: [false, true] });
      return;
    }
    // A paw lies along the floor, its toes a little broader than its heel.
    this.hide.tube([{ at: [x - t * 0.8, y, t * 0.7], w: t * 0.9, d: t * 0.8, on },
      { at: [x + t * 2, y, t * 0.36], w: t * 1.25, d: t * 0.38, on }],
      { sides: 4, start: 0.5, under: 0.2 });
  }
}
