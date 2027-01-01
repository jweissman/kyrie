import { Space, type V } from '../figure/space';
import { BirdBone as B, type BirdFrame } from './bird-frame';
import { Coat, type Cut, type Hide } from './hide';
import type { Limb } from './rig';
import { Wings } from './wings';

// A bird in the round, from its measures: one skin from its vent to its brow, a beak or a muzzle, a tail that is a
// fan or a length, two legs on their toes, and its wings.
export class BirdMesh {
  constructor(private readonly hide: Hide, private readonly to: BirdFrame) {
    this.trunk();
    if (to.m.beak) { this.beak(); } else { this.muzzle(); }
    this.crown();
    this.tail();
    for (const limb of to.legs) { this.leg(limb); }
    for (const side of to.m.arm ? [-1, 1] : []) { this.arm(side); }
    new Wings(hide, to.wing, to.m);
  }
  private trunk(): void {
    const { m: { girth, deep, head, broad, long, leg, tails, brush }, vent, hips, breast, neck, nape, skull } = this.to;
    const thin = head * broad, on = [B.body] as const, [across, thick] = tails === 'long'
      ? [brush * 0.96, brush * 0.96] : [girth * 0.15, deep * 0.15], back: V = [hips[0] - long * 0.28, 0,
      (hips[2] + vent[2]) / 2];
    this.hide.tube([{ at: vent, w: across, d: thick, on },
      { at: back, w: girth * 0.38, d: deep * 0.4, on },
        { at: [hips[0] + long * 0.06, 0, Math.max(hips[2], leg)], w: girth * 0.5, d: deep * 0.52, on },
      { at: breast, w: girth * 0.44, d: deep * 0.45, on, ink: Coat.hide },
      { at: neck, w: (girth * 0.3 + thin) / 2, d: (deep * 0.34 + thin) / 2, on: [B.body, B.neck, 0.5] },
      { at: nape, w: thin * 0.86, d: thin * 0.95, on: [B.neck, B.nape, 0.5] },
      { at: skull, w: thin * 0.95, d: thin, on: [B.nape, B.head, 0.7] },
      { ...this.cut([0.22, 0.05], [broad, broad * 0.98], B.head) },
      { ...this.cut([1 - this.to.m.snout, 0], [broad * 0.66, broad * 0.66], B.head) }],
    { sides: 7, start: 0.25, under: 0.2, belly: true });
  }
  // A place on the head: so far along it, over it and to a side, each in parts of how long it is.
  private on(along: number, over = 0, side = 0): V {
    const { skull, face, m: { head } } = this.to, u = Space.unit(Space.from(skull, face));
    return [skull[0] + (u[0] * along - u[2] * over) * head, side * head,
      skull[2] + (u[2] * along + u[0] * over) * head];
  }
  private cut([along, over]: readonly [number, number], [w, d]: readonly [number, number], bone: number): Cut {
    const { head } = this.to.m;
    return { at: this.on(along, over), w: w * head, d: d * head, on: [bone] };
  }
  // Thick where it leaves the brow and hooked at its end, as much as it is heavy.
  private beak(): void {
    const { snout, jaw, broad } = this.to.m, root = 1 - snout, thick = broad * (0.3 + 0.3 * jaw);
    const look = { sides: 4, ink: Coat.horn, under: 0.25 };
    this.hide.tube([this.cut([root - 0.04, 0.02], [thick, thick], B.head),
      this.cut([root + snout * 0.6, thick * 0.3], [thick * 0.62, thick * 0.7], B.head),
      this.cut([1, -thick * 0.9 * jaw], [thick * 0.12, thick * 0.2], B.head)], look);
    this.hide.tube([this.cut([root - 0.06, -thick * 0.8], [thick * 0.75, thick * 0.35], B.jaw),
      this.cut([root + snout * 0.6, -thick * 0.65], [thick * 0.3, thick * 0.16], B.jaw)], look);
  }
  private muzzle(): void {
    const { snout, jaw, broad } = this.to.m, root = 1 - snout, thick = broad * (0.4 + 0.3 * jaw);
    this.hide.tube([this.cut([root - 0.05, 0.02], [broad * 0.7, broad * 0.66], B.head),
      this.cut([root + snout * 0.5, 0.01], [thick, thick * 0.85], B.head),
      this.cut([1, -0.02], [thick * 0.72, thick * 0.6], B.head)], { sides: 6, under: 0.3 });
    this.hide.tube([this.cut([root * 0.5, -broad * 0.72], [broad * 0.6, broad * 0.4], B.jaw),
      this.cut([root + snout * 0.5, -thick * 1.05], [thick * 0.85, thick * 0.4], B.jaw),
      this.cut([0.95, -thick * 0.9], [thick * 0.55, thick * 0.24], B.jaw)],
        { sides: 4, start: 0.5, ink: Coat.under, under: 0.3 });
  }
  // Its eyes, and whatever stands on its head: ears, tufts or a comb.
  private crown(): void {
    const { head, broad, ear, horn, beak } = this.to.m, high = ear / head, { hide } = this;
    // What has tufts has the face of an owl as well: both its eyes before it, each in the middle of a pale round.
    const owl = ear > 0 && !!beak, [ahead, over, out] = owl ? [0.72, 0.34, 0.42] : [0.34, 0.36, 0.84];
    for (const side of [-1, 1]) {
      const at = this.on(ahead, broad * over, side * broad * out), to: V = owl ? [1, side * 0.42, 0.1]
        : [0.6, side, 0.25];
      if (owl) { hide.eye(at, to, head * 0.3, { on: B.head, high: 1.1, ink: Coat.under, lift: 0.5 }); }
      hide.eye(at, to, head * (owl ? 0.11 : 0.085), { on: B.head, high: 0.9, lift: owl ? 1.7 : 0.5 });
      if (ear) {
        hide.flap([this.on(0.24, broad * 0.72, side * broad * 0.3),
          this.on(0.1, broad * 0.8 + high, side * (broad * 0.6 + high * 0.35)),
          this.on(0, broad * 0.5, side * broad * 0.85)], [[B.head]], { thick: head * 0.04, dark: 0.8 });
      }
    }
    if (horn) {
      hide.flap([this.on(0.5, broad * 0.5), this.on(0.5, broad * 0.8 + horn / head * 0.7),
        this.on(0.2, broad * 0.9 + horn / head),
        this.on(-0.2, broad * 0.8 + horn / head * 0.8), this.on(-0.2, broad * 0.4)], [[B.head]],
          { ink: Coat.mane, thick: head * 0.05 });
    }
  }
  private tail(): void {
    const { tail: places, m: { brush, tail, tails, deep } } = this.to;
    if (!tail) { return; }
    if (tails === 'long') {
      const on: readonly Cut['on'][] = [[B.body, B.tail, 0.5], [B.tail, B.tail + 1, 0.5],
        [B.tail + 1, B.tail + 2, 0.5], [B.tail + 2]];
      this.hide.tube(places.map((at, i) => ({ at, w: brush * [1, 0.72, 0.42, 0.08][i]!, on: on[i]! })), { sides: 5 });
      return;
    }
    // A fan: narrow where it leaves the body, and of feathers that end side by side.
    const [root, , , end] = places, over = deep * 0.05;
    const edge = [[0, -0.3], [-0.34, 0], [-1, 0.86], [-0.5, 0.95], [0, 1], [0.5, 0.95], [1, 0.86], [0.34, 0]] as const;
    // A central pair of feathers gives the fan a profile even seen exactly edge on.
    this.hide.tube([{ at: root, w: brush * 0.35, d: deep * 0.1, on: [B.body, B.tail, 0.5] },
      { at: end, w: brush * 0.4, d: deep * 0.025, on: [B.tail] }], { sides: 4, under: 0.2 });
    this.hide.flap(edge.map(([out, far]): V => [root[0] + (end[0] - root[0]) * far, out * brush,
      root[2] + over * (1 - far) + (end[2] - root[2]) * far]),
      [[B.tail]], { ink: Coat.hide, dark: 0.78, thick: deep * 0.026 });
  }
  private arm(side: number): void {
    const { breast, m: { arm = 0, girth, deep, limb } } = this.to, y = side * girth * 0.4, on = [B.body] as const;
    const bend: V = [breast[0] + arm * 0.1, y * 1.15, breast[2] - deep * 0.3 - arm * 0.45];
    this.hide.tube([{ at: [breast[0], y, breast[2] - deep * 0.15], w: limb * 2.2, on }, { at: bend, w: limb * 1.3, on },
      { at: [bend[0] + arm * 0.45, y, bend[2] - arm * 0.1], w: limb * 0.9, on }], { sides: 4 });
    this.hide.spike([bend[0] + arm * 0.4, y, bend[2] - arm * 0.09], [bend[0] + arm * 0.62, y, bend[2] - arm * 0.3],
      { w: limb * 0.9, on });
  }
  private leg({ first, places: [top, knee, heel, end] }: Limb): void {
    const { m: { limb, deep, leg, beak }, hips } = this.to, t = limb * 1.5, skin = beak ? { ink: Coat.bare } : {};
    this.hide.tube([{ at: [hips[0], top[1] * 0.9, hips[2] - deep * 0.1], w: t * 1.7, d: deep * 0.3,
      on: [B.body, first, 0.4] },
      { at: knee, w: t * 1.25, d: t * 1.6, on: [first, first + 1, 0.5] },
        { at: heel, w: t * 0.62, on: [first + 1, first + 2, 0.5], ...skin },
      { at: [end[0], end[1], leg * 0.05], w: t * 0.56, on: [first + 2], ...skin }],
        { sides: 4, start: 0.5, under: 0, ends: [false, false] });
    for (const [ahead, out] of [[1, -0.5], [1.15, 0], [1, 0.5], [-0.7, 0]] as const) {
      const far = beak ? leg * 0.3 + limb * 2 : leg * 0.17 + limb * 2;
      this.hide.spike([end[0], end[1], t * 0.5], [end[0] + ahead * far, end[1] + out * far, t * 0.12],
        { w: t * 0.5, on: [first + 2], ink: beak ? Coat.bare : Coat.hide });
    }
  }
}
