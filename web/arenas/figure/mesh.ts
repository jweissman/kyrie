import { Ink } from './inks';
import { Space, type V } from './space';

// What a corner of a mesh hangs on: a bone, or two and how much of the second. on: the place within the limb that it is
// round about, which lies as the floor does, where the corner itself is seen as round.
export interface Hung { on: V; bones: readonly [number, number?, number?] }
// A corner: where it is at rest, in hundredths of a square; its colour, by number (Ink); and how much light reaches it
// past what it lies close to, 1 being all.
// traits: the numbers of a face that move it (Trait), each with how far it goes at 1, and at most two of them.
export interface Corner extends Hung { at: V; ink: number; dark?: number; traits?: readonly (readonly [number, V])[] }
// A ring of corners about a limb: so wide across and so deep, pushed forward so far. dark: how much light reaches all
// of it; inner: a way in which it is darker, and by how much, or both that and the other.
export interface Hoop extends Hung { r: V; f: V; w: number; d: number; push?: number; ink: number; dark?: number;
  inner?: readonly [way: V, by: number, both?: boolean] }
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
  private static readonly dyed: readonly number[] = [Ink.cloth, Ink.hose, Ink.cloak, Ink.hood];
  readonly corners: (Corner & { of: number })[] = [];
  private readonly faces: [number, number, number][] = [];
  // The part that each face is of, and the rings that closed limbs and trunks go between, by their parts.
  private readonly owns: string[] = [];
  readonly limbs: { of: string; a: readonly number[]; b: readonly number[] }[] = [];
  private readonly joined = new Set<readonly number[]>();
  private now = '';
  private of = 0;
  private readonly open: Record<string, boolean> = {};
  get many(): number { return this.faces.length; }
  // Makes a part of its own, which may be worn or not. open: with an inner side to be seen, as a sleeve has.
  part(name: string, make: () => void, open = false): void {
    this.of++;
    this.within(name, make, open);
  }
  // What is made in it is another part, and smooth with what is round it: as the shoulders of a coat, which a cloak
  // hides.
  within(name: string, make: () => void, open = this.open[this.now]): void {
    const before = this.now;
    this.now = name;
    this.open[name] = !!open;
    make();
    this.now = before;
  }
  // What is made from now on is smooth in itself, and has an edge against what was made before.
  apart(): this { this.of++; return this; }
  corner(corner: Corner): number { return this.corners.push({ ...corner, of: this.of }) - 1; }
  told(corner: number): Corner { return this.corners[corner]!; }
  // The faces of a part, each by its three corners.
  faced(part: string): (readonly [number, number, number])[] { return this.faces.filter((_,
  n) => this.owns[n] === part); }
  // Has a corner hang on other bones than it was made with.
  hang(corner: number, bones: Hung['bones']): void { this.corners[corner] = { ...this.corners[corner]!, bones }; }
  // Has it told as round about another place, by which its outer side is known.
  about(corner: number, on: V): void { this.corners[corner] = { ...this.corners[corner]!, on }; }
  // Has it in another colour.
  dye(corner: number, ink: number): void { this.corners[corner] = { ...this.corners[corner]!, ink }; }
  face(...corners: [number, number, number]): void { this.faces.push(corners); this.owns.push(this.now); }
  // start: how far about the first corner is, of the way from one to the next.
  hoop({ on, r, f, w, d, push = 0, ink, bones, dark = 1, inner = [Space.up, 0] }: Hoop, n: number,
  start = 0): number[] {
    // A few sides lie within the round they stand for, and so are set a little out.
        const out = (1 + 1 / Math.cos(Math.PI / n)) / 2, [to, by, both] = inner;
    return Array.from({ length: n }, (_, i) => {
      const t = (i + start) / n * 2 * Math.PI, way: V = Space.plus(Space.plus([0, 0, 0], r, Math.cos(t)), f,
        Math.sin(t));
      const at = Space.plus(Space.plus(on, r, Math.cos(t) * w * out), f, Math.sin(t) * d * out + push);
      const toward = Space.dot(way, to);
      return this.corner({ at, on, bones, ink, dark: dark * (1 - by
        * Math.max(0, both ? Math.abs(toward) * 2 - 1 : toward)) });
    });
  }
  // The skin from one ring to the next. sides: those of them that are drawn, where not all are.
  tube(a: readonly number[], b: readonly number[], sides?: readonly number[]): void {
    this.limbs.push({ of: this.now, a, b });
    for (const [i, one] of a.entries()) {
      if (sides && !sides.includes(i)) { continue; }
      const k = (i + 1) % a.length;
      this.face(one, b[i]!, a[k]!);
      this.face(a[k]!, b[i]!, b[k]!);
    }
  }
  // The cloth from one row to the next, which does not go all the way round.
  sheet(a: readonly number[], b: readonly number[]): void {
    for (let i = 1; i < a.length; i++) {
      this.face(a[i - 1]!, b[i - 1]!, a[i]!);
      this.face(a[i]!, b[i - 1]!, b[i]!);
    }
  }
  // A ring shut by a point, or by nothing but itself.
  shut(ring: readonly number[], point?: number): void {
    const n = ring.length, own = point === undefined;
    for (let i = own ? 1 : 0; i < (own ? n - 1 : n); i++) { this.face(point ?? ring[0]!, ring[i]!,
      ring[(i + 1) % n]!); }
  }
  // On a folded surface like the fingers or the underside of a beard a single centre cannot
  // distinguish inside from outside. Carry the first triangle's winding across shared edges.
  skin(name: string, make: () => void, open = false): void {
    const start = this.faces.length;
    this.part(name, make, open);
    const faces = this.faces.slice(start), edges = new Map<number, number[]>(), base = this.corners.length;
    for (const [n, face] of faces.entries()) {
      for (const [i, a] of face.entries()) {
        const b = face[(i + 1) % 3]!, key = Math.min(a, b) * base + Math.max(a, b);
        const pair = edges.get(key) ?? [];
        pair.push(n);
        edges.set(key, pair);
      }
    }
    const seed = faces[0]!, stack = [0];
    if (this.outside(seed) > 0) { seed.reverse(); }
    this.joined.add(seed);
    while (stack.length) {
      const face = faces[stack.pop()!]!;
      for (const [i, a] of face.entries()) {
        const b = face[(i + 1) % 3]!, key = Math.min(a, b) * base + Math.max(a, b);
        for (const other of edges.get(key)!) {
          const next = faces[other]!;
          if (this.joined.has(next)) { continue; }
          if (next[(next.indexOf(a) + 1) % 3] === b) { next.reverse(); }
          this.joined.add(next);
          stack.push(other);
        }
      }
    }
  }
  private outside(face: number[], normal?: V): number {
    const [a, b, c] = [this.corners[face[0]!]!, this.corners[face[1]!]!, this.corners[face[2]!]!];
    const way = normal ?? Space.cross(Space.from(a.at, b.at), Space.from(a.at, c.at));
    const middle = Space.plus(Space.plus(Space.from(a.on, a.at), Space.from(b.on, b.at)), Space.from(c.on, c.at));
    return Space.dot(way, middle) < 0 ? -1 : 1;
  }
  private static key({ at,
    of }: Corner & { of: number }): string { return `${of} ${at.map(n => n.toFixed(2)).join()}`; }
  // Cloth takes its dye a little unevenly, and the same from one time to the next.
  private static uneven(n: number, ink: number): number {
    return Mesh.dyed.includes(ink) ? 1 + ((n * 0.618) % 1 - 0.5) * 0.1 : 1;
  }
  // Which way each corner is turned: as all the faces about its place are, each by how wide it opens there.
  private ways(): V[] {
    const sums: Record<string, V> = {};
    for (const face of this.faces) {
      const [a, b, c] = [this.corners[face[0]]!, this.corners[face[1]]!, this.corners[face[2]]!];
      const way = Space.unit(Space.cross(Space.from(a.at, b.at), Space.from(a.at, c.at)));
      // Turned outward, whichever way about its corners were told.
      const out = this.joined.has(face) ? -1 : this.outside(face, way);
      // And its corners told so from now on that the card knows its outer side from its inner.
      if (out > 0) { face.reverse(); }
      for (const [i, n] of face.entries()) {
        const own = this.corners[n]!, [p, q] = [1, 2].map(k =>
          Space.unit(Space.from(own.at, this.corners[face[(i + k) % 3]!]!.at)));
        const wide = Math.acos(Math.max(-1, Math.min(1, Space.dot(p!, q!)))), at = Mesh.key(own);
        sums[at] = Space.plus(sums[at] ?? [0, 0, 0], way, out * wide);
      }
    }
    return this.corners.map(c => Space.unit(sums[Mesh.key(c)] ?? Space.up));
  }
  made(): Made {
    const ways = this.ways(), corners = new Float32Array(this.corners.length * Mesh.wide);
    for (const [n, { at, on, bones: [one, two = one, part = 0], ink, dark = 1,
      traits = [] }] of this.corners.entries()) {
      const moves = [0, 1].flatMap(i => traits[i] ? [...traits[i][1], traits[i][0]] : [0, 0, 0, 0]);
      corners.set([...at, ...on, ...ways[n]!, one, two, part, ink, dark * Mesh.uneven(n, ink), ...moves],
        n * Mesh.wide);
    }
    // The faces of a part lie together, whenever they were made.
    const names = [...new Set(this.owns)], parts: Record<string, [number, number, boolean]> = {};
    const faces = names.flatMap(name => this.faces.filter((_, n) => this.owns[n] === name));
    for (const name of names) {
      const from = Object.values(parts).reduce((sum, [, many]) => sum + many, 0);
      parts[name] = [from, this.owns.filter(own => own === name).length, !!this.open[name]];
    }
    return { corners, faces: Uint16Array.from(faces.flat()), many: faces.length, parts,
      wires: Uint16Array.from(faces.flatMap(([a, b, c]) => [a, b, b, c, c, a])) };
  }
}
