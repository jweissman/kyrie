import type { ExchangeLine } from './narrator';
import { Words } from './words';

type Come = NonNullable<ExchangeLine['consequences']>[number];
type Regard = Extract<Come, { kind: 'regard' }>;

// How someone's regard for the company moved, in as few words as say who and which way (RegardConsequences, OR-9681):
// the one wording, the toast's (Toasts) and the log's (ToldConsequences). Never by how much: what a standing has come
// to is the character's page's (BondsShown).
export type Way = 'grateful' | 'better' | 'worse' | 'ungrateful' | 'even';
export class ToldRegard {
  static readonly ways: readonly Way[] = ['grateful', 'better', 'worse', 'ungrateful', 'even'];
  private static readonly words: Record<Way, readonly [one: string, many: string]> = {
    grateful: ['is grateful to you', 'are grateful to you'], better: ['thinks better of you', 'think better of you'],
    worse: ['thinks less of you', 'think less of you'],
    ungrateful: ['is no longer grateful to you', 'are no longer grateful to you'],
    // Risen and fallen alike over a journey's legs.
    even: ['thinks of you as before', 'think of you as before'] };
  static is(this: void, c: Come): c is Regard { return c.kind === 'regard'; }
  // Gratitude is said before a standing risen with it: one thing is said of one person.
  static way(r: Pick<Regard, 'amount' | 'grateful'>): Way {
    return r.grateful ? 'grateful' : r.amount > 0 ? 'better' : r.amount < 0 ? 'worse'
      : r.grateful === false ? 'ungrateful' : 'even';
  }
  // Those of an act's consequences, or a journey's, by person, and then by the way each moved.
  static of(all: readonly Come[]): { way: Way; text: string; of: Regard[] }[] {
    const by = new Map<string, Regard[]>();
    for (const c of all.filter(ToldRegard.is)) { by.set(c.who, [...by.get(c.who) ?? [], c]); }
    const people = [...by.values()].map(of => {
      const grateful = of.findLast(c => c.grateful !== undefined)?.grateful;
      return { of, name: of.at(-1)!.name, way: this.way({ amount: of.reduce((n, c) => n + c.amount, 0),
        ...grateful === undefined ? {} : { grateful } }) };
    });
    return this.ways.flatMap(way => {
      const mine = people.filter(p => p.way === way);
      return mine.length ? [{ way, of: mine.flatMap(p => p.of),
        text: `${Words.upper(Words.listed(mine.map(p => p.name)))} ${this.words[way][mine.length > 1 ? 1 : 0]}` }] : [];
    });
  }
}
