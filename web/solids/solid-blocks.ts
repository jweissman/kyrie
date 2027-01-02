import type { Block, Four, U, V } from './solid-types';

type Told = Readonly<Record<string, readonly number[]>>;

// A place of solids in blocks, so that the card is asked only for those that are in sight (OR-14424). A face is in the
// block that its own middle is in. They go row by row, so that neighbours in sight are asked for together.
export class SolidBlocks {
  static readonly wide = 16;
  // Further off than this nothing is drawn for whoever sees the place from their own eyes (seeing, in solid-shader).
  private static readonly far = 260;
  // One of the three numbers of where a corner is that the order names, as the card has it.
  private static at(this: void, order: readonly number[], corners: readonly number[], each: number,
    [i, n]: U): number { return Math.fround(corners[order[i]! * each + n]!); }
  // corners: so many numbers to each, the first three being where it is.
  static sorted(order: readonly number[], corners: readonly number[], each: number,
    first = 0): { order: number[]; blocks: Block[] } {
    const all = new Map<number, number[]>();
    const at = this.at.bind(undefined, order, corners, each);
    for (let i = 0; i < order.length; i += 3) {
      const [x, y] = [0, 1].map(n => Math.floor((at([i, n]) + at([i + 1, n]) + at([i + 2, n])) / 3
        / this.wide)) as [number, number];
      const key = y * 4096 + x, had = all.get(key);
      if (had) { had.push(i); } else { all.set(key, [i]); }
    }
    const out: number[] = [], blocks: Block[] = [];
    for (const [, faces] of [...all].sort(([a], [b]) => a - b)) {
      const from = first + out.length, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const face of faces) {
        for (let i = face; i < face + 3; i++) {
          out.push(order[i]!);
          for (const n of [0, 1, 2]) { lo[n] = Math.min(lo[n]!, at([i, n])); hi[n] = Math.max(hi[n]!, at([i, n])); }
        }
      }
      blocks.push({ from, many: faces.length * 3, lo: lo as unknown as V, hi: hi as unknown as V });
    }
    return { order: out, blocks };
  }
  // Those that any of may be seen in a frame, as the shader is told of it: from over the place, turned over in its
  // water, or from somebody's own eyes. Each corner of a block's box is put where the shader puts it, and the block is
  // left out only where all of them are past the same side of the view.
  static seen(blocks: readonly Block[], told: Told): Block[] {
    if (!blocks.length) { return []; }
    if (told.looks?.[3]) { return this.eyed(blocks, told); }
    const put = this.over.bind(undefined, told);
    return blocks.filter(({ lo, hi }) => {
      const past = [true, true, true, true, true, true];
      for (let i = 0; i < 8; i++) {
        const [x, y, w] = put([i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]);
        const out = [x > w, x < -w, y > w, y < -w, w <= 0, w > Infinity];
        for (const [n, is] of out.entries()) { past[n] &&= is; }
      }
      return !past.includes(true);
    });
  }
  // Where a place is on the view, before it is parted by how far off it is; that last.
  private static over(this: void, { eye = [], page = [], flip = [] }: Told, [x, y, z]: V): V {
    const [left, top, scale, focal] = eye as unknown as Four, [mx, my, wide, tall] = page as unknown as Four;
    const [water, turned, up] = flip as unknown as V;
    const high = (turned > 0.5 ? 2 * water - z : z) - up, w = 1 - high * scale / focal;
    const [a, b] = [left + x * scale - mx, top + (y - 1.15 * high) * scale - my];
    return [(mx * w + a) / wide * 2 - w, (my * w + b) / tall * 2 - w, w];
  }
  private static eyed(blocks: readonly Block[], { head = [], looks = [], page = [], flip = [] }: Told): Block[] {
    const [yaw, pitch, lens] = looks, c = Math.cos(yaw!), s = Math.sin(yaw!);
    const n = Math.cos(pitch!), m = Math.sin(pitch!), thin = lens! * page[3]! / page[2]!;
    return blocks.filter(({ lo, hi }) => {
      let right = true, left = true, top = true, bottom = true, behind = true, far = true;
      for (let i = 0; i < 8; i++) {
        const p = (i & 1 ? hi[0] : lo[0]) - head[0]!, q = (i & 2 ? hi[1] : lo[1]) - head[1]!;
        const z = i & 4 ? hi[2] : lo[2], r = (flip[1]! > 0.5 ? 2 * flip[0]! - z : z) - head[2]!;
        const x = (q * c - p * s) * thin, y = (r * n - (p * c + q * s) * m) * lens!;
        const w = (p * c + q * s) * n + r * m;
        right &&= x > w; left &&= x < -w; top &&= y > w; bottom &&= y < -w;
        behind &&= w <= 0; far &&= w > this.far;
      }
      return !(right || left || top || bottom || behind || far);
    });
  }
  // Those that a lamp reaches, which sees so far.
  static near(blocks: readonly Block[], [x, y, z]: V, far: number): Block[] {
    return blocks.filter(({ lo, hi }) => Math.hypot(Math.max(lo[0] - x, 0, x - hi[0]),
      Math.max(lo[1] - y, 0, y - hi[1]), Math.max(lo[2] - z, 0, z - hi[2])) < far);
  }
  // Where to begin and how many to ask for, one after another: as few askings as there can be.
  static runs(blocks: readonly Block[]): U[] {
    const runs: [number, number][] = [];
    for (const { from, many } of blocks) {
      const last = runs.at(-1);
      if (last && last[0] + last[1] === from) { last[1] += many; } else { runs.push([from, many]); }
    }
    return runs;
  }
  static faces(blocks: readonly Block[]): number { return blocks.reduce((sum, b) => sum + b.many, 0) / 3; }
}
