import { Chance, type City, type CityThing, type Point } from 'kyr-cartographer';
import { CityBuilt } from './city-built';
import { CityLand } from './city-land';
import { CityMesh, type How } from './city-mesh';
import { CityStuffs } from './city-stuffs';
import { CityThings } from './city-things';
import { CityWorks } from './city-works';
import { Flat } from './flat';

// What may be shown or hidden of a city, each by itself.
export type Layer = 'ground' | 'water' | 'streets' | 'walls' | 'buildings' | 'grown' | 'stood';
export interface Piece { layer: Layer; mesh: CityMesh }
// A light that lies on the ground about it: where, how high, how far it reaches, and its colour.
export interface Glow { at: Point; high: number; reach: number; ink: readonly [number, number, number] }

// A whole city made ready for the card, in pieces of one layer over one part of the ground, so that only those in view
// are drawn. It makes up nothing that the plan does not say.
export class CityLaid {
  // How many squares of the ground a piece is over, each way.
  private static readonly tile = 120;
  readonly land: CityLand;
  readonly things: CityThing[] = [];
  readonly glows: Glow[] = [];
  private readonly all = new Map<string, Piece>();
  constructor(readonly city: City) {
    this.land = new CityLand(city);
    this.grounds();
    this.works();
    this.houses();
    this.others();
  }
  get pieces(): Piece[] { return [...this.all.values()].filter(p => p.mesh.faces); }
  private piece(layer: Layer, [x, y]: Point): CityMesh {
    const { tile } = CityLaid, key = `${layer} ${Math.floor(x / tile)} ${Math.floor(y / tile)}`;
    const had = this.all.get(key) ?? { layer, mesh: new CityMesh() };
    this.all.set(key, had);
    return had.mesh;
  }
  // The number a thing goes by on the card: none is 0.
  private named(thing: CityThing): number { return this.things.push(thing); }
  private static own(id: string): number { return Math.floor(new Chance(id).of('own') * 256); }
  // What the ground is where nothing is laid on it: grass within and about the city.
  private grounds(): void {
    const { city: { size: [wide, tall], water, ways, opens }, land } = this, { past } = CityLand, each = 40;
    const wet = water.map(w => w.outline), grass = CityStuffs.of('grass');
    for (let y = -past; y < tall + past; y += each) {
      for (let x = -past; x < wide + past; x += each) {
        const cell: Point[] = [[x, y], [x + each, y], [x + each, y + each], [x, y + each]];
        const near = CityLaid.within(wet, cell);
        for (const piece of Flat.pieces([cell], near)) {
          land.laid(this.piece('ground', [x + 1, y + 1]), piece, p => p, { stuff: grass, thing: 0 });
        }
      }
    }
    // The greater lies under the less.
    for (const [i, open] of opens.toSorted((a, b) => Math.abs(Flat.round(b.outline)) - Math.abs(Flat.round(a.outline))).entries()) {
      this.spread(open, open.outline, { lies: 1 + Math.min(i, 60), own: CityLaid.own(open.id),
        stuff: CityStuffs.of(open.kind === 'field' ? 'field' : open.paved) });
    }
    for (const way of ways.filter(w => w.kind !== 'wall-walk')) {
      const thing = this.named(way), rank = { lane: 64, stair: 65, street: 66, quay: 67, road: 68, 'wall-walk': 0 }[way.kind];
      for (const { at, on } of Flat.strip(way.line, way.wide)) {
        const middle = Flat.middle(at);
        const from = at[0]!, to = at[1]!, side = at[3]!, along = CityLaid.unit(from, to), across = CityLaid.unit(from, side);
        for (const piece of Flat.pieces([at], CityLaid.within(wet, at))) {
          land.laid(this.piece('streets', middle), piece, ([x, y]) => [on[0]![0] + (x - from[0]) * along[0] + (y - from[1]) * along[1],
            (x - from[0]) * across[0] + (y - from[1]) * across[1]], { stuff: CityStuffs.of(way.paved), lies: rank, thing,
            windows: way.kind === 'stair' ? 1 : 0, size: [CityThings.long(way.line), way.wide] });
        }
      }
    }
  }
  private static unit(a: Point, b: Point): Point {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  }
  private static box(line: readonly Point[]): readonly [number, number, number, number] {
    const [xs, ys] = [line.map(p => p[0]), line.map(p => p[1])];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  // As much of each outline as lies about some other.
  private static within(lines: readonly (readonly Point[])[], about: readonly Point[]): Point[][] {
    const [l, t, r, b] = this.box(about);
    return lines.map(w => Flat.cut(Flat.cut(Flat.cut(Flat.cut(w, [1, 0], l), [-1, 0], -r), [0, 1], t), [0, -1], -b))
      .filter(w => w.length > 2);
  }
  private spread(thing: CityThing, outline: readonly Point[], how: Omit<How, 'out' | 'thing'>): void {
    const n = this.named(thing), wet = CityLaid.within(this.city.water.map(w => w.outline), outline);
    for (const piece of Flat.pieces([outline], wet)) {
      this.land.laid(this.piece('streets', Flat.middle(outline)), piece, p => p, { ...how, thing: n });
    }
  }
  private works(): void {
    const { city, land } = this;
    for (const wall of city.walls) { new CityWorks(this.piece('walls', wall.line[0]!), land).wall(wall, { thing: this.named(wall) }); }
    for (const bridge of city.bridges) {
      new CityWorks(this.piece('streets', bridge.line[0]!), land).bridge(bridge, { thing: this.named(bridge) });
    }
    for (const water of city.water) {
      const thing = this.named(water), level = this.level(water.outline), mesh = this.piece('water', Flat.middle(water.outline));
      for (const piece of Flat.pieces([water.outline])) {
        mesh.face(piece.map(([x, y]) => [x, y, level] as const), piece, { stuff: 0, thing, out: [0, 0, 1] });
      }
      new CityWorks(this.piece('ground', Flat.middle(water.outline)), land).bank(water, city, { thing: 0 });
    }
  }
  // The river's own height is none; any other water lies a little under the lowest of its banks.
  private level(outline: readonly Point[]): number {
    const low = Math.min(...outline.map(p => this.land.high(p)));
    return low > 3 ? low - 0.5 : 0;
  }
  private houses(): void {
    for (const one of this.city.buildings) {
      const middle = Flat.middle(one.masses[0]!.outline), mesh = this.piece('buildings', middle);
      new CityBuilt(mesh, this.land).draw(one, CityLaid.own(one.id), this.named(one));
      for (const { at } of one.doors) { this.glows.push({ at, high: this.land.high(at) + 1.5, reach: 3.2, ink: [1, 0.5, 0.18] }); }
    }
  }
  private others(): void {
    const { city: { grown, stood }, land, glows } = this;
    for (const one of grown) {
      const chance = new Chance(one.id);
      new CityThings(this.piece('grown', one.at), land).grown(one, n => chance.at(n, 0), { own: CityLaid.own(one.id), thing: this.named(one) });
    }
    for (const one of stood) {
      new CityThings(this.piece('stood', one.at), land).stood(one, 0, { own: CityLaid.own(one.id), thing: this.named(one) });
      if (one.kind === 'lamp') { glows.push({ at: one.at, high: land.high(one.at) + 2.3, reach: 6.5, ink: [1, 0.56, 0.2] }); }
    }
  }
}
