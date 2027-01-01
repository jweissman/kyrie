import type { Chance } from '../chance';
import type { Point } from '../plan-types';
import type { GrainPattern, QuarterPattern } from './city-book';
import { Convexes, type Convex, type Sided } from './convex';
import { CityNet } from './city-net';
import { CityHouses, type Plot } from './city-houses';
import { CityWorks, type CityWork } from './city-work';

// The ground of each cell cut up: into blocks, by lanes; each block into plots, by its quarter's grain; and what is
// left in the middle of one is its court.
export class CityBlocks {
  private lanes = 0;
  private constructor(private readonly work: CityWork, private readonly n: number, private readonly by: QuarterPattern,
    private readonly chance: Chance) {}
  static all(work: CityWork, taken: ReadonlySet<number>): void {
    for (const { n } of work.cells) {
      const by = CityWorks.pattern(work, n);
      if (by && !taken.has(n)) { new CityBlocks(work, n, by, work.chance.about(`cell ${n}`)).cut(); }
    }
  }
  // A cell without its streets.
  static ground(work: CityWork, n: number): Sided {
    const { of, beside, ends } = work.cells[n]!;
    return Convexes.tidy(Convexes.within({ of, sides: of.map((_, i) => i) }, i => {
      const one = work.net.all.get(CityNet.key(ends[i]!, ends[(i + 1) % ends.length]!));
      return one && beside[i]! >= 0 ? CityWorks.wide(work, one) / 2 : 0.5;
    }));
  }
  private cut(): void {
    const ground = CityBlocks.ground(this.work, this.n);
    if (ground.of.length > 2) { this.halve(ground, 'a'); }
  }
  private halve(block: Sided, id: string): void {
    const { by: { grain }, chance } = this, { way, long, broad } = Convexes.lies(block.of);
    const most = CityWorks.span(chance, `most ${id}`, grain.block), least = 2 * grain.plot.deep[0];
    if (Convexes.size(block.of) < most || long < least * 1.3 || broad < 6) { this.plots(block, id); return; }
    const at = Convexes.middle(block.of), skew = (chance.of(`skew ${id}`) - 0.5) * grain.skew;
    const off = (chance.of(`off ${id}`) - 0.5) * grain.skew * long * 0.35, [c, s] = [Math.cos(skew), Math.sin(skew)];
    const [dx, dy] = [-way[1] * c - way[0] * s, -way[1] * s + way[0] * c];
    const a: Point = [at[0] + way[0] * off, at[1] + way[1] * off], b: Point = [a[0] + dx, a[1] + dy];
    const halves = [[a, b], [b, a]].map(([p, q]) => Convexes.tidy(Convexes.cut(block,
      Convexes.moved(p!, q!, grain.lane / 2), 100 + this.lanes)));
    this.lane(block, [a, b], id);
    for (const [i, half] of halves.entries()) { if (half.of.length > 2) { this.halve(half, id + i); } }
  }
  private lane(block: Sided, [a, b]: readonly [Point, Point], id: string): void {
    const { work: { land, made }, by, n } = this, [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const on = block.of.flatMap((p, i) => {
      const q = block.of[(i + 1) % block.of.length]!, [u, v] = [Convexes.over(a, b, p), Convexes.over(a, b, q)];
      if (u >= 0 === v >= 0) { return []; }
      const t = u / (u - v);
      return [(p[0] + (q[0] - p[0]) * t - a[0]) * dx + (p[1] + (q[1] - p[1]) * t - a[1]) * dy];
    });
    const over = by.street / 2, [from, to] = [Math.min(...on) - over, Math.max(...on) + over];
    this.lanes++;
    made.ways.push({ id: `lane ${n} ${id}`, by: { pattern: 'lane', from: [`quarter ${this.work.of[n]}`] },
      kind: by.grain.stairs && land.high(a) > 6 ? 'stair' : 'lane', wide: by.grain.lane, paved: by.lane,
      line: CityWorks.round(land.line([[a[0] + dx * from, a[1] + dy * from], [a[0] + dx * to, a[1] + dy * to]])) });
  }
  private plots(block: Sided, id: string): void {
    const { by: { grain } } = this, all = this[grain.cut](block, id, grain);
    for (const [i, plot] of all.entries()) {
      CityHouses.stand(this.work, this.by, { ...plot, id: `${this.n} ${id} ${i}`, quarter: this.work.of[this.n]! });
    }
  }
  // Each side of a block in turn has the ground behind it, as deep as a plot is, and what is left is the court.
  private ring(block: Sided, id: string, { plot }: GrainPattern): Plot[] {
    const { chance } = this, out: Plot[] = [], { broad } = Convexes.lies(block.of);
    const deep = Math.min(CityWorks.span(chance, `deep ${id}`, plot.deep), broad * 0.5);
    let left = block;
    const sides = block.of.map((a, i): [Point, Point] => [a, block.of[(i + 1) % block.of.length]!])
      .sort(([a, b], [c, d]) => Math.hypot(d[0] - c[0], d[1] - c[1]) - Math.hypot(b[0] - a[0], b[1] - a[1]));
    for (const [i, [a, b]] of sides.entries()) {
      const [p, q] = Convexes.moved(a, b, deep), strip = Convexes.cut(left, [q, p], -5);
      left = Convexes.cut(left, [p, q], -5);
      if (strip.of.length > 2) { out.push(...this.sliced(strip, [a, b], `${id} ${i}`, plot.wide)); }
      if (left.of.length < 3) { return out; }
    }
    this.court(Convexes.tidy(left).of, id);
    return out;
  }
  private ranks(block: Sided, id: string, { plot }: GrainPattern): Plot[] {
    const { way } = Convexes.lies(block.of), at = Convexes.middle(block.of), to: Point = [at[0] + way[0], at[1] + way[1]];
    return [[at, to], [to, at]].flatMap(([a, b], i) => {
      const half = Convexes.cut(block, [a!, b!], -5), far = Convexes.along(half.of, [-way[1], way[0]]);
      const front = Convexes.moved(a!, b!, far);
      return half.of.length > 2 ? this.sliced(half, [front[1], front[0]], `${id} ${i}`, plot.wide) : [];
    });
  }
  private warren(block: Sided, id: string, grain: GrainPattern): Plot[] {
    const { way, long } = Convexes.lies(block.of), { chance } = this, [least, most] = grain.plot.wide;
    if (Convexes.size(block.of) < CityWorks.span(chance, `piece ${id}`, [least, most])
      * CityWorks.span(chance, `back ${id}`, grain.plot.deep) || long < least * 1.6) { return [{ of: block, fronts: this.fronts(block) }]; }
    const at = Convexes.middle(block.of), off = (chance.of(`cut ${id}`) - 0.5) * long * 0.3;
    const a: Point = [at[0] + way[0] * off, at[1] + way[1] * off], b: Point = [a[0] - way[1], a[1] + way[0]];
    return [[a, b], [b, a]].flatMap(([p, q], i) => {
      const half = Convexes.cut(block, [p!, q!], -5);
      return half.of.length > 2 ? this.warren(half, `${id}${i}`, grain) : [];
    });
  }
  private apart(block: Sided, id: string, grain: GrainPattern): Plot[] {
    return this.ring(block, id, grain).map(plot => ({ ...plot, apart: true }));
  }
  // The names of the sides that are on a street or a lane, and not on a neighbour.
  private fronts({ sides }: Sided): number[] { return sides.filter(side => side !== -5); }
  // A strip of ground cut across into plots, as wide as they are here.
  private sliced(strip: Sided, [a, b]: readonly [Point, Point], id: string, wide: readonly [number, number]): Plot[] {
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, way: Point = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
    const on = strip.of.map(([x, y]) => (x - a[0]) * way[0] + (y - a[1]) * way[1]), from = Math.min(...on);
    const long = Math.max(...on) - from, parts = [0];
    for (let at = 0, n = 0; at < long; n++) { at += CityWorks.span(this.chance, `wide ${id} ${n}`, wide); parts.push(at); }
    if (parts.length > 2 && long - parts.at(-2)! < wide[0]) { parts.splice(-2, 1); }
    const by = long / parts.at(-1)!, line = (t: number): [Point, Point] => {
      const p: Point = [a[0] + way[0] * (from + t * by), a[1] + way[1] * (from + t * by)];
      return [p, [p[0] - way[1], p[1] + way[0]]];
    };
    return parts.slice(1).flatMap((t, i) => {
      const [p, q] = line(t), after = i ? Convexes.cut(strip, line(parts[i]!).reverse() as [Point, Point], -5) : strip;
      const of = Convexes.tidy(i + 2 < parts.length ? Convexes.cut(after, [p, q], -5) : after);
      return of.of.length > 2 ? [{ of, fronts: this.fronts(of) }] : [];
    });
  }
  private court(of: Convex, id: string): void {
    const { work: { made, land, chance: all }, by: { court }, n } = this;
    if (of.length < 3 || !court || Convexes.size(of) < 30) { return; }
    const name = `court ${n} ${id}`, chance = all.about(name), grown = court.grown;
    made.opens.push({ id: name, by: { pattern: court.kind, from: [`quarter ${this.work.of[n]}`] }, kind: court.kind,
      outline: CityWorks.round(land.round(of, 60)), paved: court.paved });
    if (grown) { CityHouses.grow(this.work, of, { kind: grown, each: court.each ?? 90 }, { name, chance }); }
  }
}
