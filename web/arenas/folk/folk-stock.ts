import type { Point } from 'kyr-cartographer';
import type { Chore, Job, Place, Stock, Trade, Wish } from './folk-types';
import told from './trades.json';

// What lies where in a town, and what of it is spoken for (DR-721): every thing is counted, and is in one place or in
// one pair of hands. What a place wants and has not is work, for whoever does such work.
export class FolkStock {
  static readonly trades = told.trades as unknown as Readonly<Record<string, Trade>>;
  private static readonly wants = told.wants.all as unknown as Readonly<Record<string, Readonly<Record<string, Wish>>>>;
  // What lies there, what of it somebody is on their way for, and what is on its way there.
  private readonly lie: Record<string, Stock> = {};
  private readonly kept: Record<string, Stock> = {};
  private readonly due: Record<string, Stock> = {};
  // For how long each place has been without what it wants, in seconds.
  private readonly bare: Record<string, number> = {};
  constructor(readonly places: readonly Place[]) {
    for (const { id, has = {} } of places) { [this.lie[id], this.kept[id], this.due[id]] = [{ ...has }, {}, {}]; }
  }
  has({ id }: Pick<Place, 'id'>, good: string): number { return this.lie[id]![good] ?? 0; }
  // All that lies there, of whatever kind.
  all({ id }: Pick<Place, 'id'>): number { return FolkStock.sum(this.lie[id]!); }
  get total(): number { return this.places.reduce((sum, p) => sum + this.all(p), 0); }
  private static sum(stock: Stock): number { return Object.values(stock).reduce((a, b) => a + b, 0); }
  put({ id }: Pick<Place, 'id'>, good: string, many: number): void {
    const now = this.lie[id]!;
    now[good] = (now[good] ?? 0) + many;
    if (now[good]! < 0) { throw new Error(`${id} has no more ${good} to give`); }
  }
  free(p: Place, good: string): number { return this.has(p, good) - (this.kept[p.id]![good] ?? 0); }
  // How many more of a thing a place would have now: none until it has as few as it asks at.
  asks(p: Place, good: string): number {
    const wish = FolkStock.wants[p.role]?.[good], there = this.has(p, good) + (this.due[p.id]![good] ?? 0);
    return !wish || there > wish.asks ? 0 : wish.holds - there;
  }
  // The nearest work of these kinds that waits for somebody who is at a place. open: whether a place can be worked at
  // now.
  offers(chores: readonly Chore[], [x, y]: Point, open: (p: Place) => boolean): Job | undefined {
    let best: Job | undefined, least = Infinity;
    for (const { good, load, many = 1, ...c } of chores) {
      const wants = this.places.filter(p => p.role === c.to && open(p) && this.asks(p, good) > 0);
      const gives = wants.length ? this.places.filter(p => p.role === c.from && open(p) && this.free(p, good) > 0) : [];
      for (const from of gives) {
        for (const to of wants) {
          const long = Math.hypot(from.at[0] - x, from.at[1] - y) + Math.hypot(to.at[0] - from.at[0], to.at[1] - from.at[1]) * 0.2;
          if (long >= least) { continue; }
          [best, least] = [{ good, load, from, to, many: Math.min(many, this.free(from, good), this.asks(to, good)) }, long];
        }
      }
    }
    return best;
  }
  // Spoken for by whoever goes for it.
  speaks({ good, from, to, many }: Job): void { this.owes(this.kept, from, [good, many]); this.owes(this.due, to, [good, many]); }
  // Given up before it was taken.
  drops({ good, from, to, many }: Job): void { this.owes(this.kept, from, [good, -many]); this.owes(this.due, to, [good, -many]); }
  private owes(by: Record<string, Stock>, { id }: Place, [good, many]: readonly [string, number]): void {
    by[id]![good] = (by[id]![good] ?? 0) + many;
  }
  // Taken up by whoever spoke for it: as many as are still there.
  lifts(job: Job): number {
    const { good, from, to } = job, many = Math.min(job.many, this.has(from, good));
    this.owes(this.kept, from, [good, -job.many]);
    this.owes(this.due, to, [good, many - job.many]);
    this.put(from, good, -many);
    return job.many = many;
  }
  lays(job: Job): void { this.lost(job); this.put(job.to, job.good, job.many); }
  // What was on its way there is not coming.
  lost({ good, to, many }: Job): void { this.owes(this.due, to, [good, -many]); }
  // So much later: for how long each has gone without.
  on(seconds: number): void {
    for (const p of this.places) {
      for (const good of Object.keys(FolkStock.wants[p.role] ?? {})) {
        const key = `${p.id} ${good}`;
        this.bare[key] = this.has(p, good) ? 0 : (this.bare[key] ?? 0) + seconds;
      }
    }
  }
  without(p: Place, good: string): number { return this.bare[`${p.id} ${good}`] ?? 0; }
  // Somebody has asked after it, and waits as long again before they do once more.
  asked(p: Place, good: string): void { this.bare[`${p.id} ${good}`] = 0; }
}
