import { Bay, type Opening } from './bay';
import { Glass, type Cut } from './glass';

export type Rgb = [number, number, number];
// A cut, its light as its tone leaves it, and how much thicker it is at one end.
interface Melted { id: number; light: Rgb; lean: number }

// One opening of a window drawn out finely, once: the light at each point of its glass, and nothing where a lead is or
// a bar. From the foot of it up.
export class Drawn {
  readonly rows: number;
  readonly rgb: Float32Array;
  // Whether a point is glass, or what holds it, and not stone.
  readonly glass: Uint8Array;
  private readonly ids: Int32Array;
  private readonly cuts = new Map<number, Melted>();
  // wide: how many points across.
  constructor(readonly of: Opening, readonly wide: number, private readonly barred = true) {
    this.rows = Math.round(wide * (of.shape?.high ?? 1));
    const { rows, cuts } = this, size = wide * rows;
    this.ids = new Int32Array(size).fill(-1); this.rgb = new Float32Array(size * 3); this.glass = new Uint8Array(size);
    for (let j = 0, s = 0; j < rows; j++) {
      for (let i = 0; i < wide; i++, s++) {
        const x = (i + 0.5) / wide - 0.5, y = (j + 0.5) / wide;
        if (Bay.within(of, of.at + x * of.wide, of.sill + y * of.wide) <= 0) { continue; }
        const cut = of.shows.at(x, y);
        this.ids[s] = cut.id; this.glass[s] = 1;
        if (!cuts.has(cut.id)) { cuts.set(cut.id, Drawn.melted(cut)); }
      }
    }
    this.lit();
  }
  private lit(): void {
    const { of, wide, rows, ids, rgb, cuts } = this, { lead, by } = this.leads();
    for (let j = 0, s = 0; j < rows; j++) {
      const y = (j + 0.5) / wide;
      for (let i = 0; i < wide; i++, s++) {
        if (ids[s]! < 0 || this.barred && Drawn.barred(y * of.wide)) { continue; }
        const on = this.edge(i, j, lead) ? by.on : 1;
        if (!on) { continue; }
        const cut = cuts.get(ids[s]!)!, x = (i + 0.5) / wide - 0.5;
        // It is darker by its leads, and lighter the nearer to the head of the window.
        const beside = this.edge(i, j, 3 * lead) ? by.beside : 1;
        const much = Drawn.through(cut, x, y) * on * beside * (0.68 + 0.56 * j / rows);
        for (let k = 0; k < 3; k++) { rgb[s * 3 + k] = much * cut.light[k]!; }
      }
    }
  }
  // How many points wide a lead is, and how much light is left on it and beside it: none on a lead, unless a point is
  // so broad that a lead takes only a part of it.
  private leads(): { lead: number; by: { on: number; beside: number } } {
    const points = 0.0054 * this.wide / this.of.wide;
    return points >= 0.67 ? { lead: Math.round(points), by: { on: 0, beside: 0.74 } }
      : { lead: 1, by: { on: 1 - points, beside: 1 - 0.26 * Math.min(1, points) } };
  }
  // Straight bars of iron hold it.
  private static barred(up: number): boolean { return Math.abs((up + 0.02) % 0.38 - 0.19) < 0.008; }
  // Whether another cut begins so near.
  private edge(i: number, j: number, far: number): boolean {
    const { ids, wide, rows } = this, s = j * wide + i, id = ids[s]!;
    return i < far || i + far >= wide || j < far || j + far >= rows || ids[s - far] !== id || ids[s + far] !== id
      || ids[s - far * wide] !== id || ids[s + far * wide] !== id;
  }
  // Thick glass is the deeper in colour, and thin glass is nearer to white.
  private static melted({ id, light, tone }: Cut): Melted {
    const by = 1.1 - 0.16 * (tone - 1), [r, g, b] = light;
    return { id, light: [tone * r ** by, tone * g ** by, tone * b ** by], lean: 0.5 * (Glass.hand(id, 31) - 0.5) };
  }
  // How light a cut is at a point of it: streaked as it was blown, and not as thick at one end as at the other.
  private static through({ id, lean }: Melted, x: number, y: number): number {
    const streak = Glass.grain(x * 26 + id % 97, y * 9 + id % 89);
    return (0.86 + 0.28 * streak) * (1 + lean * Math.sin(x * 11 + y * 7 + id % 7));
  }
}
