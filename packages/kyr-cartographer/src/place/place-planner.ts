import { Chance } from '../chance';
import type { Side } from '../plan-types';
import { PlaceEdges } from './place-edges';
import { PlaceGround } from './place-ground';
import { PlaceRoads } from './place-roads';
import { PlaceSites } from './place-sites';
import { PlaceTrue } from './place-true';
import type { Place, PlaceBook, PlaceCell } from './place-types';
import { PlaceUses } from './place-uses';
import { PlaceWaters, type Courses } from './place-water';

// A whole place from a key (Place): the water first, then the crossing or the house that it began with, the great
// things, the wall, the roads, and last what each cell is. The same key gives the same place.
export class PlacePlanner {
  constructor(private readonly book: PlaceBook) {}
  plan(key: string, kind: string): Place {
    const { book, book: { size, cell, storey } } = this;
    // Now and then a land has no ground that is fit for all of it, and then the next of the same key is taken.
    for (let i = 0; i < 40; i++) {
      const chance = new Chance(i ? `${key} ${i}` : key), ground = new PlaceGround(chance, size, book);
      const water = PlaceWaters.of(ground, book), sites = new PlaceSites(ground, book, water);
      if (Object.entries(book.greats).some(([id, { apart }]) => (apart !== undefined || id === book.heart)
        && !sites.front(id))) { continue; }
      const roads = new PlaceRoads(ground, sites, water, book), uses = PlaceUses.of(ground, sites, book);
      this.lesser(sites, uses);
      roads.laid().lanes(n => sites.free(n) && book.uses[uses.get(n)!]!.streets !== 'none').narrowed(uses);
      const cells = this.cells(ground, { sites, water, uses, roads });
      if (!cells) { continue; }
      const { edges, walls, gates } = PlaceEdges.of(ground, { sites, roads, cells, book, water });
      const place = { key, kind, cell, storey, size, cells, edges, water: water.all, roads: roads.roads,
        bridges: roads.bridges,
        walls, gates, greats: sites.greats };
      if (!PlaceTrue.wrong(place).length) { return place; }
    }
    throw new Error(`no ${kind} can be made from ${key}`);
  }
  // The great buildings of a use, each on ground of it, once what each cell is for is known.
  private lesser(sites: PlaceSites, uses: ReadonlyMap<number, string>): void {
    for (const [id, by] of Object.entries(this.book.greats)) {
      if (by.apart !== undefined || id === this.book.heart) { continue; }
      const [use] = Object.keys(by.likes);
      sites.seat(id, { ...by, likes: {} }, n => uses.get(n) === use);
    }
  }
  // The level that each cell's ground lies at: as the land rises, a step at the most from one to the next that a road
  // joins, and each great thing level.
  private levels(ground: PlaceGround, sites: PlaceSites, water: Courses): number[] {
    // A bank is level with the bridges, and a ward that water goes through is too.
    const { narrow } = water, out = ground.rise.map((r, n) => { const off = sites.steps('bank', n); return off < 2
      || narrow.has(n) ? 1
      : 1 + Math.round(r * Math.min(1, off / 3)); });
    const held = new Set([...out.keys()].filter(n => sites.steps('bank', n) < 2 || narrow.has(n)));
    for (const { id, cells: [x, y, w, h] } of sites.greats) {
      const own = Array.from({ length: w * h }, (_, i) => ground.n([x + i % w, y + Math.floor(i / w)]));
      const like = this.book.greats[id]!.level ?? Math.round(own.reduce((s, n) => s + out[n]!, 0) / own.length);
      // Level with the ground before its front, and that no higher than its road can go up to from a bank, a level to a
      // cell.
      const front = sites.front(id)!, level = Math.min(like, sites.steps('bank', front), sites.steps('water',
        front) + 1);
      for (const n of [...own, front]) { out[n] = level; held.add(n); }
    }
    for (let again = true, k = 0; again && k < 30; k++) {
      again = false;
      for (const n of out.keys()) {
        if (held.has(n)) { continue; }
        const near = ground.about(n).filter(m => !water.of.has(m)).map(m => out[m]!), low = PlaceGround.least(near),
          high = -PlaceGround.least(near.map(m => -m));
        const to = Math.min(low + 1, Math.max(out[n]!, high - 1));
        if (to !== out[n]) { out[n] = to; again = true; }
      }
    }
    return out;
  }
  private static share(chance: number, of: number, by: number): number {
    return Math.round(Math.max(0, Math.min(1, of + by + 0.16 * (chance - 0.5))) * 100) / 100;
  }
  // One that lies a level under another has that level too, where the two are joined.
  private step(n: number, { ground, sites, water, roads, level }: { ground: PlaceGround; sites: PlaceSites;
    water: Courses; roads: PlaceRoads; level: readonly number[] }): number {
    return ground.about(n).some(m => level[m] === level[n]! + 1 && !water.of.has(m) && !water.of.has(n)
      && (roads.on.has(PlaceRoads.pair(n, m)) || (!sites.of.has(m) && !sites.of.has(n)
        && sites.inside.has(n) === sites.inside.has(m)))) ? 1 : 0;
  }
  private cells(ground: PlaceGround, { sites, water, uses,
    roads }: { sites: PlaceSites; water: Courses; uses: Map<number, string>;
    roads: PlaceRoads }): PlaceCell[] | undefined {
    const level = this.levels(ground, sites, water), { chance } = ground;
    // A road does not go up a cliff.
    if ([...roads.on.keys()].some(pair => { const [a,
      b] = pair.split(' ').map(Number); return Math.abs(level[a!]! - level[b!]!) > 1; })) { return undefined; }
    return Array.from({ length: ground.many }, (_, n): PlaceCell => {
      const great = sites.of.get(n), course = water.of.get(n), led = water.narrow.get(n),
        use = great ?? course ?? uses.get(n)!,
        by = this.book.uses[use];
      const age = Math.max(0, 1 - sites.steps('heart', n) / 9), rise = Math.min(1, ground.rise[n]! / Math.max(1,
        this.book.hills));
      const dense = PlacePlanner.share(chance.of(`dense ${n}`), by?.dense ?? 0, 0.25 * (age - 0.5)),
        wealth = PlacePlanner.share(chance.of(`wealth ${n}`), by?.wealth ?? 0.5,
        0.2 * (rise - 0.5));
      const walks = by ? Math.min(by.walks,
        Math.round(by.walks * (0.35 + 0.85 * dense) * (0.7 + 0.5 * chance.of(`walks ${n}`)))) : 0, at = level[n]!;
      const sides = ([0, 1, 2, 3] as const).filter(s => { const m = ground.next(n, s); return m < 0
        || water.of.has(m); }) as Side[];
      const bridge = roads.bridges.find(b => b.cell === ground.id(n));
      return { id: ground.id(n), at: ground.at(n), use, within: sites.inside.has(n), ground: course ? 0 : at,
        by: { pattern: use, from: [] },
        storeys: by?.storeys ?? [0, 0], wealth, age: Math.round(age * 100) / 100, dense,
        levels: course ? [0, ...bridge ? [1] : []] : [...led ? [0] : [], ...Array.from({ length: Math.max(walks,
          this.step(n, { ground, sites, water, roads, level })) + 1 }, (__, i) =>
          at + i)],
        ...led && { water: { ...led, narrow: true } },
        ...course !== undefined && { water: { course, sides } }, ...great !== undefined && { great } };
    });
  }
}
