import { Space, type V } from './space';

// How a part is coloured, and the number of the solid it is of: what has one number is joined without a seam.
export interface Ink { rgb: V; of: number }

// The faces of a figure, as plain numbers, so that one is drawn in a few thousandths of a second. For each corner:
// where it is on the page and how near the eye, in hundredths of a square from the figure's place; which way it is
// turned; and where it is in space.
export class Solids {
  static readonly wide = 9;
  corners = new Float32Array(Solids.wide * 4096);
  faces = new Uint16Array(4 * 4096);
  readonly inks: Ink[] = [];
  many = 0;
  made = 0;
  // at: the joint, or the place on a bone; off: how far from it the skin is there; turned: which way that looks. Joints
  // lie as the floor does, and what is round about them is seen as round.
  corner(at: V, off: V, turned: V): number {
    const { wide } = Solids;
    if ((this.many + 1) * wide > this.corners.length) { this.corners = this.grown(this.corners); }
    const x = at[0] + off[0], y = at[1] + off[1], z = at[2] + off[2];
    this.corners.set([x, at[1] * Space.flat(at[2]) - at[2] * Space.rise - Space.dot(off, Space.page),
      y * Space.eye[1] + z * Space.eye[2], ...turned, x, y, z], this.many * wide);
    return this.many++;
  }
  private grown(old: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
    const out = new Float32Array(old.length * 2);
    out.set(old);
    return out;
  }
  ink(ink: Ink): number { return this.inks.push(ink) - 1; }
  face(ink: number, a: number, b: number, c: number): void {
    if ((this.made + 1) * 4 > this.faces.length) {
      const old = this.faces;
      this.faces = new Uint16Array(old.length * 2);
      this.faces.set(old);
    }
    const s = this.made++ * 4;
    this.faces[s] = a; this.faces[s + 1] = b; this.faces[s + 2] = c; this.faces[s + 3] = ink;
  }
}
