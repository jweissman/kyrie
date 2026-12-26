import { type Call, type Module, type Predicate, type Wanted, type World, Bearing, ModuleWriter, QueryIndex } from 'kyr-lang';
import { Bringing } from './bringing';

// Where a condition asks several things of whoever answers it (`sworn(?w, party) and healer(?w)`), what is waited on is
// each of them of one who answers the rest (OR-11550): Ann, a healer, sworn; never Ned, who is none. Each had been held
// against an act alone, and the page led to whoever came first.
export class ProcessAnswers {
  // What is waited on, said of the one the act moves it of; nothing, where that is nobody who could answer.
  static of(at: { module: Module; world: World }, x: Wanted, moved: Call): Wanted | undefined {
    if (x.name !== moved.name) { return undefined; }
    const as = new Map(x.args.flatMap((a, i) => a.startsWith('?') && moved.args[i] && !moved.args[i]!.startsWith('?')
      ? [[a, moved.args[i]!] as const] : []));
    // More of a measure (votes for the motion) may be wanted always: it is no fact that holds already.
    const { rest, ...fact } = x, open = x.way !== 'down' && (at.world.measures(x.name) || !at.world.test(fact));
    return rest!.every(p => this.answers(at, ModuleWriter.conditionCalls(p, c => this.said(as, c)), open))
      ? this.said(as, fact) : undefined;
  }
  private static said<C extends Call>(as: ReadonlyMap<string, string>, c: C): C {
    return { ...c, args: c.args.map(a => as.get(a) ?? a) };
  }
  // Answered already. Or it may be yet, where nobody answers this part of it either (open): of the word to be learned
  // and the key to be had, whichever is first; but with the company there to take the draught up, nobody new to it is a
  // step for want of one. Where anyone stands and what is in a purse, every way and every reward changes.
  private static answers(at: { module: Module; world: World }, p: Predicate, open: boolean): boolean {
    const facts = Bearing.asked(p);
    return facts.every(c => ['at', 'quantity'].includes(c.name)) || at.world.test(p)
      || open && Bearing.asked(p, 'up', name => QueryIndex.of(at.module, name)).some(c => this.comes(at.module, c));
  }
  private static comes(module: Module, c: Wanted): boolean {
    return c.name === 'carries' || Bringing.acts(module, [c]).length > 0 || Bringing.rules(module, [c]).length > 0;
  }
}
