import type { Point, Side } from 'kyr-cartographer';
import { ArenaDraft } from './arena-draft';
import type { Arena } from './arena-types';

// A temple that the sea has had: an island in the middle of it, and about that two rings of causeway with the water
// between, joined by spokes. Whoever goes on foot goes round; a bolt goes straight over.
export class DrownedWheel {
  private static readonly middle: Point = [64, 64];
  // How far off the middle each stretch of water begins and ends, and how many spokes go over it.
  private static readonly waters = [{ from: 15, to: 27, spokes: 4, wide: 6, turn: 0.125 },
    { from: 33.5, to: 46, spokes: 8, wide: 4.5, turn: 0 }] as const;
  static of(key: string): Arena {
    const d = new ArenaDraft(key, [128, 128]), { round } = ArenaDraft, { middle } = this;
    const turned = d.chance.pick('turned', [0, 1 / 16]);
    d.room('causeways', round(middle, [53, 53], 96), { wells: this.waters.flatMap(w => this.wells(w, turned)) });
    d.mark(round(middle, [15, 15], 48), { lies: 'slabs' });
    for (const [far, wide, tone] of [[13.6, 0.7, 1], [12.6, 0.2, 2], [30.2, 0.4, 1], [49.4, 0.5, 1]] as const) {
      const ring = round(middle, [far, far], 96);
      d.mark([...ring, ring[0]!], { lies: 'inlay', tone, line: true, wide, through: 0.4 });
    }
    this.standing(d, turned);
    for (let i = 0; i < 8; i++) {
      const side = (i + 0.5) / 8 * 2 * Math.PI, at: Point = [64 + 51 * Math.cos(side), 64 + 51 * Math.sin(side)];
      d.landing(at, (Math.round(side / Math.PI * 2) + 2) % 4 as Side);
    }
    return d.done({ kind: 'drowned-wheel', name: 'The drowned wheel', start: middle,
      asks: 'Rings of causeway over open water: what walks must come at you in a line, and what shoots need not.' },
    { theme: 'coral', land: 'shore', wall: 0, foot: 1.3, piers: 2.1 });
  }
  // The water between two rings, cut by its spokes, each as wide at one end as at the other.
  private static wells({ from, to, spokes, wide, turn }: (typeof DrownedWheel.waters)[number], turned: number): Point[][] {
    const [x, y] = this.middle, n = 12;
    return Array.from({ length: spokes }, (_, i) => {
      const [a, b] = [i, i + 1].map(k => (k / spokes + turn + turned) * 2 * Math.PI) as [number, number];
      const side = (r: number): Point[] => {
        const off = Math.asin(wide / 2 / r), [p, q] = [a + off, b - off];
        return Array.from({ length: n + 1 }, (__, k): Point => {
          const t = p + (q - p) * k / n;
          return [Math.round((x + r * Math.cos(t)) * 100) / 100, Math.round((y + r * Math.sin(t)) * 100) / 100];
        });
      };
      return [...side(to), ...side(from).reverse()];
    });
  }
  // What is left of the temple: pillars about the island and the outer ring, some of them gone, and its fires.
  private static standing(d: ArenaDraft, turned: number): void {
    const [x, y] = this.middle, round = 2 * Math.PI;
    const at = (r: number, t: number): Point => [x + r * Math.cos(t * round), y + r * Math.sin(t * round)];
    for (let i = 0; i < 16; i++) {
      if (d.chance.of(`gone ${i}`) < 0.3) { continue; }
      d.pier(ArenaDraft.round(at(28.4, (i + 0.5) / 16), [0.95, 0.95], 14));
    }
    for (let i = 0; i < 4; i++) {
      const [a, b] = at(11, i / 4 + turned);
      d.thing('greatfire', [Math.round(a) - 1, Math.round(b) - 1], { size: [2, 2] });
    }
    for (let i = 0; i < 8; i++) {
      const [a, b] = at(49.6, (i + 0.5) / 8 + 0.02);
      d.thing('brazier', [Math.floor(a), Math.floor(b)]);
    }
    // What of it still stands up out of the water, clear of the causeways.
    for (const [w, { spokes, turn, from, to }] of this.waters.entries()) {
      for (let i = 0; i < spokes * 3; i++) {
        if (d.chance.of(`stands ${w} ${i}`) < 0.45) { continue; }
        const along = (Math.floor(i / 3) + 0.27 + 0.23 * (i % 3) + 0.08 * (d.chance.of(`along ${w} ${i}`) - 0.5)) / spokes;
        const [a, b] = at(from + (to - from) * (0.3 + 0.4 * d.chance.of(`off ${w} ${i}`)), along + turn + turned);
        const wide = 0.6 + 0.7 * d.chance.of(`wide ${w} ${i}`);
        d.pier(ArenaDraft.round([a, b], [wide, wide * 0.9], d.chance.pick(`what ${w} ${i}`, [5, 7, 14]), i / 3));
      }
    }
  }
}
