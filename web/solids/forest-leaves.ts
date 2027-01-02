import { ForestGround } from '../../src/topology/road/forest-ground';
import { ForestPlan, type Trunk } from '../../src/topology/road/forest-plan';
import { ForestLie } from './forest-lie';
import type { Leafage, Leafy } from './leafage';
import type { U } from './solid-types';
import type { Solids } from './solids';

// How the crown of a kind of tree is: how far out and how far up and down it goes, how much of the trunk is under its
// middle, of how many masses, each how large, and of what colour: 0 to 1 from a cold green to a yellow, and on to copper.
interface Crown { wide: number; tall: number; at: number; many: number; each: number; hue: U; shade: number;
  kind: Leafy['kind'] }

// The leaves of the forest road, in masses: crowns that close over whoever walks under them, and are drawn for their
// own eyes alone; the wood that goes on past the place on both sides; and what grows low, which is seen from above too.
export class ForestLeaves {
  private static readonly crowns: Readonly<Record<Trunk[3], Crown>> = {
    beech: { wide: 4.1, tall: 2.5, at: 0.95, many: 34, each: 1.75, hue: [0.5, 1.75], shade: 0.9, kind: 'mass' },
    oak: { wide: 3.1, tall: 2, at: 1.15, many: 36, each: 1.25, hue: [0.45, 0.8], shade: 0.85, kind: 'mass' },
    pine: { wide: 2.1, tall: 2.4, at: 0.9, many: 15, each: 1.15, hue: [0, 0.12], shade: 0.5, kind: 'ragged' },
    thorn: { wide: 1.3, tall: 0.8, at: 1, many: 16, each: 0.55, hue: [0.3, 0.6], shade: 0.7, kind: 'ragged' } };
  constructor(private readonly of: Solids, private readonly leaves: Leafage,
    private readonly high: Readonly<Record<Trunk[3], number>>) {}
  put(): void {
    for (const tree of ForestPlan.trunks) { this.crown(tree, ForestPlan.great.includes(tree) ? 1.55 : 1); }
    this.beyond(); this.hedges(); this.low();
  }
  private crown([x, y, , kind]: Trunk, size: number, part = 1): void {
    const { chance: r } = this.leaves, look = ForestLeaves.crowns[kind], hue = r.of(...look.hue), many = Math.round(look.many * part);
    const middle = ForestLie.one.high(x, y) + this.high[kind] * look.at, wide = look.wide * size * r.of(0.9, 1.15);
    for (let i = 0; i < many * size; i++) {
      // Over the whole of a flattened ball, and more of them on its underside, which is the side that is seen.
      const h = 1 - 2 * ((i + 0.5) / many / size) ** 0.85, out = Math.sqrt(Math.max(0, 1 - h * h)) * r.of(0.75, 1.05), turn = i * 2.4 + hue * 9;
      this.leaves.put({ kind: i % 4 ? look.kind : 'ragged', size: look.each * (part < 1 ? 1.45 : 1) * r.of(0.8, 1.2), turn: r.of(0, 6.28),
        at: [x + Math.cos(turn) * out * wide, y + Math.sin(turn) * out * wide, middle + h * look.tall * size],
        hue: hue + r.of(-0.15, 0.15), free: 0.5, shade: look.shade * (0.72 + 0.3 * (h + 1) / 2), aloft: true });
    }
  }
  // Nobody comes among these, which stand past the place, so that no wood is seen to end.
  private beyond(): void {
    const { of, of: { chance: r } } = this, [, tall] = ForestPlan.size;
    for (const [id, kind, many] of [['beeches', 'beech', 120], ['pines', 'pine', 110], ['ravine', 'beech', 22]] as const) {
      const { from, to } = ForestPlan.countries.find(c => c.id === id)!;
      for (let i = 0; i < many; i++) {
        const x = from + (i + r.next()) / many * (to - from), y = i % 2 ? r.of(-19, 1) : r.of(tall - 1, tall + 17), t = r.of(0.35, 0.6);
        if (ForestGround.off(x, y) < 7) { continue; }
        of.turned([x, y, ForestLie.one.high(x, y) - 0.4], [[t * 1.2, 0], [t * 0.8, this.high[kind] * 0.5], [t * 0.2, this.high[kind]]], 'bark',
          { sides: 5, shade: 1.1, aloft: 1 });
        this.crown([x, y, t, kind], 1.15, 0.5);
      }
    }
  }
  // Over the hedges' own green, so that they have no edge.
  private hedges(): void {
    const { chance: r } = this.leaves;
    for (const line of ForestPlan.hedges) {
      for (const [i, [c, d]] of line.slice(1).entries()) {
        const [a, b] = line[i]!, long = Math.hypot(c - a, d - b), [p, q] = [(c - a) / long, (d - b) / long];
        for (let k = 0; k < long * 7; k++) {
          const at = r.of(0, long), turn = r.of(-0.3, Math.PI + 0.3), out = Math.cos(turn) * 0.6, up = Math.max(0, Math.sin(turn));
          const [x, y] = [a + p * at - q * out, b + q * at + p * out];
          this.leaves.put({ kind: k % 2 ? 'mass' : 'ragged', at: [x, y, ForestLie.one.high(x, y) + 0.3 + up * 1.35], size: r.of(0.34, 0.52),
            turn: r.of(0, 6.28), hue: r.of(0.25, 0.55), free: 0.3, shade: 0.5 + 0.4 * up });
        }
      }
    }
  }
  // Grass and flowers by the road in the fields; ferns in the woods, most in the ravine; and heather.
  private low(): void {
    const { chance: r } = this.leaves, [wide, tall] = ForestPlan.size;
    for (let i = 0; i < 6400; i++) {
      const [x, y] = [r.of(0, wide), r.of(1, tall - 1)], clear = ForestGround.clear(x, y), { id } = ForestPlan.country(x + r.of(-5, 5));
      const wood = id === 'beeches' || id === 'pines', far = id === 'ravine' ? 18 : 9;
      if (clear < 0.25 || clear > far || ForestLie.one.high(x, y) < ForestGround.water + 0.15 || ForestGround.decked(x, y, 1.5)) { continue; }
      if (wood && i % 3) { continue; }
      const kind = wood || id === 'ravine' ? 'fern' : i % 19 ? 'tuft' : 'flowers';
      this.leaves.put({ kind, at: [x, y, ForestLie.one.high(x, y) + 0.06], size: kind === 'fern' ? r.of(0.3, 0.52) : r.of(0.2, 0.36),
        turn: r.of(-0.15, 0.15), hue: wood ? r.of(0.3, 1.4) : id === 'heath' ? r.of(0.7, 1.2) : r.of(0.3, 0.75), shade: r.of(0.7, 1.05) });
    }
  }
}
