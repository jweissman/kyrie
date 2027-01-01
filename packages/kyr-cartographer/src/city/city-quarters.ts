import type { Point } from '../plan-types';
import { Convexes } from './convex';
import { CitySeeds } from './city-seeds';
import { CityWorks, type CityWork } from './city-work';

// Which quarter has which ground. Each likes to be near to some things and away from others, and takes ground beside
// its own, the best first, until it has its share.
export class CityQuarters {
  private readonly area: number[];
  private readonly likes = new Map<string, number[]>();
  private constructor(private readonly work: CityWork) { this.area = work.cells.map(c => Convexes.size(c.of)); }
  static seat(work: CityWork): void {
    const quarters = new CityQuarters(work);
    for (const walled of [true, false]) { quarters.spread(walled); }
    for (const [id, { name, kind, air }] of Object.entries(work.book.quarters)) {
      const rim = CityWorks.rim(work, n => work.of[n] === id)[0];
      if (rim) { work.made.quarters.push({ id: `quarter ${id}`, by: { pattern: id, from: [] }, name, kind, air,
        outline: CityWorks.round(work.land.round(rim.of)) }); }
    }
  }
  private spread(walled: boolean): void {
    const { work } = this, { cells, book } = work;
    const names = Object.keys(book.quarters).filter(id => book.quarters[id]!.walled === walled);
    const free = new Set(cells.filter(c => !c.seed.of && CityWorks.walled(work, c.n) === walled).map(c => c.n));
    const whole = [...free].reduce((sum, n) => sum + this.area[n]!, 0), sum = names.reduce((s, id) =>
      s + book.quarters[id]!.share, 0), has = new Map(names.map(id => [id, 0]));
    const begun = new Map(names.map(id => [id, 0])), rims = new Map(names.map(id => [id, new Set<number>()]));
    for (const id of names) { this.likes.set(id, cells.map(({ n, seed }) => this.liked(id, seed.at, n))); }
    while (free.size && names.length) {
      const id = names.reduce((a, b) => this.full(b, has) < this.full(a, has) ? b : a);
      const rim = [...rims.get(id)!].filter(n => free.has(n)), like = this.likes.get(id)!;
      const from = rim.length && begun.get(id)! >= (book.quarters[id]!.spots ?? 1) ? rim : this.afield(id, free);
      begun.set(id, begun.get(id)! + 1);
      const best = from.reduce((a, b) => like[b]! > like[a]! ? b : a);
      free.delete(best); work.of[best] = id;
      has.set(id, has.get(id)! + this.area[best]! / (whole * book.quarters[id]!.share / sum));
      for (const n of cells[best]!.beside) { if (n >= 0) { rims.get(id)!.add(n); } }
    }
  }
  // The ground that a quarter may begin on: not beside itself, while there is other.
  private afield(id: string, free: ReadonlySet<number>): number[] {
    const { cells, of } = this.work, own = cells.filter(c => of[c.n] === id).map(c => c.seed.at);
    const all = [...free], far = all.filter(n => own.every(([x, y]) =>
      Math.hypot(cells[n]!.seed.at[0] - x, cells[n]!.seed.at[1] - y) > 260));
    return far.length ? far : all;
  }
  private full(id: string, has: ReadonlyMap<string, number>): number { return has.get(id)!; }
  private liked(id: string, at: Point, n: number): number {
    const { work: { book, chance } } = this;
    return Object.entries(book.quarters[id]!.seat).reduce((sum, [what, by]) => sum + by * this.near(what, at), 0)
      + 0.06 * chance.about(id).of(`likes ${n}`);
  }
  // How near a place is to something, from 1 at it to 0 far off.
  private near(what: string, [s, d]: Point): number {
    const { seats, bank, land, gates, net } = this.work, far = (p: Point, by: number): number =>
      Math.exp(-Math.hypot(s - p[0], d - p[1]) / by);
    switch (what) {
      case 'castle': return far(Convexes.middle(seats.castle), 260);
      case 'close': return far(Convexes.middle(seats.close), 220);
      case 'market': return far(seats.market, 220);
      case 'river': return Math.exp(-(Math.abs(d) - bank) / 90);
      case 'bridge': return Math.max(...seats.bridges.map(b => far([b, Math.sign(d) * bank], 160)));
      case 'gate': return Math.max(0, ...gates.map(g => far(net.at.get(g)!, 180)));
      case 'wall': return Math.min(1, CitySeeds.out(seats, [s, d]) ** 3);
      case 'hill': return land.high([s, d]) / 25;
      case 'north': return d < 0 ? 1 : 0;
      case 'downstream': return 0.5 + (s - seats.gate[0]) / (2 * seats.wall.across);
      default: return 0;
    }
  }
}
