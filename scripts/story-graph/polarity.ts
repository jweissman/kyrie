import { QueryIndex, type Module, type Predicate } from 'kyr-lang';

// What conditions ask to hold, and what they ask not to, by relation, through every query they ask: a fact come to
// hold matters only to the first, and one that may cease to only to the second.
export class Polarity {
  readonly holds = new Set<string>();
  readonly fails = new Set<string>();
  constructor(private readonly module: Module, parts: readonly (Predicate | undefined)[]) {
    for (const p of parts) { if (p) { this.read(p, true); } }
  }
  private read(p: Predicate, holding: boolean): void {
    switch (p.kind) {
      case 'not': this.read(p.value, !holding); return;
      case 'and': case 'or': this.read(p.left, holding); this.read(p.right, holding); return;
      case 'call': {
        const into = holding ? this.holds : this.fails;
        if (into.has(p.name)) { return; }
        into.add(p.name);
        const query = QueryIndex.of(this.module, p.name);
        if (query) { this.read(query.body, holding); }
        return;
      }
      // A number compared is taken to come out either way.
      default: return;
    }
  }
}
