import type { Point } from '../plan-types';
import { CityNet, type Stretch } from './city-net';
import { CitySeeds } from './city-seeds';
import type { CityWay } from './city-types';
import { CityWorks, type CityWork } from './city-work';

// The streets of a city: the great ones first, each the best way from a gate or a bridge to the middle, and gladly along
// one that there is already; and then all that is left between the cells.
export class CityStreets {
  private constructor(private readonly work: CityWork) {}
  // The gates in the wall, and the bridges over the river, before anything is known of what is between them.
  static opened(work: CityWork): void {
    const streets = new CityStreets(work);
    for (const [i, s] of work.seats.bridges.entries()) { streets.bridge(s, i); }
    streets.gates();
    streets.great();
  }
  private bridge(s: number, i: number): void {
    const { work: { net, half, bank, land, made } } = this;
    const ends = [-1, 1].map(e => net.near([s, e * bank], (_, at) => Math.abs(Math.abs(at[1]) - bank) < 0.5
      && Math.sign(at[1]) === e)) as [string, string];
    net.put({ id: `bridge ${i}`, ends, between: [-2, -2], long: bank * 2 });
    const [a, b] = ends.map(end => net.at.get(end)!) as [Point, Point], inner = (p: Point, q: Point): Point =>
      [p[0] + (q[0] - p[0]) * (bank - half - 3) / (2 * bank), p[1] + (q[1] - p[1]) * (bank - half - 3) / (2 * bank)];
    made.bridges.push({ id: `bridge ${i}`, by: { pattern: i ? 'bridge' : 'housed bridge', from: [] }, high: i ? 5 : 6,
      line: CityWorks.round(land.line([inner(a, b), inner(b, a)], 99)), wide: i ? 9 : 20, arches: i ? 5 : 7, housed: !i });
  }
  private gates(): void {
    const { work } = this, { net, chance, seats, book: { land: { gates } } } = work;
    const rim = new Set([...net.all.values()].filter(one => CityWorks.wall(work, one)).flatMap(one => one.ends));
    const from = chance.of('gates') * 0.3, { at: [x, y], across, down } = seats.wall;
    for (let i = 0; i < gates; i++) {
      const turn = 2 * Math.PI * (i + from + 0.25) / gates;
      const at = net.near([x + Math.cos(turn) * across, y + Math.sin(turn) * down], (end, [, d]) => rim.has(end)
        && Math.abs(d) > work.bank + 60 && !work.gates.some(g => Math.hypot(net.at.get(g)![0] - net.at.get(end)![0],
          net.at.get(g)![1] - d) < 260));
      if (at) { work.gates.push(at); }
    }
  }
  private great(): void {
    const { work } = this, { net, seats, gates, bank } = work, corner = (at: Point): string => net.near(at);
    const castle = corner(seats.gate), market = corner(seats.market), outer = new Set([...net.at.keys()].filter(end =>
      net.about(end).some(one => one.between.includes(-1))));
    const heads = seats.bridges.flatMap(s => [corner([s, -bank]), corner([s, bank])]);
    this.take(castle, new Set([heads[0]!]), 12, 0.1); this.take(heads[1]!, new Set([market]), 11, 0.1);
    this.take(heads[3]!, new Set([market]), 9, 0.3); this.take(heads[2]!, new Set([castle, heads[0]!]), 9, 0.3);
    for (const gate of gates) {
      this.take(gate, new Set([market, castle, ...heads]), 8.5, 0.4);
      this.take(gate, outer, 8, 0.4, true);
    }
  }
  private take(from: string, to: ReadonlySet<string>, wide: number, again: number, out = false): void {
    const { work, work: { net, main, chance } } = this;
    for (const one of net.way(from, to, s => this.cost(s, again, out) * (0.85 + 0.3 * chance.of(s.id)))) {
      main.set(one.id, Math.max(main.get(one.id) ?? 0, wide));
      void work;
    }
  }
  private cost(one: Stretch, again: number, out: boolean): number {
    const { work } = this, { between: [a, b], long, id } = one;
    if (id.startsWith('bridge')) { return long * (out ? 99 : 1); }
    if (CityNet.bank(one) || a < 0 || b < 0) { return long * 30; }
    if (CityWorks.inner(work, one)) { return Infinity; }
    if (CityWorks.wall(work, one)) { return long * 60; }
    if (CityWorks.walled(work, a) === out) { return long * 40; }
    return long * (work.main.has(id) ? again : 1);
  }
  // All of the streets, as ways: those that go on into one another as one.
  static laid(work: CityWork): void { new CityStreets(work).ways(); }
  private ways(): void {
    const { work } = this, { net } = work, left = new Map([...net.all.values()].filter(one => this.street(one))
      .map(one => [one.id, one]));
    for (const first of [...left.values()].sort((a, b) => this.wide(b) - this.wide(a) || b.long - a.long)) {
      if (!left.delete(first.id)) { continue; }
      const ends = [...first.ends];
      for (const back of [false, true]) {
        for (let next = this.on(ends, left, first, back); next; next = this.on(ends, left, first, back)) {
          left.delete(next.id);
          const end = back ? ends[0]! : ends.at(-1)!, far = next.ends[0] === end ? next.ends[1] : next.ends[0];
          if (back) { ends.unshift(far); } else { ends.push(far); }
        }
      }
      work.made.ways.push(this.way(first, ends));
    }
    this.quays();
  }
  private street(one: Stretch): boolean {
    const { work } = this, { between: [a, b] } = one;
    return a >= 0 && b >= 0 && !CityWorks.inner(work, one) && !CityWorks.wall(work, one)
      && (CityWorks.walled(work, a) || work.main.has(one.id));
  }
  private wide(one: Stretch): number { return CityWorks.near(CityWorks.wide(this.work, one)); }
  // What a street goes on into: of those as wide as it that turn from it the least, and not by much.
  private on(ends: readonly string[], left: ReadonlyMap<string, Stretch>, by: Stretch, back: boolean): Stretch
    | undefined {
    const { net } = this.work, [end, last] = back ? [ends[0]!, ends[1]!] : [ends.at(-1)!, ends.at(-2)!];
    const [p, q] = [net.at.get(last)!, net.at.get(end)!], far = Math.atan2(q[1] - p[1], q[0] - p[0]);
    let best: Stretch | undefined, least = this.work.main.has(by.id) ? 1.5 : 0.8;
    for (const one of net.about(end)) {
      if (!left.has(one.id) || this.work.main.has(one.id) !== this.work.main.has(by.id)) { continue; }
      const to = net.at.get(one.ends[0] === end ? one.ends[1] : one.ends[0])!;
      const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(to[1] - q[1], to[0] - q[0]) - far),
        Math.cos(Math.atan2(to[1] - q[1], to[0] - q[0]) - far)));
      if (turn < least) { [best, least] = [one, turn]; }
    }
    return best;
  }
  private way(one: Stretch, ends: readonly string[]): CityWay {
    const { work, work: { net, land, main, of } } = this, great = main.has(one.id), [a] = one.between;
    const inside = CityWorks.walled(work, a), quarter = of[a] ?? of[one.between[1]];
    return { id: `way ${one.id}`, by: { pattern: great ? inside ? 'great street' : 'road' : 'street',
      from: quarter ? [`quarter ${quarter}`] : [] }, kind: inside ? 'street' : 'road', wide: this.wide(one),
    line: CityWorks.round(land.line(ends.map(end => net.at.get(end)!))),
    paved: !inside ? 'gravel' : great ? 'cobble' : CityWorks.pattern(work, a)?.paved ?? 'cobble' };
  }
  private quays(): void {
    const { work: { cells, half, bank, land, made, seats } } = this, at = (half + bank) / 2;
    for (const e of [-1, 1]) {
      const all = cells.flatMap(({ of, n }) => CityWorks.walled(this.work, n) ? of : [])
        .filter(([, d]) => Math.abs(d - e * bank) < 0.5).map(([s]) => s);
      const [from, to] = [Math.min(...all), Math.max(...all)];
      made.ways.push({ id: `quay ${e < 0 ? 'north' : 'south'}`, by: { pattern: 'quay', from: ['river'] }, kind: 'quay',
        line: CityWorks.round(land.line([[from, e * at], [to, e * at]])), wide: bank - half, paved: 'cobble' });
    }
    void CitySeeds; void seats;
  }
}
