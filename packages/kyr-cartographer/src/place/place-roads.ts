import type { Side } from '../plan-types';
import { PlaceGround } from './place-ground';
import type { PlaceSites } from './place-sites';
import type { PlaceBook, PlaceBridge, PlaceRoad } from './place-types';
import type { Courses } from './place-water';

// The bridges, the gates and the roads that are known for one, each the shortest way that the ground lets it go: from
// the first crossing to every great thing and every gate, and on from each gate to the land's end.
export class PlaceRoads {
  readonly roads: PlaceRoad[] = [];
  readonly bridges: PlaceBridge[] = [];
  // Every pair of cells that a road goes between, and how wide it is there.
  readonly on = new Map<string, number>();
  // Which way each bridge goes.
  private readonly over = new Map<number, 0 | 1>();
  constructor(private readonly ground: PlaceGround, private readonly sites: PlaceSites, private readonly water: Courses,
    private readonly book: PlaceBook) {
    this.bridged(); this.gated();
  }
  static pair(a: number, b: number): string { return a < b ? `${a} ${b}` : `${b} ${a}`; }
  private bridge(n: number, housed: boolean): void {
    const { ground, sites, water, bridges } = this, along = sites.over(n);
    if (along === undefined || bridges.some(b => b.cell === ground.id(n))) { return; }
    bridges.push({ id: `bridge ${bridges.length + 1}`, by: { pattern: housed ? 'housed bridge' : 'bridge',
      from: [water.of.get(n)!] },
      cell: ground.id(n), along, level: 1, housed });
  }
  // The first where the place began; then one on each stretch of water within the wall, as far from the rest as may be.
  private bridged(): void {
    const { ground, sites, water, bridges, book } = this, can = [...water.of.keys()].filter(n => sites.inside.has(n)
      && sites.over(n) !== undefined && [0, 2].every(s => sites.inside.has(ground.next(n,
        (sites.over(n)! + s) as Side)))),
      had: number[] = [];
    const first = can.length ? can.reduce((a, b) => ground.far(b, sites.heart) < ground.far(a, sites.heart) ? b : a)
      : undefined;
    if (first !== undefined) { this.bridge(first, book.housed); had.push(first); }
    for (const { id } of water.all) {
      const own = can.filter(n => water.of.get(n) === id && !had.includes(n));
      if (own.length && !had.some(n => water.of.get(n) === id)) {
        const n = own[Math.floor(own.length / 2)]!;
        this.bridge(n, false); had.push(n);
      }
    }
    while (bridges.length < book.bridges) {
      const left = can.filter(n => !had.includes(n)).map(n => ({ n, far: PlaceGround.least(had.map(m =>
        ground.far(n, m))) }));
      if (!left.length) { break; }
      const next = left.reduce((a, b) => b.far > a.far ? b : a);
      if (next.far < 2) { break; }
      this.bridge(next.n, false); had.push(next.n);
    }
    this.joined(can);
  }
  // No piece of it is cut off by water: where two are, they have a bridge between them, if one can be.
  private joined(can: readonly number[]): void {
    const { ground, sites } = this, over = new Set(this.bridges.map(b => b.cell)), piece = new Map<number, number>();
    for (const n of sites.inside) {
      if (piece.has(n) || !sites.free(n)) { continue; }
      const own = [n];
      piece.set(n, n);
      for (const at of own) {
        const beyond = ([0, 1, 2, 3] as const).flatMap(s => {
          const m = ground.next(at, s);
          return over.has(ground.id(m)) && sites.over(m) === s % 2 ? [ground.next(m, s)] : [m];
        });
        for (const m of beyond) { if (sites.inside.has(m) && sites.free(m) && !piece.has(m)) { piece.set(m,
          n); own.push(m); } }
      }
    }
    const next = can.find(n => {
      const along = sites.over(n)!, [a, b] = [along, along + 2].map(s => piece.get(ground.next(n, s as 0 | 1 | 2 | 3)));
      return !over.has(ground.id(n)) && a !== undefined && b !== undefined && a !== b;
    });
    if (next !== undefined) { this.bridge(next, false); this.joined(can); }
  }
  private open(n: number): boolean { return this.sites.free(n) && !this.water.narrow.has(n); }
  private gated(): void {
    const { ground, sites, book: { wall } } = this, { inside, heart } = sites, [x, y] = ground.at(heart);
    const can = [...inside].filter(n => this.open(n) && ground.about(n).some(m => !inside.has(m) && this.open(m)));
    const from = ground.chance.of('gates') * 2 * Math.PI;
    for (let i = 0; i < wall.gates; i++) {
      const at = from + i * 2 * Math.PI / wall.gates;
      const [{ n } = { n: undefined }] = can.filter(m => sites.gates.every(([g]) => ground.far(g, m) > 3)).map(m => {
        const [u, v] = ground.at(m), turn = Math.atan2(v - y, u - x) - at;
        return { n: m, off: Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) };
      }).sort((a, b) => a.off - b.off);
      const out = n === undefined ? undefined : ground.about(n).find(m => !inside.has(m) && this.open(m));
      if (n !== undefined && out !== undefined) { sites.gates.push([n, out]); }
    }
  }
  private cell(id: string): number {
    const [, x, y] = id.split(' ').map(Number);
    return this.ground.n([x!, y!]);
  }
  private get begin(): number {
    const { ground, sites, sites: { heart } } = this;
    return sites.dry(heart) ? heart : ground.about(heart).find(n => sites.free(n)) ?? heart;
  }
  private cost(n: number, was: number): number {
    const { ground, water, sites: { of, inside, gates }, on, over } = this, pair = PlaceRoads.pair(n, was);
    const [along, from] = [n, was].map(m => water.of.has(m) ? over.get(m) ?? this.sites.over(m) : undefined);
    const side = ground.side(was, n) % 2, across = [along, from].some(a => a !== undefined && a !== side);
    // A bridge is gone over from end to end, one more being built where the way is long; and the wall is gone through
    // at a gate.
    if (of.has(n) || (water.of.has(n) && along === undefined) || across
      || (inside.has(n) !== inside.has(was) && !gates.some(([a, b]) => (a === n && b === was) || (a === was
        && b === n)))) { return 1e6; }
    return (on.has(pair) ? 0.35 : 1) + Math.abs(ground.rise[n]! - ground.rise[was]!) * 1.5
      + (along === undefined ? 0 : over.has(n) ? 1 : 7);
  }
  private take(id: string, [a, to]: readonly [number, ReadonlySet<number>], wide: number, pattern = 'road'): void {
    const { ground, water, sites, over, on } = this, cells = ground.way(a, to, (n, was) => this.cost(n, was));
    if (cells.length < 2 || cells.slice(1).some((n, i) => this.cost(n, cells[i]!) > 1e5)) { return; }
    for (const n of cells.filter(m => water.of.has(m) && !over.has(m))) { this.bridge(n, false); over.set(n,
      sites.over(n)!); }
    this.roads.push({ id, by: { pattern, from: [ground.id(a)] }, cells: cells.map(n => ground.id(n)), wide });
    for (const [i, n] of cells.slice(1).entries()) {
      const pair = PlaceRoads.pair(n, cells[i]!);
      on.set(pair, Math.max(on.get(pair) ?? 0, wide));
    }
  }
  laid(): this {
    const { ground, sites, sites: { greats, gates }, bridges, begin, over, on } = this;
    for (const { cell, along } of bridges) { over.set(this.cell(cell), along); }
    const outer = new Set(Array.from({ length: ground.many }, (_, n) => n).filter(n => ground.about(n).length < 4
      && sites.dry(n)));
    for (const { id } of greats) {
      const at = sites.front(id);
      if (at === undefined) { continue; }
      // Its own gate is on the road too.
      on.set(PlaceRoads.pair(at, sites.door(id, at)), 8);
      if (at !== begin) { this.take(`road to ${id}`, [begin, new Set([at])], 8); }
    }
    for (const [i, [gate]] of gates.entries()) {
      this.take(`road to gate ${i + 1}`, [begin, new Set([gate])], 8);
      this.take(`way out of gate ${i + 1}`, [gate, outer], 6);
    }
    // Every bridge is on a road.
    for (const { id, cell, along } of [...bridges]) {
      const n = this.cell(cell);
      for (const side of along ? [1, 3] as const : [0, 2] as const) {
        const bank = ground.next(n, side), pair = PlaceRoads.pair(n, bank);
        if (!on.has(pair)) { this.take(`road to ${id}`, [begin, new Set([bank])], 6); on.set(pair, 6); }
      }
    }
    return this;
  }
  // A lane to each piece that has lanes of its own and that no road or street goes to, as a farm among its fields.
  lanes(own: (n: number) => boolean): this {
    const { ground, sites, begin } = this;
    let seen = this.reached(own);
    for (const n of sites.inside) {
      if (!own(n) || seen.has(n)) { continue; }
      this.take(`lane to ${ground.id(n)}`, [begin, new Set([n])], 3, 'lane');
      seen = this.reached(own);
    }
    return this;
  }
  private reached(own: (n: number) => boolean): Set<number> {
    const { ground, sites, on } = this, seen = new Set([this.begin]);
    for (const n of seen) {
      for (const m of ground.about(n)) {
        const open = own(n) && own(m) && sites.inside.has(n) === sites.inside.has(m);
        if (open || on.has(PlaceRoads.pair(n, m))) { seen.add(m); }
      }
    }
    return seen;
  }
  // And a bridge in each ward that water goes through, where a street or a road goes over that.
  narrowed(uses: ReadonlyMap<number, string>): this {
    const { ground, book, bridges, water: { narrow }, on } = this;
    for (const [n, { course, sides }] of narrow) {
      const along = sides.every(s => s % 2 === 0) ? 1 as const : 0 as const;
      if (book.uses[uses.get(n)!]!.streets === 'none' && !([along, along + 2] as Side[])
        .every(s => on.has(PlaceRoads.pair(n, ground.next(n, s))))) { continue; }
      bridges.push({ id: `bridge ${bridges.length + 1}`, by: { pattern: 'bridge', from: [course] }, cell: ground.id(n),
        along, level: 1, housed: false });
    }
    return this;
  }
}
