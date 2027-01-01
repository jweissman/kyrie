export type V = readonly [x: number, y: number, z: number];
export type U = readonly [along: number, up: number];
// What a face is made of and belongs to: its stuff by number, its windows and storeys, a number of its own from 0 to
// 255 by which one house is not its neighbour, how far before the ground it lies, and the thing it is a part of.
// size: how long and how high the whole wall is that it is a piece of.
export interface How { stuff: number; windows?: number; storeys?: number; own?: number; lies?: number; thing: number;
  size?: U; out: V; smooth?: readonly V[] }

// Whoever takes the faces of buildings one by one, and how many they have.
export interface Faces { readonly faces: number; face(points: readonly V[], on: readonly U[], how: How): void }

// The corners and faces of so many buildings, as the card takes them: each corner its place, where on its wall or roof
// it is, how large that is, the way it faces, and what it is made of.
export class BuiltMesh {
  static readonly wide = 40;
  private room = new ArrayBuffer(BuiltMesh.wide * 4096);
  private floats = new Float32Array(this.room);
  private bytes = new Uint8Array(this.room);
  private words = new Uint32Array(this.room);
  private order = new Uint32Array(8192);
  many = 0;
  faces = 0;
  // From where to where it goes, and how high.
  readonly box: [number, number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity, 0];
  get corners(): Uint8Array { return this.bytes.subarray(0, this.many * BuiltMesh.wide); }
  get indices(): Uint32Array { return this.order.subarray(0, this.faces); }
  // A flat face with no corner turned inward, its corners in order round it either way. out: the side it is seen from.
  face(points: readonly V[], on: readonly U[], how: How): void {
    if (points.length < 3) { return; }
    const first = this.many, way = BuiltMesh.facing(points, how.out);
    this.fits(points.length, (points.length - 2) * 3);
    for (const [i, p] of points.entries()) { this.corner(p, on[i]!, how.smooth?.[i] ?? way, how); }
    for (let i = 2; i < points.length; i++) {
      this.order[this.faces++] = first;
      this.order[this.faces++] = first + i - 1;
      this.order[this.faces++] = first + i;
    }
  }
  private corner([x, y, z]: V, [u, v]: U, [nx, ny, nz]: V, how: How): void {
    const { box } = this, at = this.many++ * 10, to = at * 4;
    this.floats.set([x, y, z, u, v, how.size?.[0] ?? 0, how.size?.[1] ?? 0], at);
    for (const [i, n] of [nx, ny, nz].entries()) { this.bytes[to + 28 + i] = Math.round(n * 127) & 255; }
    this.bytes[to + 31] = how.lies ?? 0;
    this.bytes.set([how.stuff, how.windows ?? 0, how.storeys ?? 1, how.own ?? 0], to + 32);
    this.words[at + 9] = how.thing;
    [box[0], box[1], box[2], box[3], box[4]] = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x),
      Math.max(box[3], y), Math.max(box[4], z)];
  }
  private static facing([a, b, ...rest]: readonly V[], out: V): V {
    for (const c of rest) {
      const u = [b![0] - a![0], b![1] - a![1], b![2] - a![2]], v = [c[0] - a![0], c[1] - a![1], c[2] - a![2]];
      const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
      const long = Math.hypot(...n as [number, number, number]);
      if (long < 1e-7) { continue; }
      const side = n[0]! * out[0] + n[1]! * out[1] + n[2]! * out[2] < 0 ? -long : long;
      return [n[0]! / side, n[1]! / side, n[2]! / side];
    }
    return out;
  }
  private fits(corners: number, faces: number): void {
    const want = (this.many + corners) * BuiltMesh.wide;
    if (want > this.room.byteLength) {
      const was = this.bytes;
      this.room = new ArrayBuffer(Math.max(want, this.room.byteLength * 2));
      [this.floats, this.bytes, this.words] = [new Float32Array(this.room), new Uint8Array(this.room),
        new Uint32Array(this.room)];
      this.bytes.set(was);
    }
    if (this.faces + faces > this.order.length) {
      const was = this.order;
      this.order = new Uint32Array(Math.max(this.faces + faces, was.length * 2));
      this.order.set(was);
    }
  }
}
