import type { ArenaDraws } from '../arena-draws';
import told from './days.json';
import type { Flight, Soul, Sort, Spot, Town, Turn, Water } from './folk-types';
import type { Load } from './works';

interface Day { id: string; of: Sort[]; each?: [does: string, every: number]; more?: number; share?: number; cart?: true;
  led?: Sort[]; dog?: number; day: { at: string; for: [number, number]; bears?: Load }[] }

// The people of a town dealt to it by its places alone (DR-718): who there are of each kind by how many places there
// are for them, and the rest by shares; and for each of them their day, among the places where it is done.
export class FolkDeal {
  private static readonly days = told.days as unknown as readonly Day[];
  private readonly souls: Soul[] = [];
  private constructor(private readonly spots: readonly Spot[], private readonly draws: ArenaDraws) {}
  // many: how many people there are to be, whoever rows, and beasts, not counted.
  static of({ spots, flights, waters = [] }: { spots: readonly Spot[]; flights: readonly Flight[];
    waters?: readonly Water[] }, many: number, draws: ArenaDraws): Town {
    const deal = new this(spots, draws);
    for (const d of this.days.filter(({ each }) => each)) { deal.posts(d); }
    deal.shares(many);
    for (const [i, water] of waters.entries()) {
      deal.souls.push({ id: `rower-${i}`, of: 'rower', n: 20 + i * 3, day: [], water });
    }
    return { spots, flights, souls: deal.souls };
  }
  private places(does: string): string[] { return this.spots.filter(s => s.does === does).map(s => s.id); }
  private posts(d: Day): void {
    const [does, every] = d.each!, many = Math.ceil(this.places(does).length / every);
    for (let i = 0; i < (many && many + (d.more ?? 0)); i++) { this.one(d, i); }
  }
  private shares(many: number): void {
    const had = this.souls.filter(s => !['dog', 'cat', 'horse'].includes(s.of)).length, by = FolkDeal.days.filter(d => d.share);
    const whole = by.reduce((sum, d) => sum + d.share!, 0);
    for (const d of by) { for (let i = 0; i < Math.round((many - had) * d.share! / whole); i++) { this.one(d, i); } }
  }
  private one(d: Day, i: number): void {
    const id = `${d.id}-${i}`, doors = this.places('enters'), n = Math.floor(this.draws.of('looks', id) * 1000);
    const home = doors[Math.floor(this.draws.of('home', id) * doors.length)];
    const day = d.day.map(({ at, ...turn }): Turn => ({ ...turn, at: at === 'home' ? home ? [home] : [] : this.places(at) }))
      .filter(({ at }) => at.length);
    if (!day.length) { return; }
    // Not all of a kind are at the same part of their day.
    const from = Math.floor(this.draws.of('from', id) * day.length);
    this.souls.push({ id, of: d.of[i % d.of.length]!, n: n - n % 8 + i % 8, ...d.cart && { cart: true },
      day: [...day.slice(from), ...day.slice(0, from)] });
    if (d.led) { this.souls.push({ id: `${id}-led`, of: d.led[0]!, n, day: [], with: id }); }
    if (d.dog && i % d.dog === 0) { this.souls.push({ id: `${id}-dog`, of: 'dog', n, day: [], with: id }); }
  }
}
