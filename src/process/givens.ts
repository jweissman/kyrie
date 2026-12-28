import type { Call, Module, Predicate } from 'kyr-lang';
import { Bringing } from './bringing';
import { ProcessMemo } from './process-memo';
import { Writers } from './writers';

type Bound = ReadonlyMap<string, string>;

// What is written of a thing's changes as its world is made, and never written again: which thing a change is of, from
// what state and to what, what it takes to do, and what a break of it is mended from and to. Read together they say
// whether a rule could ever come to hold of a thing. The rule of a lock opened by art had asked of a wheel that no
// lockwork turns what it asks of a lock, and every state the wheel can be put in was then a step toward setting it
// right: its own page led with watching it go round, the governor that mends it in the company's hands.
export class Givens {
  static readonly names: ReadonlySet<string> = new Set(['changeOf', 'changeFrom', 'changeTo', 'needs', 'repairTo',
    'smallBreak']);
  // Whether all that these ask of what is given is so of some one thing, change and state at once.
  static allow(module: Module, asked: readonly Predicate[]): boolean {
    if (this.never(module, asked)) { return false; }
    let ways: Bound[] = [new Map()];
    for (const c of asked) {
      if (c.kind !== 'call' || !this.names.has(c.name)) { continue; }
      const facts = this.facts(module).get(c.name) ?? [];
      ways = ways.flatMap(w => facts.flatMap(f => this.with(w, c, f)));
      if (!ways.length) { return false; }
    }
    return true;
  }
  // Whether these ask of somebody or something named what rules alone ever make so, and none of them of it. Whoever is
  // sent to the company meets it as it wakes, and a messenger is the only one ever sent: every sleep had then been a
  // step toward meeting anybody at all, and a mage who was to go out to the pinder was led to bed for fifty-six days.
  private static never(module: Module, asked: readonly Predicate[]): boolean {
    return asked.some(c => c.kind === 'call' && c.args.some(x => !x.startsWith('?')) && this.ruled(module).has(c.name)
      && !Bringing.rules(module, [{ ...c, way: 'up' }]).length);
  }
  // The relations that rules write, and no act does, nor the world as it is made.
  private static ruled(module: Module): ReadonlySet<string> {
    return ProcessMemo.of(module, 'made by rules alone', () => {
      const made = new Set(module.initial.map(i => i.call.name));
      return new Set(module.relations.map(r => r.name).filter(name => !made.has(name)
        && Writers.rules(module, [name]).length > 0 && !Writers.acts(module, [name]).length));
    });
  }
  private static with(way: Bound, asked: Call, fact: Call): Bound[] {
    const now = new Map(way);
    for (const [i, x] of asked.args.entries()) {
      const is = x.startsWith('?') ? now.get(x) : x;
      if (is !== undefined && is !== fact.args[i]) { return []; }
      if (is === undefined) { now.set(x, fact.args[i]!); }
    }
    return [now];
  }
  private static facts(module: Module): ReadonlyMap<string, readonly Call[]> {
    return ProcessMemo.of(module, 'what is given', () => {
      const by = new Map<string, Call[]>();
      for (const { kind, call } of module.initial) {
        if (kind !== 'assert' || !this.names.has(call.name)) { continue; }
        const some = by.get(call.name);
        if (some) { some.push(call); } else { by.set(call.name, [call]); }
      }
      return by;
    });
  }
}
