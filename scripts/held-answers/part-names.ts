import type { Elsewhere } from './elsewhere';
import type { Part } from './placement-writes';
import { Terms, type Naming, type Term } from './terms';

// Whom a part's names are.
export class PartNames implements Naming {
  constructor(private readonly part: Part, private readonly parts: readonly Part[],
    private readonly elsewhere: Elsewhere) {}
  term(id: string): Term {
    const { part, parts, elsewhere } = this;
    return part.lent.get(id) ?? (id.startsWith('?') ? Terms.any
      : { is: id.startsWith(`${part.id}__`) || !elsewhere.has(id, parts) ? 'own' : 'said', id });
  }
}
