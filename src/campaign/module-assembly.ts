import { SpellModes } from '../rules/spell-modes';
import { WorldMade } from 'kyr-lang';
import { ModuleKinds } from '../rules/module-kinds';
import { Spatial, Discovery, type DiscoveryBinding, type DiscoveryDefinition, World, ModuleParser, ModuleCompiler,
  ModuleWriter, type Instance, type Operator, type Module, type Person, type Predicate,
  EngineOwned, PutQuestions, Transitions } from 'kyr-lang';
import { Traits } from '../ports/traits';
import { FieldSpells } from '../rules/field-spells';
import { RuntimeCapabilities } from './runtime-capabilities';
import { ItemCatalog } from '../item-catalog';
import { FieldUse } from './field-use'; import type { PresenceRule } from './begun-rules';
import { Exposure } from './exposure';
import { Content, type CreatureGenerationContext } from '../content';
import { Expressions } from '../rules/expressions';
import { CountedDice } from './counted-dice';
import { Cast } from './cast';
import { ItemTraits } from '../item-traits';
import type { CampaignActor, CampaignDefinition, CampaignInstance } from './definition';
import type { Owing } from './owed-checks';

interface GoalSource {
  id: string; when: string; target: string; priority: number; urgent?: { when: string; priority: number };
}
export interface SituationManifest {
  facts?: { name: string; args: string[] }[];
  discoveries?: DiscoveryBinding[];
  information?: DiscoveryDefinition[];
  name: string;
  labels?: Record<string, string>;
  casting?: Record<string, CreatureGenerationContext>;
  items?: Record<string, string>;
  creatures: { id: string; context: CreatureGenerationContext; gold: number }[];
  actors: { order: (Omit<CampaignActor, 'goals'> & { goals: GoalSource[] })[] };
  initial: { name: string; args: string[]; value: number }[];
  pressure?: CampaignDefinition['pressures'][number];
  outcomes: { id: string; predicate: string }[];
  imports?: string[];
}

export type AdventureManifest = SituationManifest;

