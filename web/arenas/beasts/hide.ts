import { Ink } from '../figure/inks';
import type { Hung, Mesh } from '../figure/mesh';
import { Space, type V } from '../figure/space';

// What a beast is coloured in, by the same numbers as a person's (Ink): its hide, the lighter hide under it, what is
// bare of any, its mane and its ridges, its horn, teeth and claws, its eyes, and what it may have on or hold.
export const Coat = { hide: Ink.hair, under: Ink.hose, bare: Ink.skin, mane: Ink.trim, horn: Ink.white, eye: Ink.eye,
  wear: Ink.leather, iron: Ink.steel, wood: Ink.wood, bone: Ink.stone } as const;
// One cross-section of a part: where its middle is, how wide to either side and how deep, and the bones it hangs on.
// push: how far its skin is moved toward its front, which is up on a back and forward on a leg; tilt: which way it
// faces,
// by an angle up from straight ahead, where that is not the way from the last to the next.
export interface Cut { at: V; w: number; d?: number; on: Hung['bones']; ink?: number; dark?: number; push?: number; tilt?: number }
// How a part is skinned. sides: how many; ends: whether it is shut at each; under: how much darker its lower side is;
// belly: that
// is in its lighter hide.
export interface Skin { sides?: number; ink?: number; under?: number; ends?: readonly [boolean,
  boolean]; start?: number; belly?: boolean }

// The skin of beasts, by a few cross-sections to a part (DR-714), on the mesh that people are made in.
export class Hide {
  constructor(readonly mesh: Mesh) {}
  // A part through its cuts, each square to the way from the one before it to the one after.
  tube(cuts: readonly Cut[],
    { sides = 6, ink = Coat.hide, under = 0.4, ends = [true, true], start = 0, belly = false }: Skin = {}): number[][] {
    const { mesh } = this;
    mesh.apart();
    const all = { sides, ink, under, start, belly }, rings = cuts.map((_, i) => this.ring(cuts, i, all));
    for (let i = 1; i < rings.length; i++) { mesh.tube(rings[i - 1]!, rings[i]!); }
    for (const [end, i] of [[0, 0], [1, rings.length - 1]] as const) {
      if (!ends[end]) { continue; }
      // What shuts it is turned away from the cut before.
      const edge = this.ring(cuts, i, all), from = cuts[end ? i - 1 : 1]!.at;
      for (const n of edge) { mesh.about(n, from); }
      mesh.shut(edge);
    }
    return rings;
  }
  private ring(cuts: readonly Cut[], i: number, { sides, ink, under, start, belly }: Required<Omit<Skin,
    'ends'>>): number[] {
    const { at, w, d = w, on, dark = 1, push = 0, ...own } = cuts[i]!, [r, f] = Hide.square(cuts, i);
    const ring = this.mesh.hoop({ on: at, r, f, w, d, push, bones: on, ink: own.ink ?? ink, dark,
      inner: [[0, 0, -1], under] }, sides, start);
    for (const n of belly ? ring : []) {
      if (this.mesh.told(n).at[2] < at[2] - d * 0.3) { this.mesh.dye(n, Coat.under); }
    }
    return ring;
  }
  private static square(cuts: readonly Cut[], i: number): readonly [V, V] {
    const { tilt } = cuts[i]!, u = tilt === undefined
      ? Space.unit(Space.from(cuts[Math.max(0, i - 1)]!.at, cuts[Math.min(cuts.length - 1, i + 1)]!.at))
      : [Math.cos(tilt), 0, Math.sin(tilt)] as const;
    const r = Space.square([0, 1, 0], u);
    return [r, Space.cross(u, r)];
  }
  // A thing that comes to a point: a horn, a tooth, a claw, a tine.
  spike(from: V, to: V,
    { w, on, ink = Coat.horn, sides = 3 }: { w: number; on: Hung['bones']; ink?: number; sides?: number }): void {
    const { mesh } = this, u = Space.unit(Space.from(from, to)),
      r = Space.square(Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u);
    mesh.apart();
    const ring = mesh.hoop({ on: from, r, f: Space.cross(u, r), w, d: w, bones: on, ink }, sides);
    mesh.shut(ring, mesh.corner({ at: to, on: from, bones: on, ink }));
  }
  // A flat thing seen from both sides, as an ear or a wing is: its edge told in order from its root.
  flap(places: readonly V[], on: readonly Hung['bones'][],
    { ink = Coat.hide, dark = 1, thick = 0.8 }: { ink?: number; dark?: number; thick?: number } = {}): void {
    const { mesh } = this, [a, b, c] = places as [V, V, V],
      way = Space.unit(Space.cross(Space.from(a, b), Space.from(a, c)));
    for (const side of [1, -1]) {
      mesh.apart();
      const all = places.map((p,
        i) => mesh.corner({ at: Space.plus(p, way, side * thick / 2), on: Space.plus(p, way, -side * 9),
        bones: on[i % on.length]!, ink, dark: side > 0 ? dark : dark * 0.9 }));
      for (let i = 2; i < all.length; i++) { mesh.face(all[0]!, all[i - 1]!, all[i]!); }
    }
  }
  // An eye, a flat stone set in a head, which looks out the way it is told. high: how high it is for its width.
  eye(at: V, out: V, size: number,
    { on, ink = Coat.eye, high = 0.7, lift = 0.5 }: { on: number; ink?: number; high?: number; lift?: number }): void {
    const { mesh } = this, n = Space.unit(out), r = Space.square([-n[1], n[0], 0], n), u = Space.cross(n, r);
    mesh.apart();
    const all = ([[-1, 0], [0, 1], [1, 0],
      [0, -1]] as const).map(([x, y]) => mesh.corner({ on: Space.plus(at, n, -9), bones: [on], ink,
      at: Space.plus(Space.plus(Space.plus(at, n, size * lift), r, x * size), u, y * size * high) }));
    mesh.face(all[0]!, all[1]!, all[3]!);
    mesh.face(all[1]!, all[2]!, all[3]!);
  }
}
