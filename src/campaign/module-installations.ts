import { Costs } from '../costs';
import { RoleRequirements } from './role-requirements';
import { Spatial, type Change, type Instance, type Module, World, type Brought, type WorldState } from 'kyr-lang';
import type { ModuleDraft } from './module-namespace';
import type { CampaignDefinition, CampaignInstance } from './definition';
import { CreatureStore } from '../creature-store';
import type { ItemCatalog } from '../item-catalog';
import { Membership } from './membership';
import { CreatureFacts } from './creature-facts';
import { Content } from '../content';
import { InstalledInstance } from './installed-instance';
import type { Creature } from '../creature';
import { VenturingSurveys } from './venturing-surveys';
import { ModuleExtension } from './module-extension';
import { CompanyChoices } from './company-choices';
import { EngineDeclarations } from './engine-declarations';
import type { CreatureGenerationContext } from '../content';
import { JoinedCheck } from './joined-check';
import { JoinedDeclarations, type Declared } from './joined-declarations';
import { RuleWakes } from './rule-wakes';
import { OwnInstallation, type HeldInstallation } from './own-installation';
import { Installed } from '../ports/installed';

export class ModuleInstallations {
  // The people a new installation brings, made and placed in the store, the gold the world gives them taken in, and
  // every goal they pursue checked against the joined world before it is accepted. Their facts (and everyone's, after
  // any have joined the company or left it: see Membership) are the campaign's to project, once, through its own
  // projection, when it next asks (Campaign.install): a world assembled from forty modules had projected each one's
  // newcomers as it came in, then everyone twice over at the end (0.5 s of a new life's start).
  // part: a part joined among its host's own (ModuleExtension), its creatures where its campaign keeps them.
  // prior: the campaign it joins, whose goals and outcomes were checked as they came: only what is new is (OR-1363: a
  // world's every goal and outcome had been checked again at each of its forty installs).
  // Each timed as an install's part (Costs: populate, prepare), for the kept-country start's stages (OR-7850).
  static populate(...a: Parameters<typeof ModuleInstallations.populated>) {
    return Costs.time('populate', () => this.populated(...a));
  }
  static prepare(...a: Parameters<typeof ModuleInstallations.prepared>) {
    return Costs.time('prepare', () => this.prepared(...a));
  }
  static populated(next: InstalledInstance, creatures: CreatureStore,
    current: Parameters<typeof Membership.live>[1], { part = false, prior, draft }: { part?: boolean;
      prior?: CampaignDefinition; draft?: ModuleDraft } = {}) {
    const had = new Set(Object.keys(current.inhabitants)), held = new Set(creatures.live.map(c => c.id));
    const actors = next.campaign!.actors.filter(a => !had.has(a.id));
    const added = next.campaign!.creatures.filter(c => !held.has(c.id));
    const catalog = CreatureStore.catalogOf(next.module.catalog);
    const store = creatures.with(catalog, added.map(entry => this.creature(catalog, entry)),
      part ? next.campaign!.creatures.map(c => c.id) : undefined);
    const world = next.live;
    // And, for the whole of a head (ModuleExtension), the head's people whose purse the whole's own first facts give
    // (an Initially the head did not hold): taken in as a newcomer's is.
    const whole = draft?.whole ? ModuleExtension.purses(draft) : undefined;
    const purses = whole ? next.campaign!.actors.filter(a => had.has(a.id) && whole.has(a.id)) : [];
    CreatureFacts.initialize(world, [...actors, ...purses], store);
    const outcomes = new Set(prior?.outcomes ?? []), goals = new Set(prior?.actors.flatMap(a => a.goals) ?? []);
    for (const o of next.campaign!.outcomes) { if (!outcomes.has(o)) { world.test(o.predicate); } }
    for (const actor of next.campaign!.actors) {
      for (const goal of actor.goals.filter(g => !goals.has(g))) {
        world.test(goal.when); world.test(goal.target);
        if (goal.urgent) { world.test(goal.urgent.when); }
      }
    }
    return { actors, store, world };
  }
  // A creature a campaign's definition declares, made from its own seed (or, with none, the campaign's), with its gold.
  static creature(catalog: ItemCatalog, entry: CampaignDefinition['creatures'][number], content?: Content): Creature {
    const maker = entry.seed ? new Content(entry.seed) : content ?? new Content(entry.seed!);
    const creature = maker.createCreature(catalog, entry.id, entry.context, entry.seed ? 'self' : entry.id);
    creature.state.gold += entry.gold;
    return creature;
  }
  // What the engine declares of a draft (EngineDeclarations), among its campaign's kinds, and the company chosen
  // written into the one that declares it (CompanyChoices).
  static declared(draft: ModuleDraft, kinds: Module['catalog'], at: { party?: CreatureGenerationContext[];
    canonless: boolean }) {
    if (draft.heads) { return; }
    const catalog = CreatureStore.catalogAmong(kinds, draft.instance.module.catalog);
    if (at.party && draft.instance.campaign!.actors.some(a => a.player)) {
      CompanyChoices.apply(draft, at.party, at.canonless, catalog);
    }
    EngineDeclarations.declare(draft, catalog);
  }
  // What a draft brings of its own to the module it joins, the rules and acts it shares with it left out, and no more
  // than its readers ask (LineKept, NeedsKept), for it is held as long as the line goes on: not the words it was
  // written in, and of its things only the ways it takes from the world. A part, the whole of a head or a place set on
  // a chart changes what was declared already: nothing is said of it.
  private static brought(was: Module, now: Module, draft: ModuleDraft): Brought | undefined {
    if (draft.part || draft.whole || draft.heads || draft.anchor) { return undefined; }
    const { id, name, description, goal, budget, initial, observations, entities } = draft.instance.module;
    const imports = new Set(draft.imports), own: Module = { id, name, description, goal, budget, initial, kinds: [],
      entities: entities.filter(e => e.type === 'passage' && imports.has(e.id)), relations: [], measures: [], queries: [],
      ...observations ? { observations } : {}, rules: now.rules?.slice(was.rules?.length ?? 0) ?? [],
      actions: now.actions.slice(was.actions.length) };
    const words = (['relations', 'measures', 'queries'] as const).some(list =>
      now[list].slice(was[list].length).some(s => !s.name.includes('__')));
    return { own, imports, words };
  }
  // checked: whether to check the joined module now. A campaign assembled from many modules at once checks the whole
  // once, when the last is in (see Campaign.assemble), not again after each.
  // The joined module checked: its declarations, and what can be discovered in its world; joined to one checked
  // already, what joined it since (see JoinedCheck).
  static check(module: Instance['module'], world: World) {
    JoinedCheck.check(module, world, JoinedDeclarations.index(module));
  }
  // What is not checked as it joins (a story staged on the way: AwaitedStagings) is asked at once, all the same,
  // whether each of its places may be within what it was given: else the fault was told when the next thing joined,
  // and of another module (OR-13876: a house, a site, staged in a wood, a site too).
  private static contained(module: Instance['module'], incoming: Instance['module']) {
    Spatial.validate(module, incoming.entities, JoinedDeclarations.index(module));
  }
  // Who and what came into a world by an act, as itself (CommittedWorld): checked in the whole it came into, whose
  // lists' index is carried to it.
  static introduced(was: Module, world: World, came: readonly Module['entities'][number][]) {
    const { module } = world;
    JoinedDeclarations.grown(was, module);
    JoinedCheck.introduced(was, world, came, JoinedDeclarations.index(module));
  }
  // The rules a country is composed within (Composing), as a campaign holds its own: those it is begun under, with the
  // callings its modules declare laid over (OwnInstallation).
  static held(): HeldInstallation { return OwnInstallation.hold(Installed.current()); }
  static within<T>(held: HeldInstallation, kinds: Module['catalog'][], run: () => T): T {
    return Installed.within(OwnInstallation.of(held.base, ...kinds), run);
  }
  static during<T>(held: HeldInstallation, kinds: Module['catalog'], run: () => Promise<T>): Promise<T> {
    return Installed.during(OwnInstallation.held(held, kinds), run);
  }
  // An installation declared with those before it, as a country is composed (Composing), in no world.
  static declares(was: Parameters<typeof JoinedDeclarations.of>[0], draft: ModuleDraft): Declared {
    return Costs.time('prepare', () => JoinedDeclarations.of(was, draft, 0));
  }
  // An installation joined to what is there: declared with it (JoinedDeclarations), and come into its world (enter).
  // base.live: the world the installation joins, as it is (given, it is not built again from every fact).
  static prepared(base: (CampaignInstance & { live?: World }) | undefined, draft: ModuleDraft, elapsed: number,
    checked = true): InstalledInstance {
    return this.enter(JoinedDeclarations.of(base, draft, elapsed), draft, { live: base?.live, world: base?.world },
      checked);
  }
  // What is declared come into a world: the world given it, its first changes made there, whoever its roles are bound
  // to asked whether they fit, and the whole checked, or what is new of it alone.
  // surveyed: the surveys that came of it as it was composed (Composing), where it was; else asked of the world as it
  // is.
  static enter({ module, definition, budget, surveyed }: Declared & { surveyed?: readonly Change[] },
    draft: ModuleDraft,
    at: { live?: World | undefined; world?: WorldState | undefined }, checked = true): InstalledInstance {
    const incoming = draft.instance.module;
    const joining = at.live ? at.live.withModule(module) : new World(module, at.world);
    if (at.live) { RuleWakes.joined(at.live.module, module, this.brought(at.live.module, module, draft)); }
    RoleRequirements.validate(draft.roles ?? [], module, joining, id => JoinedDeclarations.entity(module, id));
    if (!module.entities.some(e => e.id === 'gold' && e.type === 'good')
      || !module.entities.some(e => e.id === 'clock' && e.type === 'clock')) {
      throw new Error('Campaign rules require shared gold and clock entities');
    }
    const begun = joining.apply(incoming.initial, true);
    const installed = !surveyed ? VenturingSurveys.add(module, begun)
      : surveyed.length ? begun.apply([...surveyed]) : begun;
    if (checked) { this.check(module, installed); } else { this.contained(module, incoming); }
    return new InstalledInstance(module, installed, definition, budget);
  }
}
