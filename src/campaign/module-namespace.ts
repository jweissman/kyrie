import { RecordBinding } from './record-binding';
import { Spatial, ObservationText, type Call, type Change, type Module, type Operator, type Predicate, type Value,
  type ObservationView, type WorldRule, ModuleWriter, type SemanticRecord, CheckedActions, type Rename,
  type ActionIdentity, type Making, WorldMade, WorldReceipts } from 'kyr-lang';
import { ModuleKinds } from '../rules/module-kinds';
import type { BoundRole } from './role-requirements';
import type { CampaignDefinition, CampaignInstance, InstalledModule } from './definition';
import { ModuleExports, type ExportRole } from './module-exports';
import type { Declared } from '../installed-by';

export interface ModuleDraft {
  id: string; seed: string; instance: CampaignInstance; imports: string[]; exports: Record<string, string>;
  // Definitions contributed by the named ruleset. A book can still declare its own land kinds and facts.
  ruleEntities?: ReadonlySet<string>;
  roles?: BoundRole[]; experience?: number;
  // The roles its manifest declares for its exports, by export (see ModuleExports).
  exported?: Record<string, ExportRole>;
  symbols?: import('./module-symbols').InstalledSymbols;
  // Installed into a world already under way (a country beyond a march): its ending closes its chapter, not the book.
  chapter?: boolean;
  // The module that staged it (StagedSituations), whose telling of a place its own lines run on with.
  stagedBy?: string;
  anchor?: import('./module-bundle').BundleRequest['anchor'];
  // The situations it stages (StagedSituations), to be installed after it.
  staged?: import('./module-bundle').BundleRequest[];
  // Installed as a part of the module of its id, already installed (ModuleExtension): joined to it, no installation
  // of its own; its request's own id, for what is said of it; and the entities it declares itself, as named, the
  // rest of what it was compiled with being its host's.
  part?: string; own?: ReadonlySet<string>; whole?: true; head?: true;
  // Of many heads joined to the world at once (HeadDrafts): each one's record, admitted as it was joined to the rest.
  heads?: InstalledModule[];
  // How many dice its lines settled (InstalledModule.rolled).
  rolled?: number;
}
export interface ModuleBindings {
  id: string; seed: string; imports: Record<string, string>; globals: string[]; exports: Record<string, string>;
  // The kinds of the campaign it is installed into (see ModuleNamespace.renamed).
  kinds?: Module['catalog'];
  // The world's own names its header was lent, kept as the world has them (LentNames).
  lent?: ReadonlySet<string> | undefined;
}
export class ModuleNamespace {
  // Catalog-backed entity types: the same id means the same thing in every installation. The callings and peoples
  // the shared rules name (calling_warrior, ancestry_elf) are among them: each installation had brought its own copy
  // of each, and everyone in the world was then said to have their calling and people once for every installation,
  // new facts about every creature at every install (Mission 21, world/construction.md §2: T24-11's growth).
  static readonly canonical = ['ability', 'feat', 'capability', 'itemkind', 'good', 'clock', 'waykind', 'servicekind', 'element',
    'terrainkind', 'temperament', 'law', 'manner', 'pronoun', 'sizekind', 'craft', 'surface',
    'creaturekind', 'verb', 'circle', 'quality', 'difficulty', 'recipe', 'callingkind', 'ancestrykind',
    // A wonder's whence, rarity and worth (OR-440): the shared rules' own, one meaning wherever a wonder is declared.
    'wonderorigin', 'wonderrarity', 'wonderworth',
    // A company's standing (station.kyr): one station_commoner, whichever installation asks lowly(party).
    'station',
    // A persona's words (core.kyr's persona): one persona_valor, whichever installation asks.
    'personaword',
    // The same trait catalog supplies all installations with their level choices (ModuleAssembly).
    'perk'];
  private readonly ruleEntities: ReadonlySet<string>;
  // The shared rules' acts, by their ids.
  private readonly acts: ReadonlySet<string>;
  private entities: Record<string, string>;
  private functions: Record<string, string>;
  private kinds: Record<string, string>;
  // The relations, measures and queries that are the installation's own: neither the shared rules' nor imported.
  private readonly own: ReadonlySet<string>;
  constructor(private instance: CampaignInstance, private rules: Module, private bindings: ModuleBindings) {
    const scope = `${bindings.id}__`;
    this.ruleEntities = new Set(rules.entities.map(e => e.id));
    this.acts = new Set(rules.actions.map(a => a.id));
    this.entities = Object.fromEntries(instance.module.entities.map(e => [e.id,
      bindings.imports[e.id] ?? ((this.ruleEntities.has(e.id) || bindings.globals.includes(e.id)
        || bindings.lent?.has(e.id)
        || ModuleNamespace.canonical.includes(e.type)) ? e.id : scope + e.id)]));
    // The language's receipt relation is one for every installation (WorldReceipts), its keys each installation's.
    const shared = new Set([...rules.relations, ...rules.measures, ...rules.queries].map(f => f.name));
    shared.add(WorldReceipts.relation);
    // A relation or measure imported (KX-03) is the installed one its manifest binds it to; the shared rules' keep
    // their names; the rest are the installation's own.
    this.functions = Object.fromEntries([...instance.module.relations, ...instance.module.measures,
      ...instance.module.queries].map(f => [f.name, this.bound(f.name)
        ?? (shared.has(f.name) || bindings.lent?.has(f.name) ? f.name : scope + f.name)]));
    this.own = new Set(Object.keys(this.functions).filter(n => !shared.has(n) && !this.bound(n)));
    this.kinds = Object.fromEntries(instance.module.kinds.map(k => [k,
      rules.kinds.includes(k) || bindings.lent?.has(k) ? k : scope + k]));
    for (const id of this.renamed()) { this.entities[id] = scope + id; }
    this.names = { entities: this.entities, functions: this.functions, kinds: this.kinds };
  }
  // The installed relation, measure or query an import binds a name to. An import that is somebody or somewhere names
  // none: a place imported as `home` had made the shared rules' home(group, place) into a relation of that place's
  // name, and a second module at the same place was refused, its role another of their words (OR-11164).
  private bound(name: string): string | undefined {
    return this.entities[name] ? undefined : this.bindings.imports[name];
  }
  // Every name as the installation names it: the act, rule or observation named into it is its original's copy, its
  // check the original's lookups so renamed (CheckedActions.derived, OR-5410).
  private readonly names: Rename;
  // A kind of item of the module's own keeps its name, as the same id means the same thing in every installation,
  // unless another module of the campaign has given that name to something else: then it is the installation's own,
  // under its name, as its places are (OR-540: the debt's purse_kind, a purse for the creditor, and the Lull's,
  // Haskett's wages). The first installed keeps the name; every act and fact of this one names its own.
  private renamed(): string[] {
    const own = this.instance.module.catalog?.items ?? {}, taken = this.bindings.kinds?.items ?? {};
    return Object.keys(own).filter(id => taken[id] && ModuleKinds.differs(taken[id], own[id]!));
  }
  // The kinds of two modules as one catalog, each named as it was settled above when its module came in.
  static joinedKinds(was: Module['catalog'], incoming: Module['catalog']): Pick<Module, 'catalog'> {
    return ModuleKinds.merge(was, incoming);
  }
  private catalog(catalog: Module['catalog']): Pick<Module, 'catalog'> {
    if (!catalog?.items) { return catalog ? { catalog } : {}; }
    const items = Object.fromEntries(Object.entries(catalog.items).map(([id, k]) => [this.entities[id] ?? id, k]));
    return { catalog: { ...catalog, items } };
  }
  private call(call: Call, bound: string[] = []): Call {
    if (WorldReceipts.is(call)) { return WorldReceipts.installed(call, this.instance.module.id, this.bindings.id); }
    return { ...call, name: this.functions[call.name] ?? call.name,
      args: call.args.map(arg => bound.includes(arg) ? arg : this.entities[arg] ?? arg) };
  }
  private value(value: Value, bound: string[]): Value {
    return ModuleWriter.calls(value, c => this.call(c, bound));
  }
  private predicate(p: Predicate, bound: string[] = []): Predicate {
    switch (p.kind) {
      case 'call': return this.call(p, bound);
      case 'not': return { ...p, value: this.predicate(p.value, bound) };
      case 'and': case 'or': return { ...p, left: this.predicate(p.left, bound), right: this.predicate(p.right, bound) };
      case 'compare': return { ...p, left: this.value(p.left, bound), right: this.value(p.right, bound) };
      default: return structuredClone(p);
    }
  }
  // Its own copy all through: its call and value are made afresh, and a change has nothing else that is not a word or
  // a flag (ClockShift then sets its call and value on the copy).
  private change(change: Change, bound: string[] = []): Change {
    const next = { ...change, call: this.call(change.call, bound) };
    if ('value' in next) { next.value = this.value(next.value, bound); }
    if (next.when) { next.when = this.predicate(next.when, bound); }
    if (next.makes) { next.makes = this.making(next.makes, bound); }
    return next;
  }
  // What an act makes in play (Makings): what it names in the installation's names, and the installation's own.
  private making(m: Making, bound: string[]): Making {
    const made = WorldMade.through(m, id => bound.includes(id) ? id : this.entities[id] ?? id,
      c => this.change(c, bound), kind => this.kinds[kind] ?? kind);
    return { ...made, entities: made.entities.map(e => ({ ...e, installation: this.bindings.id })) };
  }
  private verb(v: NonNullable<Module['verbs']>[number]): NonNullable<Module['verbs']>[number] {
    const name = this.rules.verbs?.some(shared => shared.name === v.name) ? v.name : `${this.bindings.id}__${v.name}`;
    return { ...v, name,
      parameters: v.parameters.map(p => ({ ...p, type: this.kinds[p.type] ?? p.type })),
      lowering: this.change(v.lowering, v.parameters.map(p => p.name)) };
  }
  private query(q: Module['queries'][number]): Module['queries'][number] {
    return { ...q, name: this.functions[q.name]!,
      parameters: q.parameters.map(p => ({ ...p, type: this.kinds[p.type] ?? p.type })),
      body: this.predicate(q.body, q.parameters.map(p => p.name)) };
  }
  private action(action: Operator): Operator {
    const parameters = action.parameters?.map(p => ({ ...p, type: this.kinds[p.type] ?? p.type }));
    const bound = parameters?.map(p => p.name) ?? [];
    const shared = this.acts.has(action.id);
    // Its own object, everything it names made afresh; what else it holds (its bindings, its hour) is shared with
    // the compiled schema, which no one changes after: ClockShift sets an action's parts on the action, copying
    // what it moves, and the campaign never changes an operator (see Campaign.fork). A deep copy here had been the
    // largest copy of an install (compile-once-plan.md step 3).
    return CheckedActions.derived({ ...action, id: shared ? action.id : `${this.bindings.id}__${action.id}`,
      identity: this.identity(action, shared), name: this.text(action.name, bound),
      ...(action.description ? { description: this.text(action.description, bound) } : {}),
      ...(action.report ? { report: this.text(action.report, bound) } : {}),
      ...(action.otherwise ? { otherwise: this.text(action.otherwise, bound) } : {}),
      ...(action.told ? { told: action.told.map(t => ({ ...t, text: this.text(t.text, bound),
        when: this.predicate(t.when, bound) })) } : {}),
      ...(action.called ? { called: action.called.map(t => ({ ...t, text: this.text(t.text, bound),
        when: this.predicate(t.when, bound) })) } : {}),
      ...(action.seen ? { seen: this.text(action.seen, bound) } : {}),
      ...(action.speaker ? { speaker: this.entities[action.speaker] } : {}),
      ...(action.answers ? { answers: `${this.bindings.id}__${action.answers}` } : {}),
      ...(action.searchPlace ? { searchPlace: this.entities[action.searchPlace] } : {}),
      ...(action.movement ? { movement: Spatial.scope(action.movement, id => this.entities[id] ?? id) } : {}),
      ...(parameters ? { parameters } : {}), requires: this.predicate(action.requires, bound),
      ...(action.interrupt ? { interrupt: this.predicate(action.interrupt, bound) } : {}),
      ...(action.meanwhile ? { meanwhile: action.meanwhile.map(c => this.call(c, bound)) } : {}),
      success: action.success.map(c => this.change(c, bound)), failure: action.failure.map(c => this.change(c, bound)),
      ...(action.resolve ? { resolve: this.call(action.resolve, bound) } : {}),
      ...(action.duration ? { duration: this.value(action.duration, bound) } : {}) }, action, this.names);
  }
  // An act's one identity as installed (OR-7968): the installation's own, by the name its declaration gave it, however
  // it is stored (its id here, a shadowing's own_ before it: ModuleShadow); a shared rule's, the rules module's.
  private identity(action: Operator, shared: boolean): ActionIdentity {
    const declaration = action.identity?.declaration ?? action.id;
    return shared ? action.identity ?? { installation: this.rules.id, declaration }
      : { installation: this.bindings.id, declaration };
  }
  // A part of a view in the installation's names: what is seen, and the names in its words.
  private view(v: ObservationView): ObservationView {
    return v.part === 'sight' ? { ...v, seen: this.text(v.seen) } : v.part === 'known' ? { ...v, name: this.text(v.name) }
      : v.part === 'way' ? { ...v, way: this.text(v.way) } : { ...v, beyond: this.text(v.beyond) };
  }
  private text(text: string, bound: string[] = []): string {
    return ObservationText.scope(text, call => this.call(call, bound),
      id => bound.includes(id) ? id : this.entities[id] ?? id);
  }
  // A rule of the shared rules modules is the world's, not the installation's: it keeps its id and is joined once.
  // One of its own says whose it is (InstalledBy), as an aim does.
  private rule(r: WorldRule): WorldRule & Declared {
    const shared = this.rules.rules?.some(s => s.id === r.id);
    return CheckedActions.derived({ ...r,
      ...shared ? {} : { id: `${this.bindings.id}__${r.id}`, installation: this.bindings.id },
      when: this.predicate(r.when), effects: r.effects.map(c => this.change(c)),
      ...(r.place ? { place: this.entities[r.place] ?? r.place } : {}), ...this.words(r),
      ...(r.by ? { by: this.entities[r.by] ?? r.by } : {}),
      ...this.lines(r),
      ...(r.teaches ? { teaches: this.entities[r.teaches]! } : {}) }, r, this.names);
  }
  // An aim, its condition, words and target in the installation's own names, and whose it is (InstalledBy).
  private objective(o: NonNullable<Module['objectives']>[number]): NonNullable<Module['objectives']>[number] & Declared {
    return { ...o, id: `${this.bindings.id}__${o.id}`, installation: this.bindings.id,
      when: this.predicate(o.when), text: this.text(o.text), ...o.until ? { until: this.predicate(o.until) } : {},
      ...o.toward ? { toward: o.toward.map(t => this.entities[t] ?? t) } : {},
      ...o.route ? { route: this.entities[o.route] ?? o.route } : {},
      ...o.after ? { after: `${this.bindings.id}__${o.after}` } : {} };
  }
  // A thing to notice, its place, words and what it teaches in the installation's own names, and whose it is.
  private observation(o: NonNullable<Module['observations']>[number]): NonNullable<Module['observations']>[number]
    & Declared {
    // One of the shared rules' (what is heard from the next room) is the world's, as a rule of theirs is: named for
    // each module, there had been as many of each as there are modules, all asked every turn (OR-13586).
    const shared = this.rules.observations?.some(s => s.id === o.id);
    return CheckedActions.derived({ ...o,
      ...shared ? {} : { id: `${this.bindings.id}__${o.id}`, installation: this.bindings.id },
      place: o.place.startsWith('?') ? o.place : this.entities[o.place]!, when: this.predicate(o.when),
      ...o.from ? { from: this.entities[o.from] ?? o.from } : {},
      text: this.text(o.text), ...(o.teaches ? { teaches: this.entities[o.teaches]! } : {}),
      ...(o.about ? { about: this.entities[o.about] ?? o.about } : {}),
      ...(o.against ? { against: this.entities[o.against] ?? o.against } : {}),
      ...o.view ? { view: this.view(o.view) } : {},
      ...o.instead ? { instead: `${this.bindings.id}__${o.instead}` } : {} }, o, this.names);
  }
  draft(): ModuleDraft {
    const original = this.instance.module, definition = this.instance.campaign!;
    const actors = definition.actors.map(a => ({ ...structuredClone(a), id: this.entities[a.id]!,
      members: a.members.map(id => `${this.bindings.id}__${id}`),
      actions: a.actions.map(id => this.acts.has(id) ? id : `${this.bindings.id}__${id}`),
      goals: a.goals.map(g => ({ ...g, when: this.predicate(g.when), target: this.predicate(g.target),
        ...(g.urgent ? { urgent: { ...g.urgent, when: this.predicate(g.urgent.when) } } : {}) })) }));
    const module: Module = { ...original, id: this.bindings.id, ...this.catalog(original.catalog),
      ...original.seen ? { seen: Object.fromEntries(Object.entries(original.seen)
        .map(([id, p]) => [this.entities[id] ?? id, this.predicate(p, ['?viewer'])])) } : {},
      kinds: original.kinds.map(k => this.kinds[k]!),
      entities: original.entities.map(e => this.entity(e)),
      relations: original.relations.map(s => this.signature(s)),
      measures: original.measures.map(s => this.signature(s)),
      queries: original.queries.map(q => this.query(q)),
      ...original.verbs ? { verbs: original.verbs.map(v => this.verb(v)) } : {},
      pursuits: original.pursuits?.map(p => ({ ...p, actor: this.entities[p.actor]!,
        ...(p.label ? { label: this.text(p.label) } : {}),
        when: this.predicate(p.when), target: this.predicate(p.target) })),
      rules: original.rules?.map(r => this.rule(r)),
      objectives: original.objectives?.map(o => this.objective(o)),
      observations: original.observations?.map(o => this.observation(o)),
      ...original.semantic ? { semantic: original.semantic.map(r => this.semantic(r)) } : {},
      initial: original.initial.map(c => this.change(c)), goal: this.predicate(original.goal),
      actions: definition.schemas!.map(a => this.action(a)) };
    // Its references to acts were bound as it was loaded (ActionBinding); installed, its acts carry their identities.
    delete module.bound;
    const extensions = definition.extensions?.map(e => ({ ...e, actor: this.entities[e.actor]!,
      actions: e.actions.map(id => this.acts.has(id) ? id : `${this.bindings.id}__${id}`),
      goals: e.goals.map(g => ({ ...g, id: `${this.bindings.id}.${g.id}`, when: this.predicate(g.when),
        target: this.predicate(g.target) })) }));
    const campaign: CampaignDefinition = { schemas: module.actions, actors, ...(extensions ? { extensions } : {}),
      ...(definition.conflicts ? { conflicts: definition.conflicts.map(c => `${this.bindings.id}: ${c}`) } : {}),
      ...(definition.shadows ? { shadows: definition.shadows.map(c => `${this.bindings.id}: ${c}`) } : {}),
      creatures: definition.creatures.map(c => ({ ...c, id: `${this.bindings.id}__${c.id}`,
        seed: `${this.bindings.seed}:creature:${c.id}` })),
      pressures: definition.pressures.map(p => ({ ...p, id: this.entities[p.id]!, measure: this.call(p.measure) })),
      outcomes: definition.outcomes.map(o => ({ ...o, predicate: this.predicate(o.predicate) })) };
    return { id: this.bindings.id, seed: this.bindings.seed, instance: { ...this.instance, module, campaign },
      ruleEntities: this.ruleEntities,
      imports: Object.values(this.bindings.imports), exports: Object.fromEntries(
        Object.entries(this.bindings.exports).map(([name, local]) => {
          const id = this.entities[local] ?? this.vocabulary(local);
          if (!id) { throw new Error(`Unknown export ${local}`); }
          return [name, id];
        })) };
  }
  // A relation or a measure in the installation's names; its own (not the shared rules', nor one imported) says whose
  // it is and what it was declared as (InstalledBy).
  private signature(s: Module['relations'][number]): Module['relations'][number] & Declared {
    return { ...s, name: this.functions[s.name]!, types: s.types.map(t => this.kinds[t] ?? t),
      ...this.own.has(s.name) ? { installation: this.bindings.id, declaration: s.name } : {} };
  }
  // A declaration as written, in the installation's names: its id kind:installation/name, and all it names and became
  // as the installation names them (a pursuit keeps its id, a rule and an aim are the installation's own).
  private semantic(r: SemanticRecord): SemanticRecord {
    return RecordBinding.bind(r, { module: this.instance.module.id, installation: this.bindings.id,
      entities: this.entities, functions: this.functions,
      shared: r.lowered.rules.filter(id => this.rules.rules?.some(s => s.id === id)) });
  }
  // A relation or measure exported by its name (KX-03), as installed, or a query a staging binds a role to.
  private vocabulary(local: string): string | undefined {
    return ModuleExports.word(local, this.instance.module) ? this.functions[local] : undefined;
  }
  // An entity under its installation's names: its id, its kind, what its name and alias name, where it lies.
  // What a rule says, its again and its lines in turn after that (QTC-A35), in the installation's words.
  private words(r: WorldRule): Pick<WorldRule, 'say' | 'again' | 'then'> {
    return { ...(r.say ? { say: this.text(r.say) } : {}), ...(r.again ? { again: this.text(r.again) } : {}),
      ...(r.then ? { then: r.then.map(t => this.text(t)) } : {}) };
  }
  private lines(r: Pick<WorldRule, 'lines'>) {
    return r.lines ? { lines: r.lines.map(l => ({ text: this.text(l.text),
      ...l.by ? { by: this.entities[l.by] ?? l.by } : {} })) } : {};
  }
  private entity(e: Module['entities'][number]): Module['entities'][number] & Declared {
    const id = this.entities[e.id]!, own = id !== e.id && !this.bindings.imports[e.id];
    // A place's and a passage's name in their own module is kept too: a building's record has them by it (Structures).
    return { ...e, ...this.lines(e), id, ...own ? { installation: this.bindings.id,
      ...e.type === 'place' || e.type === 'passage' ? { declaration: e.id } : {} } : {},
      type: this.kinds[e.type] ?? e.type,
      ...(e.name.includes('{') ? { name: this.text(e.name) } : {}),
      ...(e.creatureId ? { creatureId: `${this.bindings.id}__${e.creatureId}` } : {}),
      ...(e.space ? { space: { ...e.space,
        ...(e.space.parent ? { parent: this.entities[e.space.parent] ?? e.space.parent } : {}) } } : {}),
      ...(e.exit ? { exit: Spatial.scope(e.exit, id => this.entities[id] ?? id) } : {}),
      ...(e.alias ? { alias: { name: e.alias.name.includes('{') ? this.text(e.alias.name) : e.alias.name,
        until: this.entities[e.alias.until] ?? e.alias.until } } : {}),
      ...(e.roles ? { roles: e.roles.map(r => ({ ...r, name: r.name.includes('{') ? this.text(r.name) : r.name,
        when: this.predicate(r.when) })) } : {}) };
  }
  static record(draft: ModuleDraft, elapsed: number): InstalledModule {
    const definition = draft.instance.campaign!;
    return { id: draft.id, seed: draft.seed, name: draft.instance.module.name,
      description: draft.instance.module.description, installedAt: elapsed,
      ...(definition.pressures.length ? { deadline: elapsed + draft.instance.budget } : {}),
      goal: draft.instance.module.goal,
      ...(draft.roles?.length ? { roles: structuredClone(draft.roles) } : {}),
      actors: definition.actors.map(a => a.id), pressures: definition.pressures.map(p => p.id),
      outcomes: structuredClone(definition.outcomes), exports: draft.exports,
      ...(draft.exported ? { exported: { ...draft.exported } } : {}),
      ...(draft.symbols ? { symbols: structuredClone(draft.symbols) } : {}),
      ...(draft.experience ? { experience: draft.experience } : {}), ...(draft.chapter ? { chapter: true } : {}),
      ...(draft.head ? { head: true } : {}),
      ...(draft.stagedBy ? { stagedBy: draft.stagedBy } : {}), ...draft.rolled ? { rolled: draft.rolled } : {} };
  }
}
