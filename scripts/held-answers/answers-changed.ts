import { ComputedRelations, type Call } from 'kyr-lang';
import type { CompanyAt } from './company-at';
import type { Elsewhere } from './elsewhere';
import type { Question } from './questions';
import { PlacementWrites, type Write } from './placement-writes';
import { QuestionNames } from './question-names';
import type { Bound, Naming } from './terms';

// An answer that is one thing while a placement waits and another once it is in.
export interface Changed { write: Write; question: Question }

interface Holding { names: Naming; bound: Bound; asked: readonly Call[] }

// Which questions a placement's coming would answer otherwise: something it writes is what the question turns on, and
// the rest that is asked with it can hold. Of whatever is the placement's own, only the placement writes, so what is
// asked of it must be among what it writes too; of the world's own, anything may hold.
export class AnswersChanged {
  constructor(private readonly by: ReadonlyMap<string, readonly Question[]>,
    private readonly at: { elsewhere: Elsewhere; company: CompanyAt }) {}
  of(placement: PlacementWrites): Changed[] {
    return placement.writes.flatMap(write => this.matters(write)
      ? (this.by.get(write.name) ?? []).filter(q => !placement.parts.some(p => p.path.startsWith(`${q.asker.name}/`))
        && this.changes(placement, write, q)).map(question => ({ write, question })) : []);
  }
  // What is taken back of the placement's own was its own to say, and is read with that. And what is so of a kind of
  // thing is said wherever one is, whoever has it.
  private matters(w: Write): boolean {
    return w.kind === 'retract' ? !w.args.some(a => a.is === 'own')
      : w.by !== PlacementWrites.made || !w.args.length || w.args.some(a => a.is !== 'said');
  }
  private changes(placement: PlacementWrites, w: Write, q: Question): boolean {
    if ((q.asks === 'number') !== ['set', 'increase', 'decrease'].includes(w.kind)) { return false; }
    const names = new QuestionNames(q), start = PlacementWrites.bind(q.of, w, new Map(), names);
    if (!start || !this.free(q, start) ) { return false; }
    const asked = [...q.around, q.of, ...q.beside], company = this.at.company.who(asked, q.had.has('actor'));
    if ([...q.around, ...q.beside].some(c => this.at.elsewhere.denies(q, c)
      || this.at.elsewhere.never(c.name, AnswersChanged.known(c, start)))) { return false; }
    // The company is nobody of the placement's, nor of those lent to it.
    if (asked.some(c => c.args.some(x => company.has(x) && ['own', 'lent'].includes(start.get(x)?.is ?? '')))) {
      return false;
    }
    const beside = q.beside.filter(c => !ComputedRelations.has(c.name));
    return this.holding(placement, q, { names, bound: start, asked: beside })
      .some(bound => !this.at.company.there(asked, { company, bound, names }) && !this.already(q, bound));
  }
  // Those a call names whom the write has made known, and the whole world by name.
  private static known(c: Call, bound: Bound): [string, number][] {
    return c.args.flatMap((x, i): [string, number][] => {
      const t = bound.get(x);
      return t?.is === 'said' ? [[t.id, i]] : [];
    });
  }
  // Whether one stands in any world already of what is asked for none of, whoever it is.
  private already(q: Question, bound: Bound): boolean {
    return q.asks === 'none' && this.at.elsewhere.already(q, new Map([...bound].flatMap(([x, t]) =>
      t.is === 'said' ? [[x, t.id] as const] : [])));
  }
  // Each way all that is asked beside it can hold.
  private holding(placement: PlacementWrites, q: Question, { names, bound, asked }: Holding): Bound[] {
    const next = asked.find(c => c.args.some(x => bound.get(x)?.is === 'own'));
    if (!next) { return [bound]; }
    const rest = asked.filter(c => c !== next), another = this.another(q, next, bound);
    return placement.saying(next, bound, { names, another }).filter(b => this.free(q, b))
      .flatMap(b => this.holding(placement, q, { names, bound: b, asked: rest }));
  }
  // Whether another than the placement may have said it: of its own alone. What stands between one of its own and
  // somebody of the world's is for the placement to write, or comes of their meeting; and the company is nobody of its.
  private another(q: Question, c: Call, bound: Bound): boolean {
    return this.at.elsewhere.says(c.name)
      && !c.args.some(x => q.had.has(x) || x === 'party' || bound.get(x)?.is === 'lent');
  }
  // Whom the asker has already is nobody of the placement's.
  private free(q: Question, bound: Bound): boolean {
    return ![...bound].some(([x, t]) => t.is === 'own' && q.had.has(x));
  }
}
