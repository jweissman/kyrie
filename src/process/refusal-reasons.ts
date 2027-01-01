import { type Change, type Module, type World, EntityIndex, ModuleWriter, World as Facts } from 'kyr-lang';

// Why each one refuses the company, as the world wrote it (OR-9899): the facts taught by whatever sets a refusal (a
// rule or event that says it, an act that does it), in the same change as refusesService(host, …). The reason is
// read from what Kyr does, never declared beside it nor read from words: the oubliette's yard, Morrow broken, teaches
// that the store-keeper "will not deal with you until the loss of Morrow's ride is made good" as it shuts his store.
export class RefusalReasons {
  // Each refusing host's reasons in a module (its reader keeps them while the module's lists are as long).
  static of(module: Pick<Module, 'rules' | 'actions'>): Map<string, string[]> {
    const reasons = new Map<string, string[]>();
    for (const r of module.rules ?? []) { this.read(reasons, r.effects, r.teaches); }
    for (const a of module.actions) { this.read(reasons, a.success ?? []); this.read(reasons, a.failure ?? []); }
    return reasons;
  }
  // The reason the company knows, of those found for the one refusing it: its words, as the fact is named.
  static known(world: World, reasons: ReadonlyMap<string, readonly string[]>, host: string, actor: string):
    string | undefined {
    const fact = reasons.get(host)?.find(f => world.holds(Facts.key(ModuleWriter.call('knows', actor, f))));
    return fact && EntityIndex.of(world.module.entities).byId.get(fact)?.name;
  }
  // Whether the one refusing has soured on the like of the company, so that the reason known is only what they have
  // against it (OR-14240).
  static soured(world: World, host: string, actor: string): boolean {
    return world.relates('soured') && world.test(ModuleWriter.call('soured', host, actor));
  }
  // One change's refusals, each given the facts it teaches.
  private static read(reasons: Map<string, string[]>, changes: readonly Change[], teaches?: string): void {
    const hosts = changes.flatMap(c => c.kind === 'assert' && c.call.name === 'refusesService' ? [c.call.args[0]!] : []);
    const facts = [...teaches ? [teaches] : [], ...changes.flatMap(c => c.kind === 'assert' && c.call.name === 'knows'
      ? [c.call.args[1]!] : [])];
    for (const h of facts.length ? hosts : []) { reasons.set(h, [...new Set([...reasons.get(h) ?? [], ...facts])]); }
  }
}
