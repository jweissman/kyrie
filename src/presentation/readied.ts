import type { Promoted, Why } from './glance-types';

// A hard fight ahead comes after what makes a company ready for it (OR-11151, DR-397): where the page would lead first
// into one its row asks of again (Marks.asks: it could be lost, or the one who plays could fall), a fight here that
// should be won leads before it, and else another way on not yet taken with no such fight along it. Nothing is taken
// off the page, and the aim's way stands next. A thief of the first level and her friend had been led past the
// beetles they would easily beat, a level down into the restless dead, and on by the hardest of three doors; she fell
// so within forty moves on each of three countries.
export class Readied {
  private static readonly on: ReadonlySet<Why> = new Set(['named', 'toward', 'deeper', 'unvisited', 'onward']);
  static led(acts: Promoted[]): Promoted[] {
    const [first, ...rest] = acts;
    if (!first?.exit || first.continues || !this.hard(first)) { return acts; }
    const before = rest.find(a => a.why === 'danger' && this.fought(a) && !this.hard(a))
      ?? rest.find(a => !!a.exit && this.on.has(a.why) && !this.hard(a));
    return before ? [before, ...acts.filter(a => a !== before)] : acts;
  }
  private static fought(a: Promoted): boolean { return a.marks.some(m => m.kind === 'fight'); }
  private static hard(a: Promoted): boolean { return a.marks.some(m => m.kind === 'fight' && !!m.ask); }
}
