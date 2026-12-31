import { type Brought, ModuleLine, ReadDependents, type LineMark, type Module, type WorldRule } from 'kyr-lang';

// The world's rules held idle (see CampaignTick.instances), filed by what would wake them: each by the world line it
// was found idle in and, for every key it is held on (KeyedReads), that key's stamp then. A watch asks only the rules
// that some write has woken, not every rule of the country whether it is still idle (AX-10: a thousand rules asked a
// watch, a handful of them firing). Kept for each module, as a rule's idleness is (a world joined to more is a new
// module). The rules' share of the one vocabulary of reads (ReadDependents), which the kept groundings share too.
export class RuleWakes {
  private static readonly modules = new WeakMap<Module, ReadDependents<WorldRule>>();
  static of(module: Module): ReadDependents<WorldRule> {
    let wakes = this.modules.get(module);
    if (!wakes) { wakes = new ReadDependents(true); this.modules.set(module, wakes); }
    return wakes;
  }
  // A module joined from another (see ModuleLine): a rule held idle in the module it was joined from is held in it
  // still, on the same keys, where none of them has been written since (OR-127: every module a lazy placement took up
  // had asked the country's every rule afresh as it settled, three times on a1's first way to the tower).
  static joined(from: Module, to: Module, brought?: Brought): void { ModuleLine.joined(from, to, brought); }
  static descends(module: Module, from: LineMark | undefined): boolean { return ModuleLine.descends(module, from); }
}
