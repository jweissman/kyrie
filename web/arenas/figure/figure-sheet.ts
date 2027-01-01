import { FigureLight } from './figure-light';
import { Scan } from './scan';
import { Solids } from './solids';
import { Space } from './space';

// A picture to be made: how wide and tall, where in it the middle of the feet is, and how many points to a square.
// fine: how many points are reckoned for each of it, each way.
export interface Cell { size: readonly [number, number]; foot: readonly [number, number]; unit: number; fine: number }

// The solids of a figure put on a page: what is nearest the eye, lit as the floor is.
export class FigureSheet {
  private readonly wide: number;
  private readonly tall: number;
  private readonly near: Float32Array;
  // For each point: which way it is turned, and where the light's sheet has it.
  private readonly ways: Float32Array;
  private readonly seen: Float32Array;
  private readonly ink: Int16Array;
  private readonly light: FigureLight;
  constructor(private readonly solids: Solids, private readonly cell: Cell) {
    const { size: [wide, tall], unit, fine } = cell;
    this.wide = wide * fine; this.tall = tall * fine;
    const many = this.wide * this.tall;
    this.near = new Float32Array(many).fill(-1e9);
    [this.ways, this.seen] = [new Float32Array(many * 3), new Float32Array(many * 3)];
    this.ink = new Int16Array(many).fill(-1);
    this.light = new FigureLight(solids, Math.min(460, Math.round(unit * 1.7)));
    this.lay();
    this.join();
  }
  private lay(): void {
    const { solids: { corners, faces, made, many }, cell: { foot, unit, fine }, near, ways, seen, ink, light } = this;
    const by = unit * fine / 100, lit = new Float32Array(many * 3);
    for (let n = 0; n < many; n++) { lit.set(light.seen(n), n * 3); }
    for (let n = 0; n < made; n++) {
      const [a, b, c] = [faces[n * 4]!, faces[n * 4 + 1]!, faces[n * 4 + 2]!], colour = faces[n * 4 + 3]!;
      const s = a * Solids.wide, t = b * Solids.wide, u = c * Solids.wide;
      for (let k = 0; k < 3; k++) {
        const at = k === 0 ? s : k === 1 ? t : u;
        Scan.at[k * 2] = foot[0] * fine + corners[at]! * by; Scan.at[k * 2 + 1] = foot[1] * fine + corners[at + 1]!
          * by;
      }
      Scan.over(this.wide, this.tall, (at, q, r) => {
        const p = 1 - q - r, deep = p * corners[s + 2]! + q * corners[t + 2]! + r * corners[u + 2]!;
        if (deep < near[at]!) { return; }
        near[at] = deep; ink[at] = colour;
        // Said out, and not gone through by a count, as it is the most of the work.
        const o = at * 3;
        ways[o] = p * corners[s + 3]! + q * corners[t + 3]! + r * corners[u + 3]!;
        ways[o + 1] = p * corners[s + 4]! + q * corners[t + 4]! + r * corners[u + 4]!;
        ways[o + 2] = p * corners[s + 5]! + q * corners[t + 5]! + r * corners[u + 5]!;
        seen[o] = p * lit[a * 3]! + q * lit[b * 3]! + r * lit[c * 3]!;
        seen[o + 1] = p * lit[a * 3 + 1]! + q * lit[b * 3 + 1]! + r * lit[c * 3 + 1]!;
        seen[o + 2] = p * lit[a * 3 + 2]! + q * lit[b * 3 + 2]! + r * lit[c * 3 + 2]!;
      });
    }
  }
  // Two solids of one number that meet are joined as flesh is: the ways their points are turned run into one another.
  private join(): void {
    const { near, ways, ink, wide, solids: { inks }, cell: { unit, fine } } = this;
    for (const far of [3.4, 2, 1]) {
      const off = Math.max(1, Math.round(far * unit * fine / 100)), old = ways.slice();
      for (let s = off * wide; s < ink.length - off * wide; s++) {
        if (ink[s]! < 0) { continue; }
        if (inks[ink[s]!]!.of !== 1) { continue; }
        for (let n = 0; n < 4; n++) {
          const at = s + (n < 2 ? off : off * wide) * (n % 2 ? 1 : -1);
          if (ink[at]! < 0 || inks[ink[at]!]!.of !== 1 || Math.abs(near[at]! - near[s]!) > 1.1 * far) { continue; }
          ways[s * 3]! += old[at * 3]!; ways[s * 3 + 1]! += old[at * 3 + 1]!; ways[s * 3 + 2]! += old[at * 3 + 2]!;
        }
      }
    }
  }
  // How bright a point is, by the sum the floor's things are lit by; and darker where something passes before it.
  private bright(s: number): number {
    const { ways, seen, light } = this, [lx, ly, lz] = Space.lamp;
    const x = ways[s * 3]!, y = ways[s * 3 + 1]!, z = ways[s * 3 + 2]!, long = Math.sqrt(x * x + y * y + z * z) || 1;
    const faces = (x * lx + y * ly + z * lz) / long;
    const lit = faces > 0 ? light.reaches(seen[s * 3]!, seen[s * 3 + 1]!, seen[s * 3 + 2]!) : 0;
    const own = faces > 0 ? 0.69 * (0.8 + 0.2 * lit) + lit * Math.min(0.54, 0.43 * faces) : 0.56 + 0.43
      * Math.max(-0.53, faces);
    return own * (0.9 + 0.1 * Math.sqrt(Math.max(0, (y * Space.eye[1] + z * Space.eye[2]) / long)))
      * (1 - 0.5 * this.edge(s));
  }
  private edge(s: number): number {
    const { near, wide, cell: { unit, fine } } = this, off = Math.max(1, Math.round(unit * fine / 130));
    let most = 0;
    for (const at of [s - off, s + off, s - off * wide, s + off * wide]) { most = Math.max(most,
      (near[at] ?? -1e9) - near[s]!); }
    return Math.max(0, Math.min(1, (most - 2.4) / 5));
  }
  picture(): Uint8ClampedArray<ArrayBuffer> {
    const { size: [wide, tall], fine } = this.cell, out = new Uint8ClampedArray(wide * tall * 4),
      { inks } = this.solids;
    for (let n = 0; n < wide * tall; n++) {
      const from = Math.floor(n / wide) * fine * this.wide + n % wide * fine;
      let r = 0, g = 0, b = 0, many = 0;
      for (let k = 0; k < fine * fine; k++) {
        const s = from + Math.floor(k / fine) * this.wide + k % fine, ink = this.ink[s]!;
        if (ink < 0) { continue; }
        const { rgb } = inks[ink]!, by = this.bright(s);
        r += rgb[0] * by; g += rgb[1] * by; b += rgb[2] * by; many++;
      }
      if (many) { out.set([r / many, g / many, b / many, 255 * many / (fine * fine)], n * 4); }
    }
    return out;
  }
}