// Combines declarative content and a reusable ruleset; contains no adventure-specific decisions.
export class ModuleAssembly {
  private static now(this: void, check: () => void): void { check(); }
  static compose(situationSource: string | Module, rulesSource: string | Module, manifest: AdventureManifest,
    at: { seed: string; kinds: Module['catalog']; vocabulary: import('kyr-lang').VocabularyContext;
      // What another installation declares, given it to be compiled against (ModuleExtension's header): what it
      // establishes, and where its sources are, its own to check. rolled: counts the dice its lines settle.
      // owing: given its checks, to be made later (OwedChecks); else they are made here.
      declared?: readonly string[]; rolled?: { n: number }; owing?: Owing }): CampaignInstance {
    const situation = typeof situationSource === 'string'
      ? ModuleParser.parseWithin(at.vocabulary, situationSource) : situationSource;
    const rules = typeof rulesSource === 'string' ? ModuleParser.parseWithin(at.vocabulary, rulesSource) : rulesSource;
    const module = this.joined(situation, rules, manifest), catalog = ItemCatalog.among(at.kinds, module.catalog);
    Spatial.addEscorts(module); Spatial.addSearches(module);
    Spatial.placeFacts(module); Cast.itemKinds(module, catalog); Cast.professions(module, situation.people ?? [],
      catalog);
    this.talkers(module, manifest.imports ?? [], catalog); this.unheld(module); this.present(module, situation);
    PutQuestions.lower(module);
    const { cast, conflicts, company, people } = this.people(catalog, module, situation.people ?? [], manifest);
    const seen = (situation.people ?? []).filter(p => p.seen);
    if (seen.length) { module.seen = Object.fromEntries(seen.map(p => [p.id, p.seen!])); }
    delete module.people;
    if (module.initial.some(c => ['memberOf', 'awake', 'gearMelded', 'needsCare', 'sorelyHurt', 'canCast', 'treatable', 'relieves', 'ownedItem', 'wearing', 'canTrain', 'proficient'].includes(c.call.name))) {
      throw new Error('Member state is inferred from the canonical cast; do not initialize it manually');
    }
    this.generatedItems(module, manifest.items ?? {}, catalog);
    ItemTraits.assert(module, catalog);
    this.references(module, cast);
    const order = [...manifest.actors.order, ...(company ? [company.actor] : []), ...people];
    const actors = this.actors(order, module);
    const extensions = this.extensions(module, actors);
    const definition: CampaignDefinition = { actors, ...(conflicts.length ? { conflicts } : {}),
      ...(extensions.length ? { extensions } : {}),
      creatures: structuredClone(cast),
      pressures: manifest.pressure ? [structuredClone(manifest.pressure)] : [],
      outcomes: manifest.outcomes.map(outcome => ({ ...outcome,
        predicate: ModuleParser.predicate(outcome.predicate) })) };
    this.validate(actors, module.entities, module.actions, definition);
    for (const [id, name] of Object.entries(manifest.labels ?? {})) {
      const at = module.entities.findIndex(e => e.id === id);
      if (at < 0 || typeof name !== 'string' || !name.length) { throw new Error('Invalid generated entity label'); }
      module.entities[at] = { ...module.entities[at]!, name };
    }
    // Checked once, with each pressure's measure, outcome and goal a well-formed predicate over it: the whole module,
    // the shared rules' every declaration with it, had been checked again after it was instantiated, which settles
    // only its dice (AX-03; that each install checks the shared rules at all: test/shared-validity).
    const compiler = new ModuleCompiler(RuntimeCapabilities.signatures, false,
      seed => ModuleAssembly.dice(seed, at.rolled), at.vocabulary);
    const instance = compiler.instantiate(module, at.seed, this.predicates(definition), at.owing);
    for (const p of instance.module.pursuits ?? []) {
      const owner = definition.actors.find(a => a.id === p.actor)
        ?? definition.extensions?.find(e => e.actor === p.actor);
      const goals = owner!.goals;
      const goal = goals.find(g => g.id === p.id)!;
      goal.when = p.when; goal.target = p.target;
    }
    // Of the module as it is compiled: what it names of the canon is settled in it after (ModuleCanon.settle).
    const compiled = { ...instance.module };
    (at.owing ?? this.now)(() => { Discovery.validate(compiled, new World(compiled, instance.world),
      at.declared ? [...manifest.imports ?? [], ...at.declared] : manifest.imports); });
    // Its schemas are its actions: the installation names each afresh (ModuleNamespace.action), and nothing between
    // reads them but to check them.
    definition.schemas = instance.module.actions;
    this.readOnly(instance, definition);
    return { ...instance, campaign: definition };
  }
  // A module's dice, each counted where it is asked.
  private static dice(seed: string, rolled?: { n: number }): import('kyr-lang').Dice {
    return rolled ? new CountedDice(new Expressions(seed), rolled) : new Expressions(seed);
  }
  // A situation joined to its ruleset, with its information, discoveries and generated facts and measures.
  private static joined(situation: Module, rules: Module, manifest: AdventureManifest): Module {
    const information = Discovery.describe(manifest.information ?? []);
    if (manifest.discoveries?.some(b => information.entities.some(e => e.id === b.source))) {
      throw new Error('Source configured by both information and legacy discoveries');
    }
    return { ...situation, name: manifest.name && manifest.name !== situation.name ? `${situation.name}: ${manifest.name}` : situation.name,
      kinds: [...rules.kinds, ...situation.kinds], relations: [...rules.relations, ...situation.relations],
      measures: [...rules.measures, ...situation.measures], queries: [...rules.queries, ...situation.queries],
      // A kind of the catalog both name (a recipe's willow bark, and willow bark lying on a bank) is one kind.
      entities: [...rules.entities, ...situation.entities.filter(e => !['itemkind', 'waykind'].includes(e.type)
        || !rules.entities.some(r => r.id === e.id && r.type === e.type && r.name === e.name)),
      ...information.entities],
      actions: [...rules.actions, ...situation.actions],
      pursuits: [...(rules.pursuits ?? []), ...(situation.pursuits ?? [])],
      rules: [...(rules.rules ?? []), ...(situation.rules ?? [])],
      observations: [...(rules.observations ?? []), ...(situation.observations ?? [])],
      objectives: [...(rules.objectives ?? []), ...(situation.objectives ?? [])],
      ...ModuleKinds.merge(rules.catalog, situation.catalog),
      initial: [...rules.initial, ...situation.initial, ...information.initial,
        ...Discovery.lower(manifest.discoveries ?? []),
        ...(manifest.facts ?? []).map(row => ({ kind: 'assert' as const, call: ModuleWriter.call(row.name, ...row.args) })),
        ...manifest.initial.map(row => ({
        kind: 'set' as const, call: ModuleWriter.call(row.name, ...row.args), value: ModuleWriter.number(row.value),
      }))], budget: manifest.pressure ? ModuleWriter.number(manifest.pressure.at) : situation.budget };
  }
  // Who is in the module: the manifest's creatures, the company, and each declared person's group, named as
  // generation cast them; and a controller for each person.
  private static people(catalog: ItemCatalog, module: Module, people: Person[], given: AdventureManifest) {
    const conflicts: string[] = [];
    const manifest = {
      ...given, ...given.casting ? { casting: this.named(given.casting) } : {},
    };
    const groups = people.map(p => Cast.group(
      catalog, p, manifest.casting?.[p.id] as Record<string, unknown> | undefined, conflicts,
    ));
    const company = Cast.company(module);
    const actors = people.map((p, i) => {
      const called = Cast.called(catalog, p, manifest.casting?.[p.id] as Record<string, unknown> | undefined);
      return { id: p.id, members: groups[i]!.map(m => m.id), ...called ? { called } : {},
        horizon: p.horizon ?? 4, actions: p.actions, goals: [] };
    });
    // Each person's place among the entities, found once (OR-5320).
    const places = new Map<string, number>();
    module.entities.forEach((e, i) => { if (!places.has(e.id)) { places.set(e.id, i); } });
    for (const p of people) {
      const name = manifest.casting?.[p.id]?.name;
      // Named in a copy of its entity: the module's own entities are shared with the module kept (AX-04).
      const at = places.get(p.id) ?? -1;
      if (name) { module.entities[at] = { ...module.entities[at]!, name: p.role ? `${name}, ${p.role}` : name }; }
    }
    if (company && manifest.actors.order.some(a => a.player)) { throw new Error('Declare the company once: in the module or the party table'); }
    if (Object.keys(manifest.casting ?? {}).some(id => !people.some(p => p.id === id))) {
      throw new Error('Generated casting names an undeclared Person');
    }
    return { cast: [...manifest.creatures, ...(company?.creatures ?? []), ...groups.flat()], conflicts, company,
      people: actors };
  }
  // Two of one story drawn the same name (a sick child's mother and her elder sister, both Hadarai: play 9) are told
  // apart as a family tells them: the later is the younger.
  static named<T extends Record<string, { name?: unknown } | undefined>>(casting: T): T {
    const seen = new Set<string>(), out = { ...casting } as Record<string, { name?: unknown } | undefined>;
    for (const [id, cast] of Object.entries(casting)) {
      const name = typeof cast?.name === 'string' ? cast.name : undefined;
      if (name && seen.has(name)) { out[id] = { ...cast, name: `${name} the younger` }; }
      if (name) { seen.add(name); }
    }
    return out as T;
  }
  // Nothing a module does may write what the campaign projects or keeps: creatures' facts, the clock, records and
  // pressures; and every pressure is one of its entities (each a well-formed predicate over it: see `predicates`).
  private static readOnly(instance: Instance, definition: CampaignDefinition) {
    // Each said with what writes it (Quittance's friction 2: "which statement?").
    const writes = [...new Set(instance.module.actions.flatMap(a => WorldMade.written([...a.success, ...a.failure])
      .filter(c => EngineOwned.actions.has(c.call.name)).map(c => `${a.schema ?? a.id} writes ${c.call.name}`)))];
    if (writes.length) {
      throw new Error(`Creature projections and campaign clock/pressure records are read-only: ${writes.join('; ')}`);
    }
    const capable = (instance.module.rules ?? []).filter(r => r.effects.some(c => c.call.name === 'capable'))
      .map(r => r.id);
    if (capable.length || instance.module.initial.some(c => c.call.name === 'capable')) {
      throw new Error(`Creature capabilities are read-only projections: ${capable.join(', ') || 'Initially'} sets capable`);
    }
    for (const pressure of definition.pressures) {
      if (!instance.module.entities.some(e => e.id === pressure.id && e.type === 'pressure')) {
        throw new Error('Unknown pressure');
      }
    }
  }
  // Each pressure's measure, outcome and goal: each must be a well-formed predicate over the module, checked with it.
  private static predicates(definition: CampaignDefinition): Predicate[] {
    return [...definition.pressures.map(pressure => ({ kind: 'compare' as const,
      operator: '>=' as const, left: pressure.measure, right: ModuleWriter.number(0) })),
    ...definition.outcomes.map(o => o.predicate), ...definition.actors.flatMap(a =>
      a.goals.flatMap(g => [g.when, g.target, ...(g.urgent ? [g.urgent.when] : [])]))];
  }
  // Controllers for the manifest's actors, the company and declared people, with their goals and pursuits.
  private static actors(order: AdventureManifest['actors']['order'], module: Module): CampaignActor[] {
    // Each its own, its acts too, which are added to below: a company's had been the kept module's (AX-04).
    const actors: CampaignActor[] = order.map(actor => ({ ...actor, actions: [...actor.actions],
      goals: actor.goals.map(goal => ({ id: goal.id, priority: goal.priority, when: ModuleParser.predicate(goal.when),
        target: ModuleParser.predicate(goal.target), ...(goal.urgent ? {
          urgent: { ...goal.urgent, when: ModuleParser.predicate(goal.urgent.when) },
        } : {}) })),
    }));
    for (const actor of actors) {
      if (actor.actions.includes('*')) {
        if (actor.player) { actor.allActions = true; }
        actor.actions = module.actions
          .filter(a => actor.player || (!a.resolve && Transitions.takes(a).watches === 1 && !a.speaker)).map(a => a.id);
      }
    }
    for (const actor of actors.filter(a => a.player)) {
      actor.actions.push(...module.actions.filter(a => a.speaker && !actor.actions.includes(a.id)).map(a => a.id));
    }
    if (module.kinds.includes('member')) {
      for (const actor of actors) {
        for (const member of actor.members) {
          module.initial.push({ kind: 'assert', call: ModuleWriter.call('memberOf', `member_${member}`, actor.id) });
        }
      }
    }
    for (const p of (module.pursuits ?? []).filter(p => actors.some(a => a.id === p.actor))) {
      const actor = actors.find(a => a.id === p.actor)!;
      if (actor.goals.some(g => g.id === p.id)) { throw new Error(`Invalid pursuit controller ${p.actor}`); }
      actor.goals.push({ id: p.id, priority: p.priority, when: p.when, target: p.target });
      actor.actions.push(...(p.using ?? []).filter(id => !actor.actions.includes(id)));
      actor.horizon = Math.max(actor.horizon, p.planning ?? 0);
    }
    return actors;
  }
  // A pursuit for someone this module does not declare (an imported person) extends that person when the module is
  // installed: they take up the goal and may use the actions it names.
  private static extensions(module: Module, actors: CampaignActor[]): NonNullable<CampaignDefinition['extensions']> {
    const out: NonNullable<CampaignDefinition['extensions']> = [];
    for (const p of (module.pursuits ?? []).filter(p => !actors.some(a => a.id === p.actor))) {
      if (!module.entities.some(e => e.id === p.actor && e.type === 'group')) {
        throw new Error(`Invalid pursuit controller ${p.actor}`);
      }
      let extension = out.find(e => e.actor === p.actor);
      if (!extension) { extension = { actor: p.actor, goals: [], actions: [] }; out.push(extension); }
      extension.goals.push({ id: p.id, priority: p.priority, when: p.when, target: p.target });
      extension.actions.push(...(p.using ?? []).filter(id => !extension.actions.includes(id)));
      if (p.planning) { extension.horizon = Math.max(extension.horizon ?? 0, p.planning); }
    }
    return out;
  }
  private static generatedItems(module: Module, items: Record<string, string>, catalog: ItemCatalog) {
    for (const [id, kind] of Object.entries(items)) {
      const entity = module.entities.find(e => e.id === id && e.type === 'item');
      const definition = catalog.get(kind);
      if (!entity || !module.entities.some(e => e.id === kind && e.type === 'itemkind')
        || module.initial.some(c => c.call.name === 'itemKind' && c.call.args[0] === id)) {
        throw new Error(`Generated item ${id} needs a declared item, kind and no duplicate authored binding`);
      }
      entity.name = definition.name;
      module.initial.push({ kind: 'assert', call: ModuleWriter.call('itemKind', id, kind) });
    }
  }
  // Who can be talked to: a person of an ancestry (not a beast of a species), and anyone with something to be asked
  // (a Topic), not anyone an action is spoken by (Fair Weather's friction 14). Someone a module borrows from another
  // (an imported innkeeper) is said to talk by the module that has them.
  private static talkers(module: Module, imported: string[], catalog: ItemCatalog) {
    if (!module.relations.some(r => r.name === 'talks')) { return; }
    const ids = new Set([...(module.people ?? []).filter(p => !p.creature && !(p.raceId && catalog.isBody(p.raceId)))
      .map(p => p.id), ...module.actions.flatMap(a => a.topic && a.speaker && !imported.includes(a.speaker)
      ? [a.speaker] : [])]);
    for (const id of ids) { module.initial.push({ kind: 'assert', call: ModuleWriter.call('talks', id) }); }
  }
  // A particular thing to be had by an action (a pledge redeemed, a parcel handed over) cannot be had while anyone
  // holds it: the Third Night's pledges, picked up off the pawnbroker's floor, then paid for, threw "Item already
  // owned" out of the paying (its friction 9, TTN-09). The action is simply not offered.
  private static unheld(module: Module) {
    if (!module.relations.some(r => r.name === 'ownedItem')) { return; }
    // Each an action of the composed module's own: the one read is the compiled module's, shared with every load of it
    // (a second load had asked it twice: test/play-session).
    module.actions = module.actions.map(action => {
      const item = ['acquire', 'purchase'].includes(action.resolve?.name ?? '') ? action.resolve!.args[0]! : undefined;
      if (!item || action.parameters?.some(p => p.name === item)) { return action; }
      return { ...action, requires: { kind: 'and', left: action.requires,
        right: { kind: 'not', value: ModuleWriter.call('ownedItem', item, '?holder') } } };
    });
  }
  // An ending is of a module the company has come into, one of whose places (its own, or one it names) it has stood
  // in: a company that never left Wending Cross was ended by Pentrice's verdict, from a city it had never entered
  // (Gosse's Company's friction, GOS-06), and every ending there had been guarded by hand.
  private static present(module: Module, situation: Module) {
    const places = situation.entities.filter(e => e.type === 'place').map(e => e.id);
    const endings = (module.rules ?? []).filter(r => r.effects.some(c => c.kind === 'assert' && c.call.name === 'reached'));
    if (!places.length || !endings.length || !module.relations.some(r => r.name === 'company')) { return; }
    const came = ModuleWriter.call('companyCameHere'), call = ModuleWriter.call;
    module.relations.push({ name: came.name, types: [], exclusive: false },
      { name: 'placeHere', types: ['place'], exclusive: false });
    module.initial.push(...places.map(p => ({ kind: 'assert' as const, call: call('placeHere', p) })));
    const among: Predicate = { kind: 'and', left: call('company', '?c'),
      right: { kind: 'and', left: call('at', '?c', '?p'), right: call('placeHere', '?p') } };
    const latch: PresenceRule = { id: 'company_came_here', presence: true,
      when: { kind: 'and', left: { kind: 'not', value: came }, right: among }, effects: [{ kind: 'assert', call: came }] };
    module.rules!.unshift(latch);
    // Each a rule of the composed module's own: the rule read is the compiled module's, kept and shared with every
    // load of it, and guarded where it lay, a second load (the browser's beside the files', test/play-session) had
    // guarded it again (companyCameHere twice).
    const guarded = new Set(endings);
    module.rules = module.rules!.map(r => !guarded.has(r) ? r : { ...r, when: r.when.kind === 'and'
      ? { ...r.when, left: { kind: 'and', left: r.when.left, right: came } } : { kind: 'and', left: r.when, right: came } });
  }
  private static references(module: Module, cast: SituationManifest['creatures']) {
    // An author's own place or thing keeps its name where a spell has the same one (a flood refuge, a painted screen):
    // the spell is then not one a companion is treated with there, as it is not declared below.
    if (module.relations.some(r => r.name === 'fieldUsable')) {
      const named = new Set(module.entities.filter(e => e.type !== 'ability').map(e => e.id));
      for (const ability of SpellModes.field(Content.abilities).filter(a => FieldUse.safe(a.id) && !named.has(a.id))) {
        module.initial.push({ kind: 'assert', call: ModuleWriter.call('fieldUsable', ability.id) });
        if (ability.effects[0]?.target === 'self' && module.relations.some(r => r.name === 'personalSpell')) {
          module.initial.push({ kind: 'assert', call: ModuleWriter.call('personalSpell', ability.id) });
        }
      }
    }
    if (module.relations.some(r => r.name === 'looses')) { module.initial.push(...Exposure.looses(module)); }
    if (module.kinds.includes('member')) {
      for (const creature of cast) {
        module.entities.push({ id: `member_${creature.id}`, creatureId: creature.id,
          name: creature.context.name ?? creature.id, type: 'member' });
      }
    }
    // Each feat and ability not declared already, by the ids declared (each had been looked for among every entity
    // of the joined module, some 0.1 s of an s0 start).
    const declared = new Set(module.entities.map(e => e.id));
    if (module.kinds.includes('feat')) {
      for (const [id, t] of Object.entries(Traits.table()).filter(([, t]) => t.category === 'feat')) {
        ModuleAssembly.declare(module, declared, { id, type: 'feat', name: t.name });
      }
    }
    // Each perk (data/rules/perks.mercy), where the module takes them up (OR-6093); those a rule goes by are declared
    // with the rules (core.kyr).
    if (module.relations.some(r => r.name === 'perkOpen')) {
      for (const [id, t] of Object.entries(Traits.table()).filter(([, t]) => t.category === 'perk')) {
        ModuleAssembly.declare(module, declared, { id, type: 'perk', name: t.name });
      }
    }
    if (module.kinds.includes('ability')) {
      const fields = module.measures.some(m => m.name === 'spellMinutes');
      const occupied = new Set(module.entities.filter(e => e.type !== 'ability').map(e => e.id));
      for (const a of SpellModes.field(Content.abilities)) {
        ModuleAssembly.declare(module, declared, { id: a.id, type: 'ability', name: SpellModes.label(a) });
        if (fields && a.spell?.field && !occupied.has(a.id)) {
          FieldSpells.target(a.spell.field);
          module.initial.push({ kind: 'assert', call: ModuleWriter.call(a.spell.field.delivery, a.id) });
        }
      }
    }
  }
  private static declare(module: Module, declared: Set<string>, e: Module['entities'][number]) {
    if (!declared.has(e.id)) { declared.add(e.id); module.entities.push(e); }
  }
  private static validate(actors: CampaignActor[], entities: { id: string; type: string }[],
    schemas: Operator[], definition: CampaignDefinition) {
    // Its module seen through is kept beside its outcomes by the module's id (`<module>.resolved`): the review's A22.
    if (definition.outcomes.some(o => o.id === 'resolved')) {
      throw new Error('An outcome may not be called resolved: a module is resolved when it is seen through');
    }
    const ids = definition.creatures.map(c => c.id), members = actors.flatMap(a => a.members);
    const cast = new Set(ids), membered = new Set(members), groups = new Set(entities.filter(e => e.type === 'group')
      .map(e => e.id)), acts = new Set(schemas.map(s => s.id)), resolved = new Set(schemas.filter(s => s.resolve)
      .map(s => s.id));
    if (cast.size !== ids.length || membered.size !== members.length
      || new Set(actors.map(a => a.id)).size !== actors.length || actors.filter(a => a.player).length > 1
      || members.some(id => !cast.has(id)) || ids.some(id => !membered.has(id))) {
      throw new Error('Invalid campaign actor membership');
    }
    for (const actor of actors) {
      if (!actor.members.length || !groups.has(actor.id)
        || !Number.isSafeInteger(actor.horizon) || actor.horizon < 1
        || actor.actions.some(name => !acts.has(name))
        || actor.goals.some(g => !Number.isFinite(g.priority) || (g.urgent && !Number.isFinite(g.urgent.priority)))) {
        throw new Error(`Invalid controller ${actor.id}`);
      }
      if (!actor.player && actor.actions.some(id => resolved.has(id))) {
        throw new Error('NPC controllers cannot use actions with combat or other resolution');
      }
    }
    for (const pressure of definition.pressures) {
      if (!Number.isSafeInteger(pressure.at) || pressure.at < 1
        || !Number.isSafeInteger(pressure.required) || pressure.required < 1) {
        throw new Error('Invalid pressure');
      }
    }

  }
}
