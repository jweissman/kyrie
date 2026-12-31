import { PlaceCensus } from '../topology/place-census';
import type { Cell } from '../topology/graph-solver';
import type { GraphWay, PlaceGraph } from '../topology/place-graph';
import type { Drawing, PlaceDrawn, PlaceTemplates } from '../topology/place-templates';
import { ShapeReading } from '../topology/shape-reading';

// A drawn place on a page of plain characters (OR-13782), so that its author sees its shape at a glance: a floor at a
// time, each room by its role where its cell is, each way between neighbours by how it goes, and the ways no line can
// be drawn for written under it; and beside it, what many keys come to.
type Laid = Pick<PlaceDrawn, 'cells' | 'spans'>;
// The cells the rooms of a floor take, each room's together, the first of them where its name is; and of the ways
// between neighbours, from which cell to which.
type Taken = ReadonlyMap<string, readonly Cell[]>;
type Lines = ReadonlyMap<GraphWay, readonly [Cell, Cell]>;
export class PlacePrint {
  static readonly marks = '-- walk  ~~ long way  ==: stair, ladder or shaft  >v<^ one way  ? hidden  # barred'
    + '  % locked';
  private static readonly doors = { found: '?', made: '#', unlocked: '%' };
  static drawn(key: string, { graph, refused, plain, told, ...laid }: PlaceDrawn): string[] {
    const depths = [...new Set(graph.places.map(p => p.depth))].sort((a, b) => a - b);
    const again = plain ? `every draw refused: its plain shape (${refused[0]})`
      : refused.length ? `asked ${refused.length + 1} times: ${[...new Set(refused)].join('; ')}` : '';
    return [`${key}: ${this.shape(graph)}`, ...again ? [again] : [],
      ...Object.entries(told).filter(([k, v]) => !k.startsWith('_') && typeof v !== 'object')
        .map(([k, v]) => `${k}: ${String(v)}`), ...this.kept(graph),
      ...depths.flatMap(d => ['', ...depths.length > 1 ? [this.storey(graph, depths, d)] : [],
        ...this.floor(graph, laid, d)])];
  }
  // A floor by its number from the first there is; or, where some stand over the way in, by how far up or down it is.
  private static storey(graph: PlaceGraph, depths: readonly number[], depth: number): string {
    const n = depth - graph.places.find(p => p.id === graph.entry)!.depth;
    if (depths[0]! - depth + n >= 0) { return `Floor ${depths.indexOf(depth) + 1}`; }
    return n ? `Floor ${Math.abs(n)} ${n < 0 ? 'up' : 'down'}` : 'The ground floor';
  }
  // Its realms, each with who may be there and how many rooms are in it and in none within it; what has befallen it and
  // in how many rooms; and what is lost.
  private static kept(graph: PlaceGraph): string[] {
    const { places } = graph, realms = this.tally(places.flatMap(p => p.realms?.slice(-1) ?? [])
      .map(r => `${r.id} ${r.access}`));
    const since = this.tally(places.flatMap(p => p.since ?? [])), lost = places.filter(p => p.now === 'lost');
    return [realms && `realms: ${realms}`, since && `since: ${since}`,
      lost.length && `lost: ${lost.map(p => this.name(graph, p.id)).join(', ')}`].filter(x => !!x) as string[];
  }
  private static tally(all: readonly string[]): string {
    return [...new Set(all)].map(x => `${x} ${all.filter(y => y === x).length}`).join(', ');
  }
  // How large it is, how many ways round it has and how many dead ends, every door of it open.
  private static shape(graph: PlaceGraph): string {
    const { places, loops, deadEnds } = this.read(graph);
    return `rooms ${places}, ways round ${loops}, dead ends ${deadEnds}`;
  }
  private static read(graph: PlaceGraph) {
    return ShapeReading.counted({ ...graph, ways: graph.ways.map(({ opens: _opens, ...w }): GraphWay => w) });
  }
  private static floor(graph: PlaceGraph, { cells, spans }: Laid, depth: number): string[] {
    const here = graph.places.filter(p => p.depth === depth), on = new Set(here.map(p => p.id));
    const ways = graph.ways.filter(w => on.has(w.a) || on.has(w.b));
    const taken = this.taken(here.map(p => p.id), { cells, spans }), lines = this.lines(ways, taken);
    const lined = [...lines.keys()], ids = here.map(p => p.id);
    const grid = taken.size === ids.length ? this.grid(graph, taken, lines) : ids;
    return [...grid, ...ways.filter(w => !lined.includes(w) && on.has(w.a)).map(w => this.said(graph, w)),
      ...lined.filter(w => w.key).map(w =>
        `${this.name(graph, w.a)} to ${this.name(graph, w.b)}: its key at ${this.name(graph, w.key!)}`)];
  }
  private static taken(ids: readonly string[], { cells, spans }: Laid): Taken {
    return new Map(ids.filter(id => cells.has(id)).map(id => {
      const [x, y] = cells.get(id)!, [w, h] = spans.get(id) ?? [1, 1];
      return [id, Array.from({ length: w * h }, (_, i): Cell => [x + i % w, y + Math.floor(i / w)])];
    }));
  }
  private static lines(ways: readonly GraphWay[], taken: Taken): Lines {
    return new Map(ways.flatMap((way): [GraphWay, [Cell, Cell]][] => {
      const [from, to] = [taken.get(way.a) ?? [], taken.get(way.b) ?? []];
      const pair = from.flatMap(p => to.map((q): [Cell, Cell] => [p, q])).find(([p, q]) =>
        Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1);
      return pair ? [[way, pair]] : [];
    }));
  }
  // A room by its role where no other has it, else by where it stands.
  private static name({ places }: PlaceGraph, id: string): string {
    const role = places.find(p => p.id === id)?.role;
    return role && places.filter(p => p.role === role).length === 1 ? role : id;
  }
  private static said(graph: PlaceGraph, { a, b, kind, minutes, oneWay, opens, openedAt, key }: GraphWay): string {
    const [from, to] = [this.name(graph, a), this.name(graph, b)];
    return [`${from} to ${to}: ${kind}, ${minutes} min`, oneWay && 'one way', openedAt ? `opened from ${from} alone`
      : opens && { found: 'hidden', made: 'barred', unlocked: 'locked' }[opens],
    key && `its key at ${this.name(graph, key)}`]
      .filter(x => !!x).join(', ');
  }
  // The rooms in their cells, each as wide as the longest name, five characters between two and a line under each. A
  // room of several cells is drawn over all of them, its name at the top.
  private static grid(graph: PlaceGraph, taken: Taken, lines: Lines): string[] {
    const role = new Map(graph.places.map(p => [p.id, p.id === graph.entry ? `*${p.role}` : p.role ?? p.id]));
    const wide = [...taken.keys()].reduce((n, id) => Math.max(n, role.get(id)!.length), 0) + 2;
    const ys = [...taken.values()].flat().map(c => c[1]).sort((a, b) => a - b);
    const top = ys[0]!, rows = ys.at(-1)! - top + 1;
    const page = Array.from({ length: rows * 2 - 1 }, () => new Map<number, string>());
    for (const [id, cells] of taken) {
      const [x, y] = cells[0]!, [right, down] = cells.at(-1)!, inner = (right - x) * (wide + 5) + wide - 2;
      for (let line = (y - top) * 2; line <= (down - top) * 2; line++) {
        const text = line === (y - top) * 2 ? this.middle(role.get(id)!, inner) : '.'.repeat(inner);
        page[line]!.set(x * (wide + 5), `[${text}]`);
      }
    }
    for (const [w, [[ax, ay], [bx, by]]] of lines) {
      if (ay === by) {
        page[(ay - top) * 2]!.set(Math.min(ax, bx) * (wide + 5) + wide, this.across(w, bx > ax));
      } else {
        page[(Math.min(ay, by) - top) * 2 + 1]!.set(ax * (wide + 5), this.middle(this.down(w, by > ay), wide));
      }
    }
    return page.map(row => [...row].sort(([a], [b]) => a - b)
      .reduce((line, [x, text]) => line.padEnd(x) + text, '').trimEnd());
  }
  private static middle(text: string, wide: number): string {
    return text.padStart(Math.floor((wide + text.length) / 2)).padEnd(wide);
  }
  private static across(w: GraphWay, on: boolean): string {
    const line = w.kind === 'tunnel' ? '-' : w.kind === 'crawl' ? '~' : '=', arrow = w.oneWay ? on ? '>' : '<' : line;
    return line.repeat(2) + (w.opens ? this.doors[w.opens] : w.oneWay ? arrow : line) + line.repeat(2);
  }
  private static down(w: GraphWay, on: boolean): string {
    const line = w.kind === 'tunnel' ? '|' : w.kind === 'crawl' ? '~' : ':';
    return w.opens ? this.doors[w.opens] : w.oneWay ? on ? 'v' : '^' : line;
  }
  // Several side by side, as many to a row as there is room for.
  static beside(blocks: readonly string[][], columns: number): string[] {
    const rows: string[][][] = [];
    let used = Infinity;
    for (const block of blocks) {
      const wide = block.reduce((n, l) => Math.max(n, l.length), 0) + 4;
      if (used + wide - 4 > columns) { rows.push([]); used = 0; }
      rows.at(-1)!.push(block); used += wide;
    }
    return rows.flatMap((row, i) => [...i ? [''] : [], ...this.joined(row)]);
  }
  private static joined(blocks: readonly string[][]): string[] {
    const wides = blocks.map(b => b.reduce((n, l) => Math.max(n, l.length), 0) + 4);
    return Array.from({ length: blocks.reduce((n, b) => Math.max(n, b.length), 0) }, (_, i) =>
      blocks.map((b, n) => (b[i] ?? '').padEnd(wides[n]!)).join('').trimEnd());
  }
  // How many keys may draw nothing before no more are asked: a template so wrong is slow, and is known for what it is.
  static readonly enough = 5;
  static counted(places: PlaceTemplates, template: string, drawing: Drawing = {}): string[] {
    const { keys, again, fell, why, drawn } = PlaceCensus.of(places, template, drawing, this.enough);
    const read = drawn.map(d => this.read(d.graph)), first = keys - again - fell.length;
    return [`${keys} keys: ${first} drawn at the first asking, ${again} after more, ${fell.length} never`
      + (fell.length ? ` (${fell.join(', ')})${keys < PlaceCensus.keys ? ', and no more were asked' : ''}` : ''),
    ...read.length ? [this.spread('rooms', read.map(r => r.places)), this.spread('ways round', read.map(r => r.loops)),
      this.spread('dead ends', read.map(r => r.deadEnds))] : [],
    ...why.slice(0, 5).map(([reason, n]) => `refused ${n}: ${reason}`)];
  }
  // How many of the draws have each number of a thing; or, where there are many numbers, the least, middle and most.
  private static spread(what: string, all: readonly number[]): string {
    const of = [...new Set(all)].sort((a, b) => a - b), sorted = [...all].sort((a, b) => a - b);
    if (of.length > 9) { return `  ${what}: ${of[0]} to ${of.at(-1)}, ${sorted[sorted.length >> 1]} in the middle`; }
    return `  ${what}: ${of.map(n => `${n} in ${all.filter(x => x === n).length}`).join(', ')}`;
  }
}
