import { Space, type V } from './space';

// What a corner of a mesh hangs on: a bone, or two and how much of the second. on: the place within the limb that it is
// round about, which lies as the floor does, where the corner itself is seen as round.
export interface Hung { on: V; bones: readonly [number, number?, number?] }
// A corner: where it is at rest, in hundredths of a square; its colour, by number (Ink); and how much light reaches it
// past what it lies close to, 1 being all.
// traits: the numbers of a face that move it (Trait), each with how far it goes at 1, and at most two of them.
export interface Corner extends Hung { at: V; ink: number; dark?: number; traits?: readonly (readonly [number, V])[] }
// A ring of corners about a limb: so wide across and so deep, pushed forward so far; dark: the same, by the way out.
export interface Hoop extends Hung { r: V; f: V; w: number; d: number; push?: number; ink: number;
  dark?: (out: V) => number }
// A mesh as it is given to whoever draws it: for each corner its place, what it is round about, which way it is turned;
// then its bones, how much of the second, its colour and its light; then two ways
// it may be moved by the numbers of a face, with those numbers. Three corners to a face, and two to a wire.
export interface Made { corners: Float32Array<ArrayBuffer>; faces: Uint16Array<ArrayBuffer>; many: number;
  wires: Uint16Array<ArrayBuffer>; parts: Readonly<Record<string,
    readonly [from: number, many: number, open: boolean]>> }

// Meshes, put together by hand of as few faces as will do. What has one place and one number is smooth, and so looks
// round whatever few sides it has.
export class Mesh {
  static readonly wide = 22;
  private readonly corners: (Corner & { of: number })[] = [];
  private readonly faces: [number, number, number][] = [];
  private of = 0;
  private readonly parts: Record<string, [number, number, boolean]> = {};
  get many(): number { return this.faces.length; }
  // Makes a part of its own, which may be worn or not. open: with an inner side to be seen, as a sleeve has.
  part(name: string, make: () => void, open = false): void {
    const from = this.faces.length;
    this.of++;
    make();
    this.parts[name] = [from, this.faces.length - from, open];
  }
  // What is made from now on is smooth in itself, and has an edge against what was made before.
  apart(): this { this.of++; return this; }
  corner(corner: Corner): number { return this.corners.push({ ...corner, of: this.of }) - 1; }
  // Has a corner hang on other bones than it was made with.
  hang(corner: number, bones: Hung['bones']): void { this.corners[corner] = { ...this.corners[corner]!, bones }; }
  face(...corners: [number, number, number]): void { this.faces.push(corners); }
  // start: how far about the first corner is, of the way from one to the next.
  hoop({ on, r, f, w, d, push = 0, ink, bones, dark }: Hoop, n: number, start = 0): number[] {
    // A few sides lie within the round they stand for, and so are set a little out.
    const out = (1 + 1 / Math.cos(Math.PI / n)) / 2;
    return Array.from({ length: n }, (_, i) => {
      const t = (i + start) / n * 2 * Math.PI, way: V = Space.plus(Space.plus([0, 0, 0], r, Math.cos(t)), f,
        Math.sin(t));
      const at = Space.plus(Space.plus(on, r, Math.cos(t) * w * out), f, Math.sin(t) * d * out + push);
      return this.corner({ at, on, bones, ink, dark: dark?.(way) });
    });
  }
  // The skin from one ring to the next. open: the sides that are left open.
  tube(a: readonly number[], b: readonly number[], open: readonly number[] = []): void {
    for (const [i, one] of a.entries()) {
      if (open.includes(i)) { continue; }
      const k = (i + 1) % a.length;
      this.face(one, b[i]!, a[k]!);
      this.face(a[k]!, b[i]!, b[k]!);
    }
  }
  // A ring shut by a point, or by nothing but itself.
  shut(ring: readonly number[], point?: number): void {
    const n = ring.length, own = point === undefined;
    for (let i = own ? 1 : 0; i < (own ? n - 1 : n); i++) { this.face(point ?? ring[0]!, ring[i]!,
      ring[(i + 1) % n]!); }
  }
  // Which way each corner is turned: as all the faces about its place are, each by how wide it opens there.
  private ways(): V[] {
    const sums: Record<string, V> = {}, key = ({ at, of }: Corner & { of: number }): string =>
      `${of} ${at.map(n => n.toFixed(2)).join()}`;
    for (const face of this.faces) {
      const [a, b, c] = [this.corners[face[0]]!, this.corners[face[1]]!, this.corners[face[2]]!];
      const way = Space.unit(Space.cross(Space.from(a.at, b.at), Space.from(a.at, c.at)));
      // Turned outward, whichever way about its corners were told.
      const middle = Space.plus(Space.plus(Space.from(a.on, a.at), Space.from(b.on, b.at)), Space.from(c.on, c.at));
      const out = Space.dot(way, middle) < 0 ? -1 : 1;
      // And its corners told so from now on that the card knows its outer side from its inner.
      if (out > 0) { face.reverse(); }
      for (const [i, n] of face.entries()) {
        const own = this.corners[n]!, [p, q] = [1, 2].map(k =>
          Space.unit(Space.from(own.at, this.corners[face[(i + k) % 3]!]!.at)));
        const wide = Math.acos(Math.max(-1, Math.min(1, Space.dot(p!, q!)))), at = key(own);
        sums[at] = Space.plus(sums[at] ?? [0, 0, 0], way, out * wide);
      }
    }
    return this.corners.map(c => Space.unit(sums[key(c)] ?? Space.up));
  }
  made(): Made {
    const ways = this.ways(), corners = new Float32Array(this.corners.length * Mesh.wide);
    for (const [n, { at, on, bones: [one, two = one, part = 0], ink, dark = 1,
      traits = [] }] of this.corners.entries()) {
      const moves = [0, 1].flatMap(i => traits[i] ? [...traits[i][1], traits[i][0]] : [0, 0, 0, 0]);
      corners.set([...at, ...on, ...ways[n]!, one, two, part, ink, dark, ...moves], n * Mesh.wide);
    }
    const wires = this.faces.flatMap(([a, b, c]) => [a, b, b, c, c, a]);
    return { corners, faces: Uint16Array.from(this.faces.flat()), many: this.faces.length,
      wires: Uint16Array.from(wires),
      parts: this.parts };
  }
}
