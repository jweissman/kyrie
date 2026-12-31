import { ModuleWriter, type Module, type Signature, EngineOwned } from 'kyr-lang';
import { ModuleNamespace, type ModuleDraft } from './module-namespace';
import type { CampaignActor, CampaignDefinition, InstalledModule } from './definition';
import { ClockShift } from './clock-shift';
import { ModuleExtension } from './module-extension';
import { CompanyFirst } from './company-first';
import { JoinedCheck } from './joined-check';
import { KeyedList } from './keyed-list';

// What a world declares with an installation joined to it: its module, whom and what its campaign has, and the watch
// by which the last of its installations is to be done with.
export interface Declared { readonly module: Module; readonly definition: CampaignDefinition; readonly budget: number }

// An installation joined to those before it, as they are declared: the one module and the one definition of them all.
// No world is read here, and none changed: that is the installation's coming into it (ModuleInstallations.enter;
// OR-13898).
export class JoinedDeclarations {
  // The draft is made for the one installation, and is changed here as it is joined.
  static of(base: { module: Module; campaign?: CampaignDefinition } | undefined, draft: ModuleDraft,
    elapsed: number): Declared {
    // A draft is made for the one installation, and is the installation's own to change; a part's, its header taken
    // out again (ModuleExtension).
    if (draft.part && base) { ModuleExtension.strip(draft, base.module, draft.own ?? new Set()); }
    const incoming = draft.instance, addition = incoming.campaign!;
    ClockShift.apply(incoming.module, addition, draft.id, elapsed);
    const prior = base?.campaign;
    const records = draft.heads ?? [ModuleNamespace.record(draft, elapsed)], adding = new Set(records.map(m => m.id));
    if (!draft.part && prior?.installations?.some(m => adding.has(m.id))) { throw new Error('Module already installed'); }
    this.admit(base?.module.entities ?? [], incoming.module, draft);
    const schemas = this.keyed.schemas.union(prior?.schemas ?? [], addition.schemas!);
    const company = new CompanyFirst(draft, prior?.creatures ?? []);
    const module = company.module(this.joined(base?.module, incoming.module, draft, schemas), incoming.module);
    if (draft.anchor) { this.anchor(module, draft.anchor); }
    JoinedCheck.joined(module, base?.module);
    const conflicts = [...(prior?.conflicts ?? []), ...(addition.conflicts ?? [])];
    const shadows = [...(prior?.shadows ?? []), ...(addition.shadows ?? [])];
    const definition: CampaignDefinition = { schemas: module.actions, ...(conflicts.length ? { conflicts } : {}),
      ...(shadows.length ? { shadows } : {}), ...(prior?.names ? { names: prior.names } : {}),
      installations: draft.part ? this.joinedTo(prior?.installations ?? [], draft, elapsed)
        : [...(prior?.installations ?? []), ...records],
      actors: this.extended(company.actors(company.among(this.completed(prior?.actors ?? [], addition.actors, draft),
        new Set(addition.actors.map(a => a.id)), a => a.id)), addition.extensions ?? []),
      creatures: company.creatures(company.among(this.completed(prior?.creatures ?? [], addition.creatures, draft),
        new Set(addition.creatures.map(c => c.id)), c => c.id)),
      pressures: [...(prior?.pressures ?? []), ...addition.pressures.map(p => ({ ...p, at: elapsed + p.at }))],
      outcomes: [...(prior?.outcomes ?? []), ...addition.outcomes.map(o => ({ ...o, id: `${draft.id}.${o.id}` }))] };
    const actorIds = definition.actors.map(a => a.id), members = definition.actors.flatMap(a => a.members);
    const pressureIds = definition.pressures.map(p => p.id);
    // A world with no one in it yet (the canon alone, installed before anything else) has no company to control.
    // A country whose company comes as a part of it (ModuleExtension) has none until the part is in: a campaign is
    // made with one (Campaign).
    if (definition.actors.filter(a => a.player).length > 1
      || new Set(actorIds).size !== actorIds.length
      || new Set(members).size !== members.length) { throw new Error('Each actor/creature must have one controller'); }
    if (new Set(pressureIds).size !== pressureIds.length
      || addition.pressures.some(p => draft.imports.includes(p.id))) {
      throw new Error('A pressure must belong to one installed module');
    }
    return { module, definition,
      budget: Math.max(0, ...definition.installations!.flatMap(m => m.deadline === undefined ? [] : [m.deadline])) };
  }
  // Actors another installation declared take up the goals and actions this one gives them: each so extended a new
  // actor, the rest as they were (never changed after they are joined: every actor of the world had been copied
  // whole at every install, compile-once-plan.md step 3).
  private static extended(actors: CampaignActor[], extensions: NonNullable<CampaignDefinition['extensions']>) {
    const out = [...actors];
    for (const e of extensions) {
      const i = out.findIndex(a => a.id === e.actor), actor = out[i];
      if (!actor || actor.player) { throw new Error(`An extended pursuit needs an installed person: ${e.actor}`); }
      if (e.goals.some(g => actor.goals.some(o => o.id === g.id))) { throw new Error(`Duplicate pursuit for ${e.actor}`); }
      out[i] = { ...actor, goals: [...actor.goals, ...structuredClone(e.goals)],
        actions: [...actor.actions, ...e.actions.filter(id => !actor.actions.includes(id))],
        horizon: Math.max(actor.horizon, e.horizon ?? 0) };
    }
    return out;
  }
  // What two installations both declare is kept once. Definitions are never changed after they are joined, so the
  // result shares them rather than copying. Shared definitions all come from one edition of the rules, and a module's
  // own are named for it, so two that differ are a world kept from an earlier edition joined by a country drawn in
  // this one (M16's free play: a save from before "Examine" was "Read" could not go over the march). The world keeps
  // the rules it was made with. (Only the named rules are shared: a module's own rules file is named for it, so two
  // modules' definitions never meet here; see ModuleBundle.paths.)
  private static readonly keyed = { entities: new KeyedList<Module['entities'][number]>(e => e.id),
    relations: new KeyedList<Signature>(s => s.name), measures: new KeyedList<Signature>(s => s.name),
    queries: new KeyedList<Module['queries'][number]>(q => q.name),
    rules: new KeyedList<NonNullable<Module['rules']>[number]>(r => r.id),
    schemas: new KeyedList<Module['actions'][number]>(a => a.id) };
  // A joined module's lists set in another order (JoinOrder), their indexes kept with them.
  static reordered(from: Module, to: Module) {
    const k = this.keyed;
    k.entities.moved(from.entities, to.entities); k.relations.moved(from.relations, to.relations);
    k.measures.moved(from.measures, to.measures); k.queries.moved(from.queries, to.queries);
    k.rules.moved(from.rules ?? [], to.rules ?? []); k.schemas.moved(from.actions, to.actions);
  }
  // The entity of the world (or the module joining it) with an id.
  static entity(module: Module, id: string) { return this.keyed.entities.index(module.entities).get(id); }
  // Where each entity of a module is in it, by its id; and the same carried to a module that has more of them.
  static index(module: Module) { return this.keyed.entities.index(module.entities); }
  static grown(was: Module, now: Module) { this.keyed.entities.grown(was.entities, now.entities); }
  // An installation brings its own entities (an import must match its type; only rule or catalog entries may be
  // declared twice, identically) and may not reset imported or campaign-owned state.
  static admit(existing: Module['entities'], incoming: Module, draft: ModuleDraft) {
    const known = this.keyed.entities.index(existing), imports = new Set(draft.imports);
    for (const entity of incoming.entities) {
      const previous = known.get(entity.id);
      if (this.completes(draft, previous, entity)) { continue; }
      if (imports.has(entity.id)) {
        if (!previous || previous.type !== entity.type) { throw new Error(`Invalid typed import ${entity.id}`); }
      } else if (previous) {
        const shared = draft.ruleEntities?.has(entity.id) || ModuleNamespace.canonical.includes(entity.type);
        if (!shared || (previous !== entity && JSON.stringify(previous) !== JSON.stringify(entity))) {
          throw new Error(`Duplicate entity ${entity.id}`);
        }
      }
    }
    if (draft.heads) { return; }
    // What a module says of an imported entity by a name of its own (The Patient Star's breath and memories of the
    // company) resets nothing the campaign had; nor does a measure of them and of something it brings (how firmly
    // somebody a brick is bound to holds a claim of its own).
    const relations = new Map(incoming.relations.map(r => [r.name, r]));
    for (const change of incoming.initial) {
      const imported = imports.has(change.call.args[0]!), own = change.call.name.startsWith(`${draft.id}__`)
        || (change.kind === 'set' && change.call.args.slice(1).some(a => a.startsWith(`${draft.id}__`)));
      const relation = imported && !own ? relations.get(change.call.name) : undefined;
      if ((imported && !own && (change.kind !== 'assert' || relation?.exclusive || (relation?.types.length ?? 0) < 2))
        || EngineOwned.initial.has(change.call.name)) {
        throw new Error('Module initialization cannot reset imported or campaign-owned state');
      }
    }
  }
  // A global its host stood in for that a part of it declares (ModuleExtension): the company the country names as
  // `party`, which the company's own module declares as who it is; or, for the whole of an adventure's head
  // (AdventureHeads), what the head declared of it under its namespace. The part's declaration is the one kept.
  private static completes(draft: ModuleDraft, previous: Module['entities'][number] | undefined,
    entity: Module['entities'][number]): boolean {
    if (!draft.part || !previous) { return false; }
    // A head's is provisional: a fact it stood in for what its whole declares as something else (AdventureHeads.mend).
    if (draft.whole) { return entity.id.startsWith(`${draft.id}__`); }
    return previous.type === entity.type && !entity.id.includes('__');
  }
  // A relation or measure imported (KX-03) is declared by the importer as its definer declares it, or refused: the
  // edge is typed, as an entity's import is held to the type its role names.
  private static agree(base: Module | undefined, right: Signature[], imports: Set<string>) {
    for (const r of right.filter(s => imports.has(s.name))) {
      const l = this.keyed.relations.index(base?.relations ?? []).get(r.name)
        ?? this.keyed.measures.index(base?.measures ?? []).get(r.name);
      if (l && JSON.stringify(l.types) !== JSON.stringify(r.types)) {
        throw new Error(`${r.name} is imported as (${r.types.join(', ')}) but declared (${l.types.join(', ')})`);
      }
    }
  }
  // The joined module owns the charts dictionary. Copy the affected chart and its places so that
  // the world before this join, including another campaign started from it, stays where it was.
  private static anchor(module: Module, { land, place, cell }: NonNullable<ModuleDraft['anchor']>): void {
    const chart = module.charts?.[land];
    if (!chart || !Number.isInteger(cell) || cell < 0 || cell >= chart.width * chart.height) {
      throw new Error(`Cannot place ${place} in cell ${cell} of ${land}`);
    }
    module.charts![land] = { ...chart, places: { ...chart.places, [place]: cell } };
  }
  // The campaign module with an installation joined to it.
  private static joined(base: Module | undefined, incoming: Module, draft: ModuleDraft,
    schemas: Module['actions']): Module {
    const before = base?.entities ?? [], imports = new Set(draft.imports), keyed = this.keyed;
    const had = draft.part ? keyed.entities.index(before) : undefined;
    const completed = new Set(had ? incoming.entities.filter(e => this.completes(draft, had.get(e.id), e))
      .map(e => e.id) : []);
    const existing = completed.size ? before.filter(e => !completed.has(e.id)) : before;
    this.agree(base, [...incoming.relations, ...incoming.measures], imports);
    const entities = keyed.entities.union(existing, incoming.entities.filter(e => !imports.has(e.id)));
    return { ...incoming, id: 'campaign', name: base?.name ?? 'Campaign',
      description: base?.description ?? 'Installed situations share this persistent world.',
      entities, kinds: [...new Set([...(base?.kinds ?? []), ...incoming.kinds])],
      relations: keyed.relations.union(base?.relations ?? [], incoming.relations),
      measures: keyed.measures.union(base?.measures ?? [], incoming.measures),
      queries: keyed.queries.union(this.said(base?.queries ?? [], incoming.queries, draft),
        incoming.queries.filter(q => !imports.has(q.name))),
      pursuits: [...(base?.pursuits ?? []), ...(incoming.pursuits ?? [])],
      rules: keyed.rules.union(base?.rules ?? [], incoming.rules ?? []),
      observations: this.noticed(base?.observations ?? [], incoming.observations ?? []),
      objectives: [...(base?.objectives ?? []), ...(incoming.objectives ?? [])],
      ...base?.semantic || incoming.semantic ? { semantic: [...base?.semantic ?? [], ...incoming.semantic ?? []] } : {},
      initial: [...(base?.initial ?? []), ...incoming.initial], actions: schemas,
      ...base?.charts || incoming.charts ? { charts: { ...base?.charts, ...incoming.charts } } : {},
      ...base?.laid || incoming.laid ? { laid: { ...base?.laid, ...incoming.laid } } : {},
      ...ModuleNamespace.joinedKinds(base?.catalog, incoming.catalog),
      ...base?.seen || incoming.seen ? { seen: { ...base?.seen, ...incoming.seen } } : {},
      goal: { kind: 'boolean', value: false }, budget: ModuleWriter.number(0) };
  }
  // The lines to notice of both: one of the shared rules', which every module is read beside, once.
  private static noticed(base: NonNullable<Module['observations']>, incoming: NonNullable<Module['observations']>) {
    return ModuleExtension.superseding(base, incoming.filter(o => o.id.includes('__') || !base.some(b => b.id === o.id)));
  }
  // The world's queries, those a head had brought (what a passage of its country opens by) said by the whole that takes
  // its place: the head's read the world's own days, and the whole's its own, counted from when it is come to
  // (ClockShift). The Skelling Shore's funeral, kept by the head's, was over at the first midnight (OR-11360).
  private static said(had: Module['queries'], own: Module['queries'], draft: ModuleDraft): Module['queries'] {
    if (!draft.whole) { return had; }
    const by = new Map(own.filter(q => q.name.startsWith(`${draft.id}__`)).map(q => [q.name, q]));
    return had.some(q => by.has(q.name)) ? had.map(q => by.get(q.name) ?? q) : had;
  }
  // A part's exports are its host's, as if declared by it (another module imports the company's approach as the
  // region's): the host's installation, with them.
  private static joinedTo(installations: InstalledModule[], draft: ModuleDraft, elapsed: number): InstalledModule[] {
    // A whole compiled independently owns its goal, cast and clock, just as at a direct installation: the last of the
    // world's, as it is come to, wherever its head stood among them.
    if (draft.whole) {
      return [...installations.filter(m => m.id !== draft.id), ModuleNamespace.record(draft, elapsed)];
    }
    return installations.map(m => m.id !== draft.id ? m : { ...m,
      exports: { ...m.exports, ...draft.exports },
      ...draft.exported ? { exported: { ...m.exported, ...draft.exported } } : {},
      ...draft.rolled ? { rolled: (m.rolled ?? 0) + draft.rolled } : {} });
  }
  // Those installed before and those a draft adds: for the whole of a head (ModuleExtension), its own in place of
  // the head's of the same id, where the head had them.
  private static completed<T extends { id: string }>(prior: T[], added: T[], draft: ModuleDraft): T[] {
    if (!draft.whole) { return [...prior, ...added]; }
    const by = new Map(added.map(x => [x.id, x])), had = new Set(prior.map(x => x.id));
    return [...prior.map(x => by.get(x.id) ?? x), ...added.filter(x => !had.has(x.id))];
  }
}
