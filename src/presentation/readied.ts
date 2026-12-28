import type { Promoted, Why } from './glance-types';
import { Promotion, type Candidate } from './promotion';

// A hard fight ahead, or a snare across the way, comes after what makes a company ready for it (OR-11151, DR-397):
// where the page would lead first by a way its row asks of again (Marks.asks: the fight could be lost, or the one who
// plays could fall; or a snare lies on it), what is safe to do at the snare leads before it (a close look, then what
// the look taught); else a fight here that should be won; else another way on not yet taken with neither along it; else
// what is safe to do at a snare on another way. Nothing is taken off the page, and the aim's way stands next. A thief
// of the first level and her friend had been led past the beetles they would easily beat, a level down into the
// restless dead, and on by the hardest of three doors; she fell so within forty moves on each of three countries. And
// one alone in the old workings, with eight hit points, was led first through a glyph said to do about seven, the
// close look at it on no row led.
// Before all of these, a lasting ward the page would have raised before going on (Wards, OR-2662), the aim's own way
// too: that stood in gold above the ward, so that whoever followed the page went down unwarded (OR-11120). Not where a
// danger stands here: it, the aim's way and the ways on hold the page's rows, and the ward would stand on none of them.
// But where the fight led here is one that somebody could fall in, and the ward is on the page beside it, the ward is
// raised first: talirawe's mage had been led to the bats at the winze head with Mage Armor the third row, and died
// there with Clarice Wade (OR-13075).
// And where the aim's gold is a way on, or a step of its own here, past a danger that should be won, that danger is
// dealt with first and the gold stands next to it (OR-11334, DR-397: what a company would likely win is led to). Once
// the page knew the aim's next step nearly everywhere, sixteen led lives had 19 fights in their first hundred moves
// where they had had 52: the look at a carved wall was led with the wolf whose den it was standing by, and the way out
// of three rooms in four with rats or bats in them. Never where the gold is a talk, or goes back or to a bed: a company
// that has had enough is led out past whatever it left.
export class Readied {
  private static readonly on: ReadonlySet<Why> = new Set(['named', 'toward', 'deeper', 'unvisited', 'onward']);
  private static readonly onward: ReadonlySet<Why> = new Set([...this.on, 'advance']);
  private static readonly crossing: ReadonlySet<string> = new Set(['go', 'risk']);
  static led(acts: Promoted[], cands: readonly Candidate[] = []): Promoted[] {
    const led = this.before(acts, cands), [first] = led;
    const ward = first?.why === 'danger' && this.hard(first) ? led.find(a => a.why === 'ward') : undefined;
    return ward ? [ward, ...led.filter(a => a !== ward)] : led;
  }
  private static before(acts: Promoted[], cands: readonly Candidate[]): Promoted[] {
    const [first, ...rest] = acts, here = acts.some(a => a.why === 'danger');
    const ward = first?.exit && !here ? rest.find(a => a.why === 'ward') : undefined;
    if (ward) { return [ward, ...acts.filter(a => a !== ward)]; }
    const won = rest.find(a => a.why === 'danger' && this.has(a, 'fight') && !this.asks(a));
    if (won && first?.continues && this.onward.has(first.why)
      && cands.find(c => c.choice === first.choice)?.kind !== 'talk') {
      return [won, ...acts.filter(a => a !== won)];
    }
    if (!first?.exit || first.continues || !this.asks(first)) { return acts; }
    const before = this.safe(first, cands)
      ?? won
      ?? rest.find(a => !!a.exit && this.on.has(a.why) && !this.asks(a))
      ?? rest.map(a => this.safe(a, cands)).find(a => !!a);
    return before ? [before, ...acts.filter(a => a.choice !== before.choice)].slice(0, Promotion.all) : acts;
  }
  // What can be done at the snare on that way and has not been, going neither by it nor through it.
  private static safe(a: Promoted, cands: readonly Candidate[]): Promoted | undefined {
    const c = !a.exit || !this.has(a, 'trap') ? undefined : cands.find(c => c.exit === a.exit && !!c.command
      && !this.crossing.has(c.does ?? '') && !c.spent && !c.barred && !c.held && !c.marks.some(m => m.ask));
    return c && Promotion.ledFor(c, 'unlooked');
  }
  private static has(a: Promoted, kind: 'fight' | 'trap'): boolean { return a.marks.some(m => m.kind === kind); }
  private static hard(a: Promoted): boolean { return a.marks.some(m => m.kind === 'fight' && m.danger === 'hard'); }
  private static asks(a: Promoted): boolean {
    return a.marks.some(m => (m.kind === 'fight' || m.kind === 'trap') && !!m.ask);
  }
}
