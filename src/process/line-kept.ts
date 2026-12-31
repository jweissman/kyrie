import { type Brought, type LineMark, type Module, type Predicate, ModuleLine, ModuleWriter } from 'kyr-lang';
import { ProcessMemo } from './process-memo';

// Readings of a module kept by their keys, and handed on to the module joined from it (ModuleLine) where every module
// that joined since leaves them standing: it says nothing of a way, of a thing's state or of who tells a fact that was
// the world's already (OR-13895). For readings of the ways and of what bars them, which read of a module's declarations
// only those, and of the world only by name (KeptReading), which its holder checks. Handed on, or let go where a join
// says something, they are never two modules' of one line, so that nothing more is kept. Every one had been let go at
// each story that came into the country, however far off, and read again to the same ways.
export class LineKept<T> {
  private readonly kept = new WeakMap<object, Map<string, T>>();
  // handed: 'ways', handed on where what joined leaves the ways; 'each', always, by a keeper that judges each itself
  // (NeedsKept); else a module's own, that goes with it. Those handed on are kept by where the module stands in its
  // line, which outlasts it.
  constructor(private readonly handed?: 'ways' | 'each') {}
  of(module: Module): Map<string, T> {
    const mark = this.handed && ModuleLine.mark(module), by = mark ?? module;
    const had = this.kept.get(by) ?? (mark && this.before(mark)) ?? new Map<string, T>();
    this.kept.set(by, had);
    return had;
  }
  private before(mark: LineMark): Map<string, T> | undefined {
    let leaves = true, had: Map<string, T> | undefined;
    for (let at = mark; at.from && !had; at = at.from) {
      leaves &&= this.handed === 'each' || LineKept.leaves(at);
      had = this.kept.get(at.from);
      this.kept.delete(at.from);
    }
    return leaves ? had : undefined;
  }
  // Whether what joined leaves the ways, and what bars them, as they were declared.
  private static leaves({ brought }: LineMark): boolean {
    return !!brought && !ProcessMemo.of(brought, 'says of the ways', () => this.says(brought));
  }
  private static says(brought: Brought): boolean {
    const own = brought.own as Module, { imports } = brought;
    const ways = new Set(own.entities.filter(e => imports.has(e.id) && e.type === 'passage').map(e => e.id));
    return brought.words || (own.observations ?? []).some(o => ways.has(o.place ?? '') || imports.has(o.about ?? '')
      || this.states(o.when, imports))
      || own.actions.some(a => (a.success ?? []).some(c => c.call?.name === 'toldBy' && imports.has(c.call.args[2] ?? '')));
  }
  private static states(when: Predicate, things: ReadonlySet<string>): boolean {
    let said = false;
    ModuleWriter.conditionCalls(when, c => { said ||= c.name === 'state' && things.has(c.args[0]!); return c; });
    return said;
  }
}
