import { SymbolTable, VocabularyContext, ActionIdentities, Diagnostics, type ActionIdentity, type ActionReference,
  type Module, type Operator } from 'kyr-lang';

// Every reference a module makes to an act, bound before it is installed (OR-7968): among its installation's own acts
// (every file's, by the names their declarations gave them, whatever a shadowing renamed them to: ModuleShadow), then
// the shared rules', as the symbol table binds a name (SymbolTable.resolve); or refused, each where it was written,
// before anything of it is installed. What it binds to is the act's identity, its installation's own (installation)
// or the shared rules module's that declared it, never the name the installation will store it by.
export class ActionBinding {
  // A file's parse: its references to acts said where they were written, in it (nothing of the parse written: it is
  // the one kept, ModuleBundle.own).
  static filed(module: Module, path: string): Module {
    const acts = module.bound?.acts;
    if (!acts?.some(r => r.file === undefined)) { return module; }
    const file = Diagnostics.short(path);
    return { ...module, bound: { ...module.bound, acts: acts.map(r => r.file === undefined ? { ...r, file } : r) } };
  }
  // As a module is loaded: its request's id, or the host's it is a part of (ModuleExtension), whose acts are its own.
  static of(id: string, host: { record: { id: string }; module: Module } | undefined, own: Module, rules: Module) {
    return this.bind(host?.record.id ?? id, own, rules, host?.module);
  }
  // own: the module's own files joined (and, for a part of a module installed, its host's acts beside them). A
  // reference its own file bound (ActionIdentities.references) is its installation's act still; the rest are bound by
  // a table of its own acts, then by the shared rules', each table of the names it binds alone (OR-7968's budget).
  static bind(installation: string, own: Module, rules: Module, host?: Module): ReadonlyMap<ActionReference,
    ActionIdentity> {
    const bound = new Map<ActionReference, ActionIdentity>(), refused: string[] = [], refs = own.bound?.acts ?? [];
    let mine: SymbolTable | undefined;
    for (const r of refs) {
      if (r.to) { bound.set(r, { installation, declaration: r.to.declaration }); continue; }
      mine ??= this.own(installation, refs, [...own.actions, ...host?.actions ?? []]);
      const b = mine.resolve(installation, r.name, 'act'), at = b.status === 'unresolved'
        ? this.shared(rules, r.name).resolve(installation, r.name, 'act') : b;
      if (at.status !== 'bound') {
        refused.push(`${ActionIdentities.where(r)}: ${r.name} (in ${r.within}) is no action or topic of ${installation}`
          + ` or of the shared rules${at.status === 'ambiguous' ? ': it names several' : ''}`);
        continue;
      }
      const to = at.to;
      bound.set(r, to.scope === 'own' ? { installation, declaration: to.name }
        : to.identity ?? { installation: to.unit, declaration: to.name });
    }
    if (refused.length) { throw new Error(refused.join('\n')); }
    return bound;
  }
  // Its own acts of the names its open references write: what binding them reads of the table, every act so named.
  private static own(installation: string, refs: readonly ActionReference[], actions: readonly Operator[]) {
    const open = new Set(refs.filter(r => !r.to).map(r => r.name));
    const named = actions.filter(a => open.has(a.identity?.declaration ?? a.id));
    return SymbolTable.of(VocabularyContext.none, { shared: [], modules: [{ id: installation,
      files: [{ file: installation, module: this.acts(installation, named) }] }] });
  }
  // The shared rules' acts of the name: what binding it reads of their table.
  private static shared(rules: Module, name: string): SymbolTable {
    const named = rules.actions.filter(a => (a.identity?.declaration ?? a.id) === name);
    return SymbolTable.of(VocabularyContext.none, { shared: [{ file: rules.id, module: this.acts(rules.id, named) }],
      modules: [] });
  }
  // The acts alone, each declared by its declaration's name: what the table needs to bind an act, and no more.
  private static acts(id: string, actions: readonly Operator[]): Module {
    return { id, name: id, description: '', kinds: [], entities: [], relations: [], measures: [], queries: [],
      initial: [], goal: { kind: 'boolean', value: false }, budget: { kind: 'number', value: 0 },
      actions: actions.map(a => ({ ...a, id: a.identity?.declaration ?? a.id })) };
  }
}
