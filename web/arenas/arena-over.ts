import type { Point } from 'kyr-cartographer';
import type { Seeing } from './arena-eye';
import type { ArenaPainter, Tile } from './arena-painter';
import { ArenaPiece } from './arena-piece';
import { ArenaTiles } from './arena-tiles';
import type { Arena } from './arena-types';

// box: from where to where it goes, across and down.
interface Hung { beneath: readonly Point[]; box: readonly [Point, Point]; part: number; under: boolean;
  layers: readonly { tiles: ArenaTiles | ArenaPiece; least: number }[] }
// How an arena is seen: its lens, the view's size, and the canvas's points to one of the page's.
interface Seen { lens: Seeing; size: readonly [number, number]; points: number }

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
      box: ArenaOver.about(beneath),
      layers: [...piece ? [{ least: ArenaOver.stone, tiles: new ArenaPiece(arena, piece, how) }] : [],
        ...layers.map((l, i) => ({ least: ArenaOver.least[i] ?? ArenaOver.least.at(-1)!,
          tiles: new ArenaTiles(arena, { ...how, ...l, ceiling }) }))] }));
  }
  private get layers(): Hung['layers'] { return this.all.flatMap(h => h.layers); }
  get bytes(): number { return this.layers.reduce((n, { tiles }) => n + tiles.bytes, 0); }
  async ready(): Promise<void> { await Promise.all(this.layers.map(async l => l.tiles.ready())); }
  drop(): void { for (const { tiles } of this.layers) { tiles.drop(); } }
  // Whether a place is beneath any of it, so that whoever is there is not seen: beneath what is thinned, they are.
  hides(at: Point): boolean { return this.all.some(hung => hung.part > ArenaOver.thin && ArenaOver.within(hung, at)); }
  private static readonly thin = 0.5;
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
  private static under(hung: Hung, [x, y]: Point): boolean {
    const { slack } = this;
    return this.within(hung, [x, y]) || (hung.under && ([[slack, 0], [-slack, 0], [0, slack], [0, -slack]] as const)
      .some(([dx, dy]) => this.within(hung, [x + dx, y + dy])));
  }
  private static about(line: readonly Point[]): [Point, Point] {
    let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of line) { [l, t, r, b] = [Math.min(l, x), Math.min(t, y), Math.max(r, x), Math.max(b, y)]; }
    return [[l, t], [r, b]];
  }
  // Asked of every rat in each frame, so that whoever is nowhere near is told by the box, and nothing is made for it.
  private static within({ beneath: line, box: [least, most] }: Hung, at: Point): boolean {
    const x = at[0], y = at[1];
    if (x < least[0] || x > most[0] || y < least[1] || y > most[1]) { return false; }
    let inside = false;
    for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
      const a = line[i]!, b = line[j]!;
      if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) { inside = !inside; }
    }
    return inside;
  }
}
