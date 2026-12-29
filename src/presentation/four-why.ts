import { Promotion, type Candidate, type Situation } from './promotion';
import { Obligations, type Weighed } from './obligations';
import type { FourWhy, RowWhy, Turn, Why } from './glance-types';
import type { Recourse } from '../process';

// Why the four are the four (the architecture review the owner adopted, 3 December): for every row of the scene, led or
// not, what it is owed (its duty, see Obligations), its best reason, and in words why it is led or why it is not, with
// the led rows that stand above it where it lost to them; and every duty the four could not meet, as a conflict. What
// cold play and an author's diagnostics read (the runner's {"why": true}); no client draws it. Pure.
//   said: "led: keeper", "spent: nothing new to give for now", "two talks were led", "no reason to lead it here".

export class FourWhys {
  static of(cands: Candidate[], s: Situation, four: { choice: string; label: string; whys?: Why[] }[],
    records: Pick<FourWhy, 'recourses' | 'turn'> = {}): FourWhy {
    const { weighed, passed } = Promotion.weigh(cands, s), down = !!s.down;
    // The four as obligations weigh them, a row no candidate is (a thread followed) by its own reasons.
    const held = four.map(o => weighed.get(o.choice) ?? this.stub(o, cands));
    const known = new Set(cands.map(c => c.choice));
    const rows = [...held.filter(h => !known.has(h.c.choice)).map(h => ({ choice: h.c.choice, label: h.c.label,
      led: true, duty: Obligations.duty(h, down), why: h.best, said: 'led: a thread followed, beside the scene' })),
    ...cands.map(c => this.row(c, { weighed, passed, held, down }))];
    const ranked = [...weighed.values()].sort((a, b) => a.rank - b.rank);
    const lost = Obligations.unmet(Obligations.duties(ranked, down), held, { all: Promotion.all, down });
    const conflict = Obligations.conflicts(lost, held, { down, ranked });
    return { rows, ...conflict.length ? { conflict } : {}, ...records };
  }
  // The explanation in lines, as the runner prints it.
  static lines(why: FourWhy): string[] {
    const rows = [...why.rows.filter(r => r.led), ...why.rows.filter(r => !r.led)];
    return [...why.turn ? [this.turns(why.turn)] : [], ...(why.recourses ?? []).map(r => this.stands(r)),
      ...rows.map(r => this.line(r)),
      ...(why.conflict ?? []).map(c => `! ${c.label} [${c.duty}] owed a place and not led: ${c.said ? `${c.said}; ` : ''}`
        + `the four held ${c.held.map(h => `${h.choice} (${h.duty})`).join(', ')}`)];
  }
  private static turns({ why, who, choice }: Turn): string {
    return `< turn back [${why}${who ? `: ${who}` : ''}] ${choice ?? 'by nothing on offer'}`;
  }
  // What stands in the way of the aim followed, and by which act on offer it is got past: the record's own words, for
  // an author.
  private static stands(at: Recourse): string {
    const by = at.why === 'dear' ? this.dear(at) : at.why === 'unread' ? `wants ${at.needs!.join(' or ')}`
      : ['held', 'within'].includes(at.why) ? this.met(at) : this.asked(at);
    return `> the aim's ${at.by} ${at.what} [${at.why}] ${by}`;
  }
  private static dear({ asks }: Recourse): string {
    return asks ? `${asks.seller} asks ${asks.price} for ${asks.kind}` : 'no coin to ask anybody with';
  }
  private static met({ act }: Recourse): string { return act ? `met by ${act}` : 'nothing on offer meets it'; }
  private static asked({ hand, dear }: Recourse): string {
    return hand ? `ask ${hand.who}, at ${hand.at}${hand.act ? `: ${hand.act}` : ''}`
      : dear ? `${dear.who}, at ${dear.at}, asks ${dear.hire} coin, more than there is` : 'nobody known of to ask along';
  }
  private static line(r: RowWhy): string {
    return `${r.led ? '+' : '-'} ${r.label} [${r.duty}${r.why ? `: ${r.why}` : ''}] ${r.said}`
      + (r.over?.length ? ` (below ${r.over.join(', ')})` : '');
  }
  private static row(c: Candidate, at: { weighed: Map<string, Weighed & { rank: number }>; passed: Map<string, string>;
    held: Weighed[]; down: boolean }): RowWhy {
    const x = at.weighed.get(c.choice), own = at.held.find(h => h.c.choice === c.choice);
    const duty = x ?? own ? Obligations.duty((x ?? own)!, at.down) : 'relevance';
    const base = { choice: c.choice, label: c.label, duty, ...x ? { why: x.best } : {} };
    if (own) {
      return { ...base, led: true, said: x ? `led: ${duty}` : c.whys.includes('companion')
        ? 'led: someone who might join is that way, in a plain act\'s place'
        : 'led: filling the four, of a kind not yet shown' };
    }
    const said = this.out(c, x, at.passed);
    // The led rows owed more than it, or as much and ranked above it.
    const over = x ? at.held.filter(h => this.above(h, x, at)).map(h => h.c.choice) : [];
    return { ...base, led: false, said, ...over.length ? { over } : {} };
  }
  private static out(c: Candidate, x: Weighed | undefined, passed: Map<string, string>): string {
    if (c.barred) { return 'not to be led: barred'; }
    if (c.held) { return 'held: done here with nothing happened since, or its aim set aside'; }
    if (c.spent) { return 'spent: nothing new to give for now'; }
    if (c.passed) { return 'passed over: led turn after turn and not taken'; }
    if (!x) { return 'no reason to lead it here'; }
    // Led by the fill and put out after it: by a marked act or a duty in its place, the aim's step, a thread followed.
    return passed.get(c.choice) ?? 'given up after the pick, for a row led after it';
  }
  private static above(h: Weighed, x: Weighed & { rank: number }, at: { weighed: Map<string, { rank: number }>;
    down: boolean }): boolean {
    const dh = Obligations.rank(Obligations.duty(h, at.down)), dx = Obligations.rank(Obligations.duty(x, at.down));
    return dh < dx || (dh === dx && (at.weighed.get(h.c.choice)?.rank ?? Infinity) <= x.rank);
  }
  // A row of the four that no candidate is (a thread followed, a grave choice): weighed by its own reasons.
  private static stub(o: { choice: string; label: string; whys?: Why[] }, cands: Candidate[]): Weighed {
    const c = cands.find(x => x.choice === o.choice) ?? { choice: o.choice, label: o.label, kind: 'other' as const,
      whys: o.whys ?? [], order: 0, marks: [] };
    const whys = o.whys ?? c.whys;
    return { c, whys, best: whys[0] ?? 'present', marked: false };
  }
}
