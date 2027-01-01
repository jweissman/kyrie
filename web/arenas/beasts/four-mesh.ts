import { Space, type V } from '../figure/space';
import { Coat, type Cut, type Hide } from './hide';
import type { Four } from './kinds';
import type { Limb } from './rig';

// The bones of a beast on four legs, by number: its haunches, its chest, its neck in two, its head and its jaw, three
// lengths of tail, and three to a leg: the two behind first, and the left of each first.
export const FourBone = { rump: 0, chest: 1, neck: 2, nape: 3, head: 4, jaw: 5, tail: 6, leg: 9 } as const;
const B = FourBone;

// Where the joints of one are, from its measures.
export class FourFrame {
  readonly hip: V;
  readonly back: V;
  readonly withers: V;
  readonly neck: V;
  readonly nape: V;
  readonly skull: V;
  readonly face: V;
  readonly tail: readonly [V, V, V, V];
  readonly limbs: readonly Limb[];
  constructor(readonly m: Four) {
    const { high, long, deep, croup, neck, rise, droop, head, tail } = m, half = long / 2, hips = high * croup;
    this.hip = [-half, 0, hips - deep * 0.42];
    this.back = [0, 0, (high + hips) / 2 - deep * 0.4];
    this.withers = [half, 0, high - deep * 0.42];
    this.neck = [half + deep * 0.16, 0, high - deep * 0.34];
    const up = (at: V, by: number, far: number): V => [at[0] + Math.cos(by) * far, 0, at[2] + Math.sin(by) * far];
    this.nape = up(this.neck, rise * 0.85, neck * 0.55);
    this.skull = up(this.nape, rise * 1.15, neck * 0.45);
    this.face = up(this.skull, rise - droop, head);
    const root: V = [-half - deep * 0.3, 0, hips - deep * 0.14], hangs = m.foot === 'hoof' ? -1.25 : -0.8;
    const one = up(root, Math.PI - hangs * 0.75, tail * 0.34), two = up(one, Math.PI - hangs, tail * 0.33);
    this.tail = [root, one, two, up(two, Math.PI - hangs * 0.8, tail * 0.33)];
    this.limbs = [-1, 1].flatMap(s => [this.hind(s)]).concat([-1, 1].map(s => this.fore(s)));
  }
  private get side(): number { return this.m.girth * 0.5 - this.m.limb * 3; }
  private hind(side: number): Limb {
    const { high, long, croup } = this.m, x = -long / 2, y = side * this.side, h = high * croup, paw = this.m.foot === 'paw';
    return { first: B.leg + (side < 0 ? 0 : 3), bend: 1, places: [[x - 0.01 * h, y, h * 0.72], [x + h * 0.1, y, h * 0.48],
      [x - h * 0.09, y, h * (paw ? 0.24 : 0.3)], [x - h * 0.05, y, 0]] };
  }
  private fore(side: number): Limb {
    const { high, long } = this.m, x = long / 2, y = side * this.side, paw = this.m.foot === 'paw';
    return { first: B.leg + (side < 0 ? 6 : 9), bend: -1, places: [[x + 0.04 * high, y, high * 0.66], [x - high * 0.05, y, high * 0.5],
      [x + high * 0.01, y, high * (paw ? 0.15 : 0.27)], [x + high * 0.02, y, 0]] };
  }
}

