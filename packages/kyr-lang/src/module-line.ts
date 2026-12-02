import type { Module } from './module';

// Which module a module was joined from (ModuleInstallations.prepare: an installation's join, which only adds: its
// entities, relations, rules and queries appended to the lists it was joined to, what was there kept as it was, its
// facts written into the world as writes). What is worked out of a module (its rules held idle: CampaignTick; what a
// projection reads of it: CreatureFacts.declared) is carried to the module joined from it, extended by what was
// added, not worked out over it whole again. Held weakly, so that no module is kept alive by those joined from it.
export class ModuleLine {
  private static readonly parents = new WeakMap<Module, WeakRef<Module>>();
  static joined(from: Module, to: Module): void { if (from !== to) { this.parents.set(to, new WeakRef(from)); } }
  // The module it was joined from, where that is still held.
  static from(module: Module): Module | undefined { return this.parents.get(module)?.deref(); }
  // Whether a module was joined, at any remove, from this one.
  static descends(module: Module, from: Module | undefined): boolean {
    for (let m = this.from(module); from && m; m = this.from(m)) { if (m === from) { return true; } }
    return false;
  }
  // The nearest module it was joined from, at any remove, of which something is kept (a batch of installs joins each
  // module after the last one read: only the last is projected), and what is kept of it.
  static nearest<T>(module: Module, kept: (m: Module) => T | undefined): { from: Module; was: T } | undefined {
    let from = this.from(module);
    for (let n = 0; from && n < 64; n++, from = this.from(from)) {
      const was = kept(from);
      if (was !== undefined) { return { from, was }; }
    }
    return undefined;
  }
  // What a list of a module joined from another holds after the other's: undefined where the other's are not its
  // first (an installation's join appends: KeyedList.union), so that nothing may be carried.
  static added<T>(was: readonly T[], is: readonly T[]): readonly T[] | undefined {
    if (is.length < was.length) { return undefined; }
    for (let i = 0; i < was.length; i++) { if (was[i] !== is[i]) { return undefined; } }
    return is.slice(was.length);
  }
}
