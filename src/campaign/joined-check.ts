import { ModuleCompiler, Discovery, CheckedActions, type Entity, type Module, type World } from 'kyr-lang';
import { RuntimeCapabilities } from './runtime-capabilities';

type Listed = 'entities' | 'kinds' | 'relations' | 'measures' | 'queries' | 'rules' | 'observations' | 'objectives'
  | 'pursuits' | 'initial' | 'actions';

// The joined whole checked for what joined it since it was last checked (OR-5320): a crossing's modules, each checked
// as it was compiled, joined one by one to a world checked already, had had the whole world checked again with the
// road in (ModuleInstallations.check, some 0.17 s and growing with the world). What a module joins is only ever added
// to what the world declares (a name it shares is the world's, kept once: ModuleInstallations.union), so what was
// checked holds as it was, and what joined is checked against the whole: its declarations, every name they read
// looked up in the world joined; ids it adds where modules' are kept side by side (observations, objectives,
// pursuits) unique among the world's; and the discoveries it places or attests. A module not joined to one checked
// (a game assembled, a world restored) is checked whole (test/small/joined-check.test.ts: a whole check after the
// crossing finds what the incremental check found).
export class JoinedCheck {
  private static readonly lists: readonly Listed[] = ['entities', 'kinds', 'relations', 'measures', 'queries', 'rules',
    'observations', 'objectives', 'pursuits', 'initial', 'actions'];
  private static readonly checked = new WeakSet<Module>();
  // Each module joined to one checked, or to one so joined, by the nearest checked module it was joined from, held
  // weakly: dropped once it is checked, and a module whose checked base has gone since is checked whole. Held
  // strongly, and by the chain of modules joined between, a walk that joins at every step and checks at none had kept
  // every world it joined to its end (OR-7126: the heap a turn keeps 921 -> 1980 KB, from 70ed7edf1).
  private static readonly bases = new WeakMap<Module, WeakRef<Module>>();
  // Counted, for the ratchet: how many checks were whole, how many of what joined, and the declarations they read
  // (initial facts, actions, rules and observations).
  static readonly counts = { whole: 0, joined: 0, read: 0 };
  static joined(module: Module, base: Module | undefined) {
    const checked = base && (this.checked.has(base) ? base : this.bases.get(base)?.deref());
    if (checked) { this.bases.set(module, new WeakRef(checked)); }
  }
  // Whether a module is checked (a country kept says so beside it: CountryCache).
  static held(module: Module): boolean { return this.checked.has(module); }
  // A module restored from one kept checked by this engine (a country kept on disk, its key the tree's content: what
  // was checked is what it declares), checked: what joins it after is checked for what it adds (OR-7850: a life set out
  // into a country kept had had the whole world checked again, 0.15 s).
  static vouched(module: Module): Module { this.checked.add(module); return module; }
  // A copy of a module checked (a campaign forked) is checked: what is checked is what it declares.
  static copied(from: Module, to: Module): Module { if (this.checked.has(from)) { this.checked.add(to); } return to; }
  // index: the module's entities by id, kept with them as they were joined (KeyedList), each id once.
  static check(module: Module, world: World, index?: ReadonlyMap<string, Entity>) {
    const since = this.bases.get(module)?.deref();
    const joined = since && !CheckedActions.oracle && this.since(module, since);
    if (!joined) { this.whole(module, world); } else {
      this.joinedOnly(module, since!, joined, { world, index: index ?? new Map(module.entities.map(e => [e.id, e])) });
    }
    this.checked.add(module); this.bases.delete(module);
  }
  // Who and what an act brought into the world as itself (World.introduce), checked in the whole it came into and
  // nothing else asked again: what was checked before it is checked still, and what was not is yet to be.
  static introduced(was: Module, world: World, came: readonly Entity[], index: ReadonlyMap<string, Entity>) {
    const { module } = world, part = { ...module, entities: [...came], initial: [], actions: [], rules: [],
      observations: [], objectives: [], pursuits: [], seen: {} };
    new ModuleCompiler(RuntimeCapabilities.signatures, true).validate({ ...part, entities: module.entities }, [],
      { entities: part.entities, relations: [], measures: [], queries: [], index });
    Discovery.validate(part, world);
    if (this.checked.has(was)) { this.checked.add(module); } else { this.joined(module, was); }
  }
  static whole(module: Module, world: World) {
    this.counts.whole++; this.counts.read += this.size(module);
    new ModuleCompiler(RuntimeCapabilities.signatures, true).validate(module);
    Discovery.validate(module, world);
    this.settled(module);
  }
  // Its copies' originals let go, checked (CheckedActions.derived).
  private static settled(m: Module) {
    CheckedActions.settled(m.actions); CheckedActions.settled(m.rules ?? []);
    CheckedActions.settled(m.observations ?? []);
  }
  // What each list of the module adds to the one checked: undefined where the one checked is not kept in it.
  private static since(module: Module, base: Module): Partial<Record<Listed, unknown[]>> | undefined {
    const out: Partial<Record<Listed, unknown[]>> = {};
    for (const list of this.lists) {
      const added = list === 'entities' ? this.entities(base.entities, module.entities)
        : this.among((base[list] ?? []) as unknown[], (module[list] ?? []) as unknown[]);
      if (!added) { return undefined; }
      out[list] = added;
    }
    return out;
  }
  // What a list holds beside the one checked, where that one is kept in it, in its order: what joined, at its end or
  // set among it (a part's declarations beside its host's: ModuleExtension, CompanyFirst; who comes into a country
  // kept had had the whole world checked again, OR-7850).
  private static among(was: readonly unknown[], now: readonly unknown[]): unknown[] | undefined {
    if (now.length < was.length) { return undefined; }
    let i = 0;
    while (i < was.length && was[i] === now[i]) { i++; }
    if (i === was.length) { return now.slice(i); }
    const added: unknown[] = [];
    for (let j = i; j < now.length; j++) {
      if (i < was.length && now[j] === was[i]) { i++; } else { added.push(now[j]); }
    }
    return i === was.length ? added : undefined;
  }
  // The entities, so; and one given again under its id, as what it is (a host's entity a part writes over), with
  // what is added: undefined where one is gone, or given again as something else.
  private static entities(was: Module['entities'], now: Module['entities']): unknown[] | undefined {
    const added = this.among(was, now);
    if (added) { return added; }
    const kept = new Set(now), had = new Set(was), byId = new Map(now.map(e => [e.id, e]));
    if (was.some(e => !kept.has(e) && byId.get(e.id)?.type !== e.type)) { return undefined; }
    return now.filter(e => !had.has(e));
  }
  private static joinedOnly(module: Module, base: Module, added: Partial<Record<Listed, unknown[]>>,
    { world, index }: { world: World; index: ReadonlyMap<string, Entity> }) {
    const seen = Object.fromEntries(Object.entries(module.seen ?? {}).filter(([id, p]) => base.seen?.[id] !== p));
    const part = { ...module, initial: added.initial, actions: added.actions, rules: added.rules,
      observations: added.observations, objectives: added.objectives, pursuits: added.pursuits,
      ...module.seen ? { seen } : {} } as Module;
    this.counts.joined++; this.counts.read += this.size(part);
    for (const list of ['observations', 'objectives'] as const) {
      const had = new Set((base[list] ?? []).map(x => x.id));
      const twice = (part[list] ?? []).find(x => had.has(x.id));
      if (twice) { throw new Error(`Duplicate ${list === 'observations' ? 'observation' : 'objective'}: ${twice.id}`); }
    }
    const pursued = new Set((base.pursuits ?? []).map(p => `${p.actor}:${p.id}`));
    const again = (part.pursuits ?? []).find(p => pursued.has(`${p.actor}:${p.id}`));
    if (again) { throw new Error(`Duplicate pursuit: ${again.actor}:${again.id}`); }
    new ModuleCompiler(RuntimeCapabilities.signatures, true).validate(part, [], {
      entities: added.entities as Module['entities'], relations: added.relations as Module['relations'],
      measures: added.measures as Module['measures'], queries: added.queries as Module['queries'], index });
    this.discoveries(module, part, { added, world, index });
    this.settled(part);
  }
  // The sources it declares or says something of, each with every fact the world says of where it is; and what it
  // gives the company to know, and does.
  // Each source looked up in the joined index, and the world's lists read only where one is named (OR-5410).
  private static discoveries(module: Module, part: Module,
    { added, world, index }: { added: Partial<Record<Listed, unknown[]>>; world: World;
      index: ReadonlyMap<string, Entity> }) {
    const named = new Set([...(added.entities as Module['entities']).filter(e => e.type === 'source').map(e => e.id),
      ...part.initial.flatMap(c => index.get(c.call.args[0]!)?.type === 'source' ? [c.call.args[0]!] : [])]);
    const sources = named.size ? module.entities.filter(e => named.has(e.id)) : [];
    Discovery.validate({ ...part, entities: sources,
      initial: [...named.size ? module.initial.filter(c => c.call.name === 'at' && named.has(c.call.args[0]!)) : [],
        ...part.initial.filter(c => c.call.name !== 'at')] }, world);
  }
  private static size(m: Module) {
    return m.initial.length + m.actions.length + (m.rules?.length ?? 0) + (m.observations?.length ?? 0);
  }
}
