import type { Question } from './questions';
import { Terms, type Naming, type Term } from './terms';

// Whom a question's names are.
export class QuestionNames implements Naming {
  constructor(private readonly q: Question) {}
  term(x: string): Term {
    const { had, asker } = this.q;
    if (x.startsWith('?') || had.has(x)) { return Terms.any; }
    const type = asker.type(x);
    return { is: 'said', id: x, ...type ? { type } : {}, ...asker.lends(x) ? {} : { kept: true } };
  }
}
