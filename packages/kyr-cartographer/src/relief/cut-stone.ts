import type { FloorPlan } from '../plan-types';
import type { StructureCut } from '../structure-types';
import type { Brush, Colour } from './brush';
import { Cuts, type Stone } from './cuts';
import type { Facets, Three, Through } from './facets';
import { Grain } from './grain';
import { Stones } from './stones';
import type { Strip } from './turned';

type Four = [r: number, g: number, b: number, a: number];
type Line = readonly [from: Three, along: Three];
// What a line comes to first: a face of the stone or, where it is not that, of its foot; and where.
interface Met { facets: Facets; through: Through; gem: boolean; at: Three }
// How the light takes the face that a line goes in by; how much comes back of the face behind that; how near it is to
// an edge of either; and how high up it is.
interface Seen { surface: number; inner: number; edge: number; back: number; high: number }
export interface CutAsked { cut: StructureCut; unit: number; face: Colour; light?: Colour }

// A stone set up on its foot, as it is looked at through its faces: dark; its shadow; and the light within it by
// itself, to be laid over it as strongly as it is lit.
export class CutStone {
  // How far up the page a square of height goes (Raised).
  private static readonly over = 1.15;
  // It is looked at so many times, each way, for every point.
  private static readonly fine = 3;
  private static readonly bright: Colour = [1.35, 1.35, 1.35];
  // Where the light is, which way whoever looks is, and halfway between them.
  private static readonly light = this.long([-0.55, 0.12, 0.83]);
  private static readonly half = this.between(this.light, this.long([0, this.over, 1]));
  private static readonly down: Three = [0, -this.over, -1];
  // From the floor to the sun that throws the shadow (Shade).
  private static readonly sun: Three = [-0.62, -1, 1.25];
  // How far about its middle on the floor its picture goes: left, up, right and down, in squares.
  private static readonly about = [0.62, 1.75, 1.15, 1.15] as const;
  private readonly stone: Stone;
  private readonly all: readonly Facets[];
  private readonly rough = Grain.of(7, 11);
  private readonly veils = Grain.of(9, 5);
  private constructor(cut: StructureCut, private readonly face: Colour,
    private readonly lit: Colour = CutStone.bright) {
    this.stone = Cuts.of(cut); this.all = [...Cuts.base, ...this.stone.parts];
  }
  private static long([x, y, z]: Three): Three { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
  private static between([a, b, c]: Three, [x, y, z]: Three): Three { return this.long([a + x, b + y, c + z]); }
  private static dot([a, b, c]: Three, to: readonly number[]): number { return a * to[0]! + b * to[1]! + c * to[2]!; }
  // The stone that its foot is of.
  static face(plan: FloorPlan): Colour { return Stones.of(plan).face; }
  // As it is seen: in the first its shadow lies under it, as with any other thing (Turned).
  static drawn({ cut, unit, face, light }: CutAsked): { dark: Strip; lit: Strip } {
    const of = new CutStone(cut, face, light), [left, top, right, foot] = this.about.map(n => Math.ceil(n * unit)) as
      [number, number, number, number], wide = left + right, tall = top + foot, n = this.fine;
    const dark = new Uint8ClampedArray(wide * tall * 8), lit = new Uint8ClampedArray(wide * tall * 4);
    for (let y = 0, p = 0; y < tall; y++) {
      for (let x = 0; x < wide; x++, p += 4) {
        const out: Four = [0, 0, 0, 0], within: Four = [0, 0, 0, 0];
        let shade = 0;
        for (let k = 0; k < n * n; k++) {
          const i = k % n, j = Math.floor(k / n), u = (x + (i + 0.5) / n - left) / unit;
          const v = (y + (j + 0.5) / n - top) / unit;
          of.seen([u, v], out, within);
          // The sun is broad: what is far off throws a softer edge.
          shade += of.shaded([[u, v, 0], [this.sun[0] + 0.05 * (i - 1), this.sun[1] + 0.05 * (j - 1), this.sun[2]]])
            ? 1 : 0;
        }
        this.keep(dark, p, out); this.keep(lit, p, within); dark[wide * tall * 4 + p + 3] = 107 * shade / n / n;
      }
    }
    const of2 = { wide, unit, size: [wide, tall], foot: [left, top], turns: 1 } as const;
    return { dark: { ...of2, tall: tall * 2, rgba: dark }, lit: { ...of2, tall, rgba: lit } };
  }
  // The same stood on a floor that is painted all at once, by its colours and its heights as they are from over it.
  static paint(cut: StructureCut, [cx, cy]: readonly [number, number], face: Colour, on: Brush): void {
    const of = new CutStone(cut, face), { unit } = on, half = 0.5 / unit;
    for (let y = -0.8; y < 0.8; y += 1 / unit) {
      for (let x = -0.8; x < 0.8; x += 1 / unit) {
        const met = of.met([[x + half, y + half, 3], [0, 0, -1]]);
        if (!met) { continue; }
        const [r, g, b] = met.gem ? of.dull(of.cut(met)) : of.footed(met), by = CutStone.bright[0];
        on.box([cx + x, cy + y, 1 / unit, 1 / unit], { colour: [r / by, g / by, b / by], high: met.at[2] }, 0);
      }
    }
  }
  private static keep(out: Uint8ClampedArray, p: number, [r, g, b, a]: Four): void {
    if (a) { out[p] = r / a; out[p + 1] = g / a; out[p + 2] = b / a; out[p + 3] = a / this.fine ** 2 * 255; }
  }
  private static add(to: Four, [r, g, b]: Colour): void { to[0] += r; to[1] += g; to[2] += b; to[3] += 1; }
  private shaded([from, along]: Line): boolean {
    return this.all.some(f => { const t = f.through(from, along); return t !== undefined && t.to > 0; });
  }
  private met([from, along]: Line): Met | undefined {
    let own: Omit<Met, 'at'> | undefined;
    for (const [i, facets] of this.all.entries()) {
      const through = facets.through(from, along);
      if (through && through.from >= 0 && !(own && own.through.from <= through.from)) {
        own = { facets, through, gem: i >= Cuts.base.length };
      }
    }
    if (!own) { return undefined; }
    const t = own.through.from;
    return { ...own, at: [from[0] + along[0] * t, from[1] + along[1] * t, from[2] + along[2] * t] };
  }
  private seen([u, v]: readonly [number, number], out: Four, within: Four): void {
    const met = this.met([[u, v + 3 * CutStone.over, 3], CutStone.down]);
    if (!met) { return; }
    if (!met.gem) { CutStone.add(out, this.footed(met)); return; }
    const seen = this.cut(met);
    CutStone.add(out, this.dull(seen)); CutStone.add(within, this.alight(seen));
  }
  private footed({ facets, through, at: [x, y, z] }: Met): Colour {
    const taken = Math.max(0, CutStone.dot(CutStone.light, facets.faces[through.into]!));
    const rough = 0.9 + 0.2 * this.rough.point(Math.floor((x + z) * 96), Math.floor((y + z) * 96));
    // Darker close about what stands in it.
    const near = Cuts.foot.high - z < 0.001
      && this.stone.parts.some(p => p.through([x - 0.05, y - 0.03, z + 0.01], [0, 0, 1]));
    const tone = (0.4 + 0.72 * taken) * rough * (near ? 0.6 : 1) * (through.edge < 0.012 ? 1.16 : 1);
    return this.in(this.face, tone);
  }
  private in(colour: Colour, tone: number, more = 0): Colour {
    const { lit } = this;
    return [(colour[0] * tone + more) * lit[0], (colour[1] * tone + more) * lit[1], (colour[2] * tone + more) * lit[2]];
  }
  private cut({ facets, through: { from, to, into, out, edge, far }, at: [x, y, z] }: Met): Seen {
    const { light, half } = CutStone, face = facets.faces[into]!, behind = facets.faces[out]!;
    const shine = Math.max(0, CutStone.dot(half, face)) ** 24, long = (to - from) * Math.hypot(CutStone.over, 1);
    // A face behind is turned one way all over, and so sends one light back, and is seen as a face.
    const turned = 0.5 - 0.5 * CutStone.dot(light, behind);
    const veil = this.veils.point(Math.floor((x * 1.7 + z) * 60 + 500), Math.floor((y - z * 0.6) * 60 + 500));
    return { surface: 0.18 + 0.62 * Math.max(0, CutStone.dot(light, face)) + 0.5 * shine, high: z,
      inner: (0.25 + 0.75 * turned) * Math.exp(-1.1 * long) * (0.82 + 0.36 * veil),
      edge: Math.max(0, 1 - edge / 0.014), back: Math.max(0, 1 - far / 0.012) };
  }
  private mixed(t: number): Colour {
    const { deep, pale } = this.stone, s = Math.min(1, Math.max(0, t));
    return [deep[0] + (pale[0] - deep[0]) * s, deep[1] + (pale[1] - deep[1]) * s, deep[2] + (pale[2] - deep[2]) * s];
  }
  // With no light of its own: its colour is deep in it, and its faces are told by the light of the room on them.
  private dull({ surface, inner, edge, back, high }: Seen): Colour {
    const [r, g, b] = this.mixed(0.05 + 0.34 * inner + 0.08 * back), grey = (r + g + b) / 3 * 0.28;
    return this.in([grey + r * 0.72, grey + g * 0.72, grey + b * 0.72], (0.34 + 0.62 * surface)
      * (0.75 + 0.25 * Math.min(1, high / 0.6)),
      46 * surface ** 1.6 + 26 * edge);
  }
  // Lit from within, most at its heart, so that the faces behind are seen through those before.
  private alight({ surface, inner, edge, back, high }: Seen): Colour {
    const heart = Math.exp(-(((high - 0.62) / 0.55) ** 2));
    const t = 1.2 * inner * (0.35 + 0.65 * heart) + 0.3 * (surface - 0.4) + 0.22 * back * (0.3 + heart);
    const white = Math.max(0, t - 0.8) * 160 + 46 * edge + 110 * Math.max(0, surface - 0.74), by = 0.78 + 0.3 * t;
    const [r, g, b] = this.mixed(t);
    return [r * by + white, g * by + white, b * by + white];
  }
}
