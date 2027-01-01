import type { Chance } from '../chance';
import type { Point } from '../plan-types';
import type { HousePattern, QuarterPattern } from './city-book';
import { Convexes, type Convex, type Sided } from './convex';
import type { CityBuilding, CityGrown, CityMass } from './city-types';
import { CityWorks, type CityWork } from './city-work';

// A piece of ground for one house: its outline, which of its sides are on a street, and whether the house stands apart
// from its neighbours.
export interface Plot { of: Sided; fronts: readonly number[]; apart?: boolean; id?: string; quarter?: string }
interface Range { of: Sided; storeys: number; front: readonly [Point, Point]; main: boolean }

// The houses, each from the pattern that its plot is given, in ranges on the sides of it that are built on.
export class CityHouses {
  private readonly chance: Chance;
  private constructor(private readonly work: CityWork, private readonly house: HousePattern, private readonly plot: Plot) {
    this.chance = work.chance.about(`house ${plot.id}`);
  }
  static stand(work: CityWork, by: QuarterPattern, plot: Plot): void {
    const chance = work.chance.about(`plot ${plot.id}`), name = CityWorks.pick(chance, 'house', by.houses);
    if (Convexes.size(plot.of.of) < 14) { return; }
    const made = chance.of('empty') < by.grain.empty || !plot.fronts.length ? undefined
      : new CityHouses(work, work.book.houses[name]!, plot).built(name);
    if (made) { work.made.buildings.push(made); return; }
    work.made.opens.push({ id: `yard ${plot.id}`, by: { pattern: 'yard', from: [`quarter ${plot.quarter}`] }, kind: 'yard',
      outline: CityWorks.round(work.land.round(plot.of.of, 60)), paved: by.court?.paved ?? 'earth' });
    if (by.court?.grown) { this.grow(work, plot.of.of, { kind: by.court.grown, each: 60 }, { name: `${plot.id}`, chance }); }
  }
  // Trees and the like on a piece of ground, one for each so many squares of it, and none at its very edge.
  static grow(work: CityWork, of: Convex, { kind, each }: { kind: CityGrown['kind']; each: number },
    { name, chance }: { name: string; chance: Chance }): void {
    const inner = Convexes.within(Convexes.named(of), () => 1.6).of, [mx, my] = Convexes.middle(of);
    if (inner.length < 3) { return; }
    const far = Math.max(...inner.map(([x, y]) => Math.hypot(x - mx, y - my))), step = Math.sqrt(each), row = kind === 'orchard';
    for (let j = -Math.ceil(far / step), n = 0; j * step < far; j++) {
      for (let i = -Math.ceil(far / step); i * step < far; i++, n++) {
        const by = row ? 0.1 : 0.8, at: Point = [mx + (i + (chance.at(n, 1) - 0.5) * by) * step,
          my + (j + (chance.at(n, 2) - 0.5) * by) * step];
        if (!Convexes.holds(inner, at)) { continue; }
        const big = 0.75 + 0.5 * chance.at(n, 3), [wide, high] = kind === 'poplar' ? [2, 11] : row ? [3.2, 4] : [5, 8];
        work.made.grown.push({ id: `${kind} ${name} ${n}`, by: { pattern: kind, from: [name] }, kind,
          at: CityWorks.round([work.land.at(at)])[0]!, wide: CityWorks.near(wide * big), high: CityWorks.near(high * big) });
      }
    }
  }
  private built(name: string): CityBuilding | undefined {
    const { work, plot, house, chance } = this, ranges = this.ranges();
    const [main] = ranges;
    if (!main) { return undefined; }
    const walls = CityWorks.pick(chance, 'walls', house.walls), covered = CityWorks.pick(chance, 'covered', house.covered);
    const masses = ranges.map((range, i) => this.mass(range, i, { walls, covered })), [a, b] = main.front;
    const tower = this.tower(masses[0]!, main), door = work.land.at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    return { id: `house ${plot.id}`, by: { pattern: name, from: [`quarter ${plot.quarter}`] },
      quarter: `quarter ${plot.quarter}`, kind: name, masses: tower ? [...masses, tower] : masses,
      doors: [{ at: CityWorks.round([door])[0]!, to: '' }], chimneys: this.chimneys(main, masses[0]!) };
  }
  // The side of the plot that its door is on: the longest of those on a street.
  private front(of: Sided): readonly [Point, Point] | undefined {
    const all = of.of.flatMap((a, i): [Point, Point][] => this.plot.fronts.includes(of.sides[i]!)
      ? [[a, of.of[(i + 1) % of.of.length]!]] : []);
    return all.sort(([a, b], [c, d]) => Math.hypot(d[0] - c[0], d[1] - c[1]) - Math.hypot(b[0] - a[0], b[1] - a[1]))[0];
  }
  private ranges(): Range[] {
    const { plot, house, chance } = this, set = house.set ?? 0;
    const all = Convexes.tidy(Convexes.within(plot.of, side => plot.apart ? Math.max(1, set)
      : plot.fronts.includes(side) ? set : 0)), front = all.of.length > 2 && this.front(all);
    if (!front) { return []; }
    const of = plot.apart && house.wide ? this.narrowed(all, front, CityWorks.span(chance, 'wide', house.wide)) : all;
    const storeys = chance.whole('storeys', house.storeys[0], house.storeys[1]), out: Range[] = [];
    let left = of;
    for (const [i, side] of house.ranges.entries()) {
      const line = this.side(left, front, side), deep = CityWorks.span(chance, `deep ${side}`, house.deep) * (i ? 0.75 : 1);
      if (!line || (i && chance.of(`wing ${side}`) >= (house.wing ?? 1))) { continue; }
      const [p, q] = Convexes.moved(line[0], line[1], deep), rest = Convexes.tidy(Convexes.cut(left, [p, q], -5));
      // What would be too narrow to be anything is built on with the rest.
      const whole = rest.of.length < 3 || Convexes.size(rest.of) < (i ? 8 : 12);
      const range = whole ? left : Convexes.tidy(Convexes.cut(left, [q, p], -5));
      if (range.of.length > 2 && Convexes.size(range.of) > 9) {
        out.push({ of: range, storeys: Math.max(1, storeys - (i ? 1 : 0)), front: line, main: !i });
      }
      if (whole) { break; }
      left = rest;
    }
    return out;
  }
  // No more of a piece of ground than is so wide, about the middle of its front.
  private narrowed(of: Sided, [a, b]: readonly [Point, Point], wide: number): Sided {
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, v] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
    const at = (t: number): Point => [(a[0] + b[0]) / 2 + u * t, (a[1] + b[1]) / 2 + v * t];
    const [p, q] = [at(wide / 2), at(-wide / 2)];
    return Convexes.tidy(Convexes.cut(Convexes.cut(of, [p, [p[0] - v, p[1] + u]], -5), [q, [q[0] + v, q[1] - u]], -5));
  }
  // The side of a piece of ground that is to the front, or to the left of whoever looks out there, and so on.
  private side({ of }: Sided, [a, b]: readonly [Point, Point], which: string): readonly [Point, Point] | undefined {
    if (which === 'front') { return [a, b]; }
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = { left: [1, 0], back: [0, 1], right: [-1, 0] }[which]!;
    const [u, v] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far], to: Point = [u * turn[0]! - v * turn[1]!, v * turn[0]! + u * turn[1]!];
    let best: readonly [Point, Point] | undefined, most = 0.5;
    for (const [i, p] of of.entries()) {
      const q = of[(i + 1) % of.length]!, long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      // What is over a side from within is to its left.
      const is = ((q[1] - p[1]) * to[0] - (q[0] - p[0]) * to[1]) / long;
      if (is > most && long > 2) { [best, most] = [[p, q], is]; }
    }
    return best;
  }
  private mass({ of: { of }, storeys, front: [a, b], main }: Range, i: number,
    { walls, covered }: Pick<CityMass, 'walls' | 'covered'>): CityMass {
    const { work: { land }, house, chance } = this, [p, q] = [land.at(a), land.at(b)];
    const roof = CityWorks.pick(chance, main ? 'roof' : `roof ${i}`, house.roof), street = house.ridge === 'street' || !main;
    const broad = Convexes.along(of, street ? [-(b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
      (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1])] : [(b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
      (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])]);
    const turn = Math.atan2(q[1] - p[1], q[0] - p[0]) / (2 * Math.PI) + (street ? 0 : 0.25);
    return { outline: CityWorks.round(of.map(at => land.at(at))), foot: 0,
      high: CityWorks.near(storeys * house.storey + 0.6 * chance.of('high')), roof,
      rise: roof === 'flat' ? 0 : CityWorks.near(Math.min(9, broad / 2 * CityWorks.span(chance, 'rise', house.rise))),
      along: Math.round(((turn % 0.5) + 0.5) % 0.5 * 1000) / 1000, walls, covered, storeys, windows: house.windows };
  }
  private tower(on: CityMass, { of: { of } }: Range): CityMass | undefined {
    const { work: { land }, house: { tower }, chance } = this;
    if (!tower || chance.of('tower') >= tower.odds) { return undefined; }
    const wide = CityWorks.span(chance, 'tower wide', tower.wide) / 2, [x, y] = Convexes.middle(of), way = Convexes.lies(of).way;
    const at: Convex = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): Point => land.at([x + (u! * way[0] - v! * way[1]) * wide,
      y + (u! * way[1] + v! * way[0]) * wide]));
    const roof = CityWorks.pick(chance, 'tower roof', tower.roof);
    return { outline: CityWorks.round(at), foot: 0, high: CityWorks.near(on.high + CityWorks.span(chance, 'tower high', tower.high)),
      rise: roof === 'flat' || roof === 'battlement' ? 0 : CityWorks.near(wide * (roof === 'spire' ? 5 : 2.4)), roof, walls: on.walls,
      covered: CityWorks.pick(chance, 'tower covered', tower.covered), storeys: on.storeys + 2, windows: 'small' };
  }
  private chimneys({ of: { of } }: Range, on: CityMass): CityBuilding['chimneys'] {
    const { work: { land }, house, chance } = this, many = Math.round(CityWorks.span(chance, 'chimneys', house.chimneys));
    const [x, y] = Convexes.middle(of);
    return Array.from({ length: many }, (_, i) => {
      const [u, v] = of[Math.floor(i * of.length / many + chance.of('chimney') * of.length) % of.length]!;
      return { at: CityWorks.round([land.at([u + (x - u) * 0.28, v + (y - v) * 0.28])])[0]!,
        high: CityWorks.near(on.high + on.rise * 0.8 + 1.5), smokes: chance.of(`smokes ${i}`) < (house.smokes ?? 0.3) };
    });
  }
}
