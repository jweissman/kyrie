import type { Point } from 'kyr-cartographer';
import type { ArenaLens } from './arena-lens';
import type { ArenaPainter, Tile } from './arena-painter';
import { ArenaPiece } from './arena-piece';
import { ArenaTiles } from './arena-tiles';
import type { Arena } from './arena-types';

interface Hung { beneath: readonly Point[]; layers: readonly { tiles: ArenaTiles | ArenaPiece; least: number }[];
  part: number; under: boolean }
// How an arena is seen: its lens, the view's size, and the canvas's points to one of the page's.
interface Seen { lens: ArenaLens; size: readonly [number, number]; points: number }

// What hangs over the floor of an arena, as a great tree's crown does: drawn after all that is under it, and thinned
// while somebody walks beneath it or it is pointed beneath. The nearer the eye a layer is, the less of it is left.
export class ArenaOver {
  // What is left of each layer with somebody under it, the lowest first: a faint net of boughs, and nearly no leaves;
  // and of an arch, as much as says where it goes over.
  // How long it takes to thin, in milliseconds; and how far out from under it somebody is before it closes again, in
  // squares.
  private static readonly least = [0.28, 0.07];
  private static readonly stone = 0.16;
  private static readonly slow = 250;
  private static readonly slack = 0.8;
  // How much of the pictures' room each layer may have.
  private static readonly room = 0.2;
  private readonly all: readonly Hung[];
  constructor(arena: Arena, how: { ceiling: number; painter: ArenaPainter; wake(): void; room(): boolean;
    wait(): Promise<unknown> }) {
    const ceiling = how.ceiling * ArenaOver.room;
    this.all = (arena.overhead ?? []).map(({ beneath, layers = [], piece }) => ({ beneath, part: 1, under: false,
      layers: [...piece ? [{ least: ArenaOver.stone, tiles: new ArenaPiece(arena, piece, how) }] : [],
        ...layers.map((l, i) => ({ least: ArenaOver.least[i] ?? ArenaOver.least.at(-1)!,
          tiles: new ArenaTiles(arena, { ...how, ...l, ceiling }) }))] }));
  }
  private get layers(): Hung['layers'] { return this.all.flatMap(h => h.layers); }
  get bytes(): number { return this.layers.reduce((n, { tiles }) => n + tiles.bytes, 0); }
  async ready(): Promise<void> { await Promise.all(this.layers.map(async l => l.tiles.ready())); }
  drop(): void { for (const { tiles } of this.layers) { tiles.drop(); } }
  // Its tiles as they are seen, so many milliseconds on. by: whoever is under it, and where it is pointed beneath.
  laid({ lens, size, points }: Seen, by: readonly Point[], ms: number): { tiles: Tile[]; more: boolean } {
    const out: Tile[] = [];
    let more = false;
    for (const hung of this.all) {
      hung.under = by.some(at => ArenaOver.under(hung, at));
      const to = hung.under ? 0 : 1, step = ms / ArenaOver.slow;
      hung.part += Math.max(-step, Math.min(step, to - hung.part));
      for (const { tiles, least } of hung.layers) {
        const laid = tiles.laid(lens, size, points), part = least + (1 - least) * hung.part;
        for (const t of laid.tiles) { out.push({ ...t, part: t.part * part }); }
        more ||= laid.more;
      }
      more ||= hung.part !== to;
    }
    return { tiles: out, more };
  }
  private static under({ beneath, under }: Hung, [x, y]: Point): boolean {
    const { slack } = this;
    return this.within(beneath, [x, y]) || (under && ([[slack, 0], [-slack, 0], [0, slack], [0, -slack]] as const)
      .some(([dx, dy]) => this.within(beneath, [x + dx, y + dy])));
  }
  private static within(line: readonly Point[], [x, y]: Point): boolean {
    let inside = false;
    for (const [i, [ax, ay]] of line.entries()) {
      const [bx, by] = line.at(i - 1)!;
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) { inside = !inside; }
    }
    return inside;
  }
}