// A beast on four legs in the round, from its measures: one skin from its rump to its nape, a head and a jaw set on that,
// four legs of three lengths, and a tail.
export class FourMesh {
  constructor(private readonly hide: Hide, private readonly to: FourFrame) {
    this.trunk();
    this.head();
    this.jaw();
    this.ears();
    this.horns();
    if (to.m.mane) { this.mane(); }
    this.tail();
    for (const [i, limb] of to.limbs.entries()) { this.leg(limb, i < 2); }
  }
  // How wide and how deep its trunk is at its hips and at its shoulders, where its legs grow out of it.
  private get flank(): readonly [hind: number, fore: number] { const { girth } = this.to.m; return [girth * 0.45, girth * 0.5]; }
  // Its back is told by its own line, which goes from its croup over its loins to its hump; and its belly by how deep it is
  // under that.
  private trunk(): void {
    const { m, neck, nape, skull } = this.to, { high, long, girth, deep, croup, waist, hump, head, broad } = m, half = long / 2;
    const w = girth / 2, top = (x: number): number => high * (croup + (1 - croup) * Math.min(1, x / long + 0.5));
    const cut = (x: number, wide: number, thick: number, [on, over]: readonly [Cut['on'], number]): Cut => {
      const d = thick * deep / 2 + over / 2;
      return { at: [x, 0, top(x) + over - d], w: wide * w, d, on };
    };
    const thin = head * broad, slant = m.rise * 0.5, low = deep * 0.38;
    const chest: V = [half + deep * 0.1 + Math.sin(Math.max(0, slant)) * low, 0, (neck[2] + high - deep / 2 + hump * 0.4) / 2];
    this.hide.tube([
      cut(-half - deep * 0.36, 0.36, 0.4, [[B.rump], -deep * 0.2]), cut(-half - deep * 0.14, 0.82, 0.78, [[B.rump], -deep * 0.04]),
      cut(-half + deep * 0.16, 0.92, (waist + 0.92) / 2, [[B.rump], 0]), cut(-long * 0.08, 0.8, waist, [[B.rump, B.chest, 0.5], -deep * 0.02]),
      cut(half - long * 0.27, 0.98, 1, [[B.chest], hump * 0.5]), cut(half - deep * 0.02, 0.94, 1, [[B.chest], hump]),
      { at: chest, w: w * 0.66, d: low, on: [B.chest, B.neck, 0.4], tilt: slant },
      { at: nape, w: thin * 1.05, d: thin * 1.45, on: [B.neck, B.nape, 0.5] },
      { at: skull, w: thin * 0.92, d: thin * 1.05, on: [B.nape, B.head, 0.6] }], { sides: 8, start: 0.5, under: 0.5 });
  }
  // A place on the head: so far along it, and so far over it, each in parts of how long it is.
  private on(along: number, over = 0, side = 0): V {
    const { skull, face, m: { head } } = this.to, u = Space.unit(Space.from(skull, face));
    return [skull[0] + (u[0] * along - u[2] * over) * head, side * head, skull[2] + (u[2] * along + u[0] * over) * head];
  }
  private head(): void {
    const { snout, jaw, head, broad: half } = this.to.m, on = [B.head] as const, brow = 1 - snout;
    const thin = 0.08 + 0.1 * jaw;
    const cut = (along: number, over: number, w: number, d: number, ink?: number): Cut =>
      ({ at: this.on(along, over), w: w * head, d: d * head, on, ...ink !== undefined && { ink } });
    this.hide.tube([cut(-0.16, 0.02, half * 0.55, half * 0.62), cut(0.04, 0.03, half, half * 0.95), cut(brow * 0.72, 0.04, half * 0.94, half * 0.86),
      cut(brow, 0, thin * 1.15, thin * 1.12), cut(1, -0.02, thin * 0.8, thin * 0.72, Coat.bare)], { sides: 6, under: 0.35 });
    for (const side of [-1, 1]) {
      const [x, , z] = this.on(brow * 0.8, half * 0.42);
      this.hide.eye([x, side * half * head * 0.8, z], [0.45, side, 0.55], head * 0.06, { on: B.head });
    }
  }
  private jaw(): void {
    const { snout, jaw, head, broad: half } = this.to.m, brow = 1 - snout, thin = 0.06 + 0.1 * jaw;
    const cut = (along: number, over: number, w: number, d: number): Cut =>
      ({ at: this.on(along, over), w: w * head, d: d * head, on: [B.jaw], ink: Coat.under });
    this.hide.tube([cut(brow * 0.4, -half * 0.75, half * 0.6, half * 0.4), cut(brow * 1.05, -0.05 - thin, thin * 1.05, thin * 0.55),
      cut(0.88, -0.05 - thin * 0.8, thin * 0.6, thin * 0.32)], { sides: 4, start: 0.5, under: 0.3, ends: [false, true] });
  }
  private ears(): void {
    const { ear, ears, head, broad: half } = this.to.m, long = ear / head;
    if (!ear) { return; }
    for (const side of [-1, 1]) {
      const at = (along: number, over: number, out: number): V => this.on(along, over, side * out);
      const root = half * 0.62, by = { up: 0.15, round: 0.2, side: 0.85 }[ears], rise = ears === 'side' ? 0.3 : 1;
      const edge = ears === 'round'
        ? [at(0.02, half * 0.85, half * 0.4), at(-0.02, half * 0.9 + long, half * 0.5), at(-0.04, half * 0.9 + long * 1.1, half * 0.5 + long),
          at(-0.04, half * 0.7 + long * 0.5, half * 0.7 + long * 1.2), at(-0.02, half * 0.55, half * 0.85)]
        : [at(0.1, half * 0.72, root * 0.6), at(-0.03, half * 0.62 + long * rise, root + long * by), at(-0.1, half * 0.55, root + 0.06)];
      this.hide.flap(edge, [[B.head]], { thick: head * 0.05, dark: 0.85 });
    }
  }
  private horns(): void {
    const { horn, horns, head, broad: half } = this.to.m, { hide } = this, long = horn / head, on = [B.head] as const;
    for (const side of horns ? [-1, 1] : []) {
      const at = (along: number, over: number, out: number): V => this.on(along, over, side * out);
      const curve = (places: readonly V[], w: number): void => {
        hide.tube(places.map((p, i) => ({ at: p, w: w * (1 - 0.72 * i / (places.length - 1)), on, ink: Coat.horn })), { sides: 3, under: 0.2 });
      };
      if (horns === 'tusks') {
        curve([at(0.72, -0.1, 0.11), at(0.8, -0.02, 0.11 + long * 0.5), at(0.78, long * 0.75, 0.13 + long * 0.45)], head * 0.045);
      } else if (horns === 'bull') {
        curve([at(0.02, half * 0.7, half * 0.5), at(0.02, half * 0.85, half * 0.6 + long * 0.55), at(0.12, half * 0.7 + long * 0.6, half * 0.6 + long * 0.85)], head * 0.07);
      } else if (horns === 'ram') {
        curve([at(0.05, half * 0.8, half * 0.4), at(-0.25, half + long * 0.25, half * 0.7), at(-0.35, -long * 0.1, half + long * 0.15),
          at(0, -long * 0.3, half + long * 0.3)], head * 0.1);
      } else {
        // Wide apart, with one tine over the brow and one fork, each thick enough to be seen from far off.
        const beam = [at(0, half * 0.7, half * 0.4), at(-0.3, half + long * 0.3, half * 0.5 + long * 0.45), at(-0.1, half + long * 0.8, half * 0.5 + long * 0.66)];
        curve(beam, head * 0.075);
        hide.spike(at(-0.1, half + long * 0.1, half * 0.5 + long * 0.15), at(0.5, half + long * 0.38, half * 0.5 + long * 0.2), { w: head * 0.05, on });
        hide.spike(beam[1]!, at(0.3, half + long * 0.72, half * 0.5 + long * 0.62), { w: head * 0.055, on });
      }
    }
  }
  // Hair that stands along the neck, a thin ridge from the withers to between the ears.
  private mane(): void {
    const { m: { mane, high, deep, long, head }, nape, skull } = this.to, thick = head * 0.25;
    const along: readonly (readonly [V, Cut['on']])[] = [[[long / 2 - deep * 0.3, 0, high - 1], [B.chest]],
      [[long / 2 + deep * 0.12, 0, high + deep * 0.06], [B.chest, B.neck, 0.5]], [[nape[0] - thick, 0, nape[2] + thick], [B.neck, B.nape, 0.5]],
      [[skull[0] - thick * 0.3, 0, skull[2] + thick * 0.9], [B.head]]];
    this.hide.tube(along.map(([at, on], i) => ({ at, w: head * 0.07, d: mane * [0.5, 1, 1, 0.6][i]!, on })), { sides: 3, ink: Coat.mane, under: 0, start: 0.75 });
  }
  private tail(): void {
    const { tail: places, m: { brush, tail } } = this.to, wide = brush;
    if (!tail) { return; }
    const on: readonly Cut['on'][] = [[B.rump, B.tail, 0.5], [B.tail, B.tail + 1, 0.5], [B.tail + 1, B.tail + 2, 0.5], [B.tail + 2]];
    const ink = this.to.m.foot === 'hoof' ? Coat.mane : Coat.hide;
    this.hide.tube(places.map((at, i) => ({ at, w: wide * [0.55, 1, 0.9, 0.22][i]!, on: on[i]! })), { sides: brush < 3 ? 3 : 4, ink });
  }
  private leg({ first, places: [top, knee, heel, end] }: Limb, hind: boolean): void {
    const { m: { limb, high, deep, foot } } = this.to, t = limb * 2.4 * Math.sqrt(high / 52), body = hind ? B.rump : B.chest;
    const y = top[1], side = Math.sign(y), hoof = foot === 'hoof', slim = hoof ? 0.62 : 0.82, flank = this.flank[hind ? 0 : 1];
    const wide = deep * (hind ? 0.34 : 0.27), low = Space.between(heel, end, hoof ? 0.74 : 0.55), into = t * 1.2;
    // It grows out of the flank: as wide as that where it begins, within its skin, and out of it only below.
    this.hide.tube([
      { at: [top[0], side * (flank * 0.97 - into), high * (hind ? this.to.m.croup : 1) - deep * 0.5], w: into, d: wide, on: [body, first, 0.35] },
      { at: [top[0] + (knee[0] - top[0]) * 0.45, (y + side * (flank - t * 1.35)) / 2, top[2] + (knee[2] - top[2]) * 0.45], w: t * 1.35, d: wide * 0.84, on: [body, first, 0.85] },
      { at: knee, w: t * 1.05, d: t * (hind ? 1.7 : 1.45), on: [first, first + 1, 0.5] },
      { at: heel, w: t * slim * 0.8, d: t * slim, on: [first + 1, first + 2, 0.5] },
      { at: [low[0], y, low[2]], w: t * slim * 0.72, d: t * slim * 0.72, on: [first + 2] }], { sides: 5, start: 0.25, under: 0, ends: [false, false] });
    this.foot(end, t, first + 2);
  }
  private foot([x, y]: V, t: number, bone: number): void {
    const { foot, high } = this.to.m, on = [bone] as const, hoof = foot === 'hoof';
    if (hoof) {
      this.hide.tube([{ at: [x, y, high * 0.085], w: t * 0.5, on }, { at: [x + t * 0.35, y, 0], w: t * 0.85, d: t, on }],
        { sides: 4, start: 0.5, ink: Coat.bare, under: 0, ends: [false, true] });
      return;
    }
    // A paw lies along the floor, its toes a little broader than its heel.
    this.hide.tube([{ at: [x - t * 0.8, y, t * 0.7], w: t * 0.9, d: t * 0.8, on }, { at: [x + t * 2, y, t * 0.36], w: t * 1.25, d: t * 0.38, on }],
      { sides: 4, start: 0.5, under: 0.2 });
  }
}
