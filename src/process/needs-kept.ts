import { type Call, type LineMark, type Module, type Objective, type Wanted, ModuleLine } from 'kyr-lang';
import { Initially } from '../initially';
import { Bringing } from './bringing';
import { Givens } from './givens';
import { LineKept } from './line-kept';
import { Writers } from './writers';

// What the reading of a process's waits asked of its module: what would bring these about by a rule, or by an act, and
// what is given of these (Givens).
export interface Asks { rules: Wanted[]; acts: Wanted[]; readonly given: Call[] }
// at: where in the line it was last known to stand.
interface Entry<T> { readonly of: string; readonly value: T; readonly asks: Asks; readonly at: LineMark }

// What each process of a module waits on, kept by the module, and for a module joined from it wherever nothing that
// joined says anything of what was asked (LineMark.brought; OR-13895): no rule or act of the join's brings any of it
// about or teaches it, and nothing is given of it. A purse, a shop's door and a road's quarrel had each been read
// through every rule and act of the country again as a merchant walked in behind the hill.
export class NeedsKept<T> {
  private readonly lines = new LineKept<Entry<T>>('each');
  of(module: Module, of: Objective, read: (asks: Asks) => T): T {
    const at = ModuleLine.mark(module), here = this.lines.of(module), was = here.get(of.id);
    if (was?.at === at) { return was.value; }
    const now = was && NeedsKept.stands(was, at, of) ? { ...was, at } : this.made(of, at, read);
    here.set(of.id, now);
    return now.value;
  }
  private made(of: Objective, at: LineMark, read: (asks: Asks) => T): Entry<T> {
    const asks: Asks = { rules: [], acts: [], given: [] };
    return { of: JSON.stringify(of), value: read(asks), asks, at };
  }
  private static stands({ of, asks, at }: Entry<unknown>, now: LineMark, is: Objective): boolean {
    for (let x = now; x !== at; x = x.from) {
      if (!x.from || !x.brought || x.brought.words || this.says(x.brought.own as Module, asks)) { return false; }
    }
    return of === JSON.stringify(is);
  }
  private static says(own: Module, { rules, acts, given }: Asks): boolean {
    const taught = new Set([...own.observations ?? [], ...own.rules ?? []].flatMap(o => o.teaches ?? []));
    return Bringing.rules(own, rules).length > 0 || Bringing.acts(own, acts).length > 0
      || acts.some(c => c.name === 'knows' && taught.has(c.args.at(-1) ?? ''))
      || given.some(c => this.gives(own, c));
  }
  // Whether a join gives anything of what was asked, or is what first writes that name of somebody named
  // (Givens.asks).
  private static gives(own: Module, c: Call): boolean {
    return Givens.names.has(c.name) ? Initially.named(own, c.name).some(s => Bringing.meets(s.call, c))
      : Initially.says(own, c.name) || Writers.rules(own, [c.name]).length > 0
        || Writers.acts(own, [c.name]).length > 0;
  }
}
