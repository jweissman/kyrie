import type { Point } from '../plan-types';
import type { GreatPart, GreatPattern } from './city-book';
import { CityBlocks } from './city-blocks';
import { Convexes, type Convex } from './convex';
import type { CityBuilding, CityMass } from './city-types';
import { CityWorks, type CityWork } from './city-work';

// Where a great building stands: its middle on the land, and how far it is turned there.
export interface Stance { at: Point; turn: number }

// The great buildings: each drawn by its own measure, and set down whole, with no side of it bent.
export class CityGreat {
  // Each quarter's own great ones, on the ground of its that suits them best; the cells that they take.
  static all(work: CityWork): Set<number> {
    const taken = new Set<number>();
    for (const [id, { great }] of Object.entries(work.book.quarters)) {
      for (const [i, name] of (great ?? []).entries()) {
        const by = work.book.great[name]!, best = this.best(work, id, by, taken);
        if (!best) { continue; }
        taken.add(best.n);
        this.stand(work, { id: `great ${id} ${i}`, name, by, quarter: `quarter ${id}` }, best);
        this.ground(work, best.n, `quarter ${id}`);
      }
    }
    return taken;
  }
  // The close, with its own great one in the middle of it.
  static close(work: CityWork, name: string): void {
    const { seats, land, book } = work, at = Convexes.middle(seats.close), by = book.great[name];
    if (!by) { return; }
    this.stand(work, { id: 'great close', name, by, quarter: 'close' }, { at, turn: 0 });
    const rim = CityWorks.rim(work, n => work.cells[n]!.seed.of === 'close')[0]!;
    work.made.opens.push({ id: 'close', by: { pattern: 'close', from: [] }, kind: 'close', paved: 'grass',
      outline: CityWorks.round(land.round(rim.of)) });
  }
  private static ground(work: CityWork, n: number, quarter: string): void {
    work.made.opens.push({ id: `square ${n}`, by: { pattern: 'square', from: [quarter] }, kind: 'square',
      outline: CityWorks.round(work.land.round(CityBlocks.ground(work, n).of)),
      paved: CityWorks.pattern(work, n)?.paved ?? 'cobble' });
  }
  private static best(work: CityWork, id: string, by: GreatPattern, taken: ReadonlySet<number>): Stance & { n: number }
    | undefined {
    let best: Stance & { n: number } | undefined, most = 0.97;
    for (const { n } of work.cells) {
      if (work.of[n] !== id || taken.has(n)) { continue; }
      const { of } = CityBlocks.ground(work, n);
      if (of.length < 3) { continue; }
      const at = Convexes.middle(of), { way } = Convexes.lies(of), first = Math.atan2(way[1], way[0]);
      for (const turn of [0, 1, 2, 3].map(i => first + i * Math.PI / 2)) {
        const fits = this.fits(of, at, turn, by.size) * (1 + 0.15 * work.chance.of(`${id} ${n} ${turn > first}`));
        if (fits > most && this.fits(of, at, turn, by.size) >= 1) { [best, most] = [{ n, at, turn }, fits]; }
      }
    }
    return best;
  }
  // How many times as large it could be and still stand on a piece of ground.
  private static fits(of: Convex, at: Point, turn: number, [wide, deep]: readonly [number, number]): number {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return Math.min(...of.map((p, i) => {
      const q = of[(i + 1) % of.length]!, room = Convexes.over(p, q, at), long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [nx, ny] = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
      return room / (Math.abs(nx * c + ny * s) * wide / 2 + Math.abs(ny * c - nx * s) * deep / 2);
    }));
  }
  static stand(work: CityWork, { id, name, by, quarter, plan }: { id: string; name: string; by: GreatPattern;
    quarter: string; plan?: string }, { at, turn }: Stance): void {
    const { land, made } = work, [x, y] = land.at(at), [u, v] = land.at([at[0] + 1, at[1]]), all = turn + Math.atan2(v - y, u - x);
    const put = this.put([x, y], all), front = put([0, by.size[1] / 2]);
    made.buildings.push({ id, by: { pattern: name, from: [quarter] }, quarter, kind: by.kind,
      ...by.name && { name: by.name }, masses: by.parts.flatMap(part => this.masses(part, put, all)),
      doors: [{ at: CityWorks.round([front])[0]!, to: '' }], ...plan && { plan },
      chimneys: (by.chimneys ?? []).map(c => ({ at: CityWorks.round([put(c)])[0]!, high: 26, smokes: true })) });
  }
  static put([x, y]: Point, turn: number): (at: Point) => [number, number] {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return ([u, v]) => [x + u * c - v * s, y + u * s + v * c];
  }
  static masses(part: GreatPart, put: (at: Point) => [number, number], turn: number): CityMass[] {
    const { at: [x, y, w, h], many, both, round } = part, [n, dx, dy] = many ?? [1, 0, 0];
    return Array.from({ length: n }, (_, i) => both ? [1, -1] : [1].map(e => e)).flatMap((sides, i) => sides.map((e): CityMass => {
      const box = e > 0 ? [x + i * dx, y + i * dy, w, h] : [-x - i * dx - w, y + i * dy, w, h], [l, t] = box as [number, number];
      const of: Convex = round ? Array.from({ length: round }, (_, k): Point => {
        const a = 2 * Math.PI * (k + 0.5) / round;
        return [l + w / 2 + Math.cos(a) * w / 2, t + h / 2 + Math.sin(a) * h / 2];
      }) : Convexes.box([l, t, w, h]);
      const along = (((part.along ?? (w >= h ? 0 : 0.25)) + turn / (2 * Math.PI)) % 0.5 + 0.5) % 0.5;
      return { outline: CityWorks.round(of.map(put)), foot: part.foot ?? 0, high: part.high, rise: part.rise ?? 0,
        roof: part.roof ?? 'flat', along: Math.round(along * 1000) / 1000, walls: part.walls, covered: part.covered ?? 'lead',
        storeys: part.storeys ?? 1, windows: part.windows ?? 'none', ...part.buttressed && { buttressed: true as const } };
    }));
  }
  static building(made: CityBuilding[], one: CityBuilding): void { made.push(one); }
}
