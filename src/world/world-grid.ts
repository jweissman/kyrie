import type { DeemValue } from 'deem';
import { Content } from '../content';
import { RandomStreams } from '../rules/random-streams';
import { Borders, type Side } from './land/borders';
import { PlaceNames } from './place-names';
import type { Region } from './region-writer';
import { WorldShape } from './world-shape';
import { StrategicAtlas } from './strategic-atlas';

// Where each region of a generated world lies: the first at 0,0, the one beyond its eastern border at 1,0, and so on
// as far as anyone goes. Each is a module of its own (the first is "region"; the rest are named for where they lie,
// x1y0, xm1y2) drawn from a seed of its own, so the same seed always makes the same world in every direction.
export class WorldGrid {
  static id(x: number, y: number): string { return x === 0 && y === 0 ? 'region' : `x${this.n(x)}y${this.n(y)}`; }
  static at(id: string): [number, number] | undefined {
    if (id === 'region') { return [0, 0]; }
    const m = /^x(m?\d+)y(m?\d+)$/.exec(id);
    return m ? [this.v(m[1]!), this.v(m[2]!)] : undefined;
  }
  static seed(seed: string, x: number, y: number): string { return x === 0 && y === 0 ? seed : `${seed}@${x},${y}`; }
  static next([x, y]: [number, number], side: Side): [number, number] {
    const [dx, dy] = Borders.steps[side];
    return [x + dx, y + dy];
  }
  // A region as Deem draws it, before its land is laid: enough to know what it is called and what country it is.
  // No region is called what a neighbour is called: where its first draw would be, it is drawn again (the same way
  // on every load, as its neighbours' first draws never change). Nor what a region two marches off is called, so that
  // no two countries beside one are called alike (taratejo's march-stones of Lilygrove north and south: OR-9583): of
  // two such, the later by id is called otherwise, its draws kept as drawn (RegionKey), only its name told apart.
  // A cell of a great sea is the sea's, named for it, and drawn once (see WorldShape).
  static drawn(seed: string, x: number, y: number, given: Record<string, DeemValue> = {}): Region {
    if (WorldShape.sea(x, y)) { return this.first(seed, [x, y], 0, given); }
    const near = Borders.sides.map(side => PlaceNames.regionName(this.first(seed, this.next([x, y], side))));
    for (let salt = 0; salt < 6; salt++) {
      const region = this.first(seed, [x, y], salt, given);
      if (!near.includes(PlaceNames.regionName(region))) { return this.apart(seed, [x, y], region, near); }
    }
    return this.first(seed, [x, y], 0, given);
  }
  // A region called otherwise where a region two marches off, earlier by id, is called as it is.
  private static apart(seed: string, at: [number, number], region: Region, near: string[]): Region {
    const far = this.far(at).map(c => ({ id: this.id(...c), name: PlaceNames.regionName(this.first(seed, c)) }));
    const name = PlaceNames.regionName(region), id = this.id(...at);
    if (!far.some(f => f.id < id && f.name === name)) { return region; }
    return PlaceNames.calledApart(region, [...near, ...far.map(f => f.name)], `${this.seed(seed, ...at)}:called`);
  }
  // The cells two marches from one, by the roads between: not itself, nor its neighbours.
  private static far(at: [number, number]): [number, number][] {
    const one = Borders.sides.map(side => this.next(at, side)), skip = new Set([at, ...one].map(c => this.id(...c)));
    const two = one.flatMap(c => Borders.sides.map(side => this.next(c, side)));
    return [...new Map(two.filter(c => !skip.has(this.id(...c))).map(c => [this.id(...c), c])).values()];
  }
  // A country to be laid on land, and gone into: none at a great sea's cell, which is crossed by ship and never walked
  // into (see Frontier.closed), and whose kind of country Deem's tables, knowing only land, cannot lay.
  static land(seed: string, [x, y]: [number, number], given?: Record<string, DeemValue>): Region {
    const great = WorldShape.at(x, y);
    if (great?.kind === 'sea') {
      throw new Error(`${this.id(x, y)} is ${great.name}, crossed by ship: no country is laid there to go into`);
    }
    return this.drawn(seed, x, y, given);
  }
  private static readonly draws = new Map<string, Region>();
  private static first(seed: string, [x, y]: [number, number], salt = 0,
    given: Record<string, DeemValue> = {}): Region {
    const key = `${this.seed(seed, x, y)}:${salt}:${JSON.stringify(given)}`;
    let region = this.draws.get(key);
    if (!region) {
      region = this.shaped(new Content(RandomStreams.key(this.seed(seed, x, y), 'world', 'region', ...salt ? [salt] : []))
        .generate('region', { ...given, ...WorldShape.given(x, y), ...StrategicAtlas.given(seed, x, y) }) as unknown as Region,
        [x, y], seed);
      this.draws.set(key, region);
    }
    return structuredClone(region);
  }
  // A country drawn where the world's shape holds its cell: part of the great region there, with its terrain given (a
  // sea's is the kind of country the sea is, which Deem's tables, knowing only land, do not draw), and the side of its
  // land that falls to a great sea, if one does; and the city of the canon built in it, if one is (its chief town).
  private static shaped(region: Region, [x, y]: [number, number], seed: string): Region {
    const great = WorldShape.at(x, y), shore = WorldShape.coast(x, y), seat = WorldShape.seated(x, y);
    // A country of the strategic atlas is called and shored as the atlas says (see StrategicAtlas).
    return StrategicAtlas.shaped({ ...region, ...great ? { great } : {}, ...great?.kind === 'sea' && great.terrain
      ? { terrain: great.terrain } : {}, ...shore ? { shore } : {},
    ...seat ? { seat: { identity: seat.identity, name: seat.name } } : {} }, seed, [x, y]);
  }
  // What the folk of a region call the country beyond each of its borders, and what kind of country it is.
  // A sea is seen from the shore and named, and no road goes over into it.
  static beyond(seed: string, at: [number, number]): Region['beyond'] {
    return Object.fromEntries(Borders.sides.map(side => {
      const [x, y] = this.next(at, side), drawn = this.drawn(seed, x, y);
      return [side, { name: PlaceNames.regionName(drawn), terrain: drawn.terrain,
        ...WorldShape.sea(x, y) ? { closed: true, sea: true } : {} }];
    }));
  }
  private static n(v: number): string { return v < 0 ? `m${-v}` : String(v); }
  private static v(s: string): number { return s.startsWith('m') ? -Number(s.slice(1)) : Number(s); }
}
