import { RandomStreams } from '../rules/random-streams'; import { Installed, type InstalledDomain } from '../ports/installed';
import { KeptFacts } from './kept-facts'; import { SharedStrings } from './shared-strings'; import { SavedDeclarations } from './saved-declarations'; import { CampaignAssembly } from './campaign-assembly';
import { FieldUse } from './field-use'; import { PlaneLaws } from './plane-laws';
import { type Operator, KeptReading, ModuleCompiler, WorldReads, ModuleWriter, Endings, type Module, World,
  type VocabularyContext } from 'kyr-lang'; import { Operators } from './operators'; import { Shelter } from './shelter';
import { FieldResolver } from './field-resolver'; import { Costs } from '../costs';
import { HeadDrafts } from './head-drafts'; import type { Step } from './composing'; import type { InstalledInstance } from './installed-instance'; import type { BundleRequest } from './module-bundle'; import type { BundleSource } from './bundle-source';
import { ModuleInstallations } from './module-installations'; import { CanonInstall } from './canon-install';
import { CreatureFacts } from './creature-facts'; import { Progression } from './progression';
import type { InstalledModule, CampaignActor, CampaignDefinition, CampaignInstance } from './definition';
import { CreatureStore } from '../creature-store'; import { HeldConditions } from './held-conditions';
import { Projection } from './projection'; import { CampaignGrounding } from './campaign-grounding';
import type { Creature } from '../creature'; import { Membership, type LiveCache } from './membership';
import { CampaignPlan } from './campaign-plan'; import { CompanyCommand } from './company-command';
import { Battle } from '../arena';
import { LoadCache, type Assembly } from './load-cache'; import { CombatProjection } from '../combat-projection';
import { Content, type CreatureGenerationContext } from '../content';
import type { CombatEvent, Fighter } from '../model'; import { CommittedWorld } from './committed-world';
import { CompanyMirror } from './company-mirror'; import { Beside } from './beside'; import { type Done, HandedOn } from './handed-on';
import { RuntimeCapabilities } from './runtime-capabilities';
import { Spoils } from './spoils'; import { CampaignTick } from './campaign-tick'; import { Mercy } from './mercy';
import type { Everyone } from './campaign-types'; import type { WatchHost } from './watch-loop'; import { Encounters, type Encounter } from './encounters';
import { Interruption } from './interruption'; import { HostTransitions } from './host-transitions';
import { SpellActs } from '../record/spell-act'; import { Journey } from './journey'; import type { ItemCatalog } from '../item-catalog';
import { Engagement } from './engagement'; import { CommandResult } from './command-result'; import { CommandStages } from './command-stages'; import { Fought } from './fought'; import { CommandRecord } from './command-record'; import { CommandRefused } from './command-refused'; import { OwnInstallation } from './own-installation'; import { JoinOrder } from './join-order'; import { AwaitedStagings } from './awaited-stagings'; import { EventDelta, type Changing } from '../record/event-delta';

export type { ModuleStatus, CampaignState, CampaignSave } from './campaign-types'; import type { CampaignState, CampaignSave, Dated, Restored } from './campaign-types'; import type { CampaignEvent } from '../record/command-event';
import { Comers } from './comers'; import { Crossing, type ExecutionContext } from './crossing'; import { KeptShape } from '../kept/kept-shape';
import { OwedChecks } from './owed-checks'; import { SavedSchemas } from './saved-schemas'; import { JoinedCheck } from './joined-check'; import { LifeLost } from './life-lost'; import { CampaignCopies } from './campaign-copies';
export class Campaign implements WatchHost {
  private inputs?: SavedDeclarations;
  // Its kinds of thing, the catalog's and its modules' own (see ItemCatalog), held by its creatures' store.
  get module(): Module { return this.committed.module; } get catalog(): ItemCatalog { return this.creatures.catalog; }
  private current: Omit<CampaignState, 'party' | 'creatures'>;
  private creatures: CreatureStore; private record = new CommandRecord(this); private encounter = 0;
  // A check made to come out so, for a test (see Checks.make; Journey.roll).
  forced?: 'pass' | 'fail'; private definition?: CampaignDefinition;
  // The country this life came into, as it is kept for other lives, nobody of this one in it (CountryCache): none, for
  // a campaign made whole, taken up from a save, or copied.
  cameInto?: Campaign;
  // Its checks put off to be made after its first frame, while any are (OwedChecks).
  owed?: OwedChecks;
  // command: the command a session has open here, from resolved to committed (what came of it drawn, told, its step
  // kept): no save and no frame is made of it meanwhile (MT-24, command-receipt.md: a save had held the command's world
  // without its step). Set and closed by the session (PlaySession.perform); see closeCommand. fighting: a fight of it
  // waits on the player, whose page is drawn where the fight is (the one frame made mid-command: ScreenModel.build).
  private observations: Record<string, number> = {}; private executing = false; command?: string; fighting = false;
  // The rules it is played under (OR-520), made or restored within them: its modules' callings laid over (OR-8713).
  private held = OwnInstallation.hold(Installed.current()); vocabulary: VocabularyContext;
  get installation(): InstalledDomain { return OwnInstallation.held(this.held, this.module.catalog); }
  within<T>(run: () => T): T { return Installed.within(this.installation, run); }
  during<T>(run: () => Promise<T>): Promise<T> { return Installed.during(this.installation, run); }
  // A campaign owns its composed instance. Restore copies and validates a save unless ownership is handed over or
  // trusted.
  constructor(seed: string, instance: CampaignInstance, vocabulary: VocabularyContext,
    options: { restored?: Restored; dated?: Dated } = {}) {
    const { restored, dated } = options; this.vocabulary = vocabulary;
    const apart = restored?.facts, saved = restored && (!restored.owned ? structuredClone(restored.save)
      : apart ? KeptFacts.read(restored.save, apart) : SharedStrings.of(restored.save));
    if (saved) {
      // Its own kinds first: the company carries things of them, in a page that may have played nothing yet.
      this.vocabulary.install(saved.module.catalog); this.definition = SavedSchemas.read(saved);
      this.committed = new CommittedWorld((this.inputs = new SavedDeclarations()).read(saved.module), apart ? 'once' : true);
      this.creatures = CreatureStore.fromKinds(saved.module.catalog, saved.creatures, saved.looseItems);
      this.current = saved.state; this.record = new CommandRecord(this, saved.events); this.encounter = saved.encounter;
      this.observations = saved.observations;
      // A save from before demand grounding holds grounded actions; its schemas are in the definition.
      if (saved.actionFormat !== 'schemas' && this.definition?.schemas) {
        this.module.actions = this.definition.schemas;
      }
      if (!restored.trusted) { new ModuleCompiler(RuntimeCapabilities.signatures, true).validate(this.module); }
      // One this engine kept whole (settled) holds its facts as this engine projects them: it kept them before it was
      // saved, and its projection stands where they are (Projection.settled).
      const facts = this.definition && Projection.restored(this.world, this.live, this.creatures, restored);
      if (facts instanceof Projection) { this.projection = facts; } else if (facts === 'stale') { this.refresh(); }
      // A game kept by an earlier build may carry its fights' weariness on whoever fought them (HeldConditions).
      if (!restored.trusted && HeldConditions.release(this.creatures)) { this.refresh(); }
      // Where what it holds back joins, as it was kept (JoinOrder).
      if (saved.joins) { this.joins = JoinOrder.restored(saved.joins, JoinOrder.joined(this)); } return;
    }
    if (!instance.campaign) { throw new Error('A campaign is a composition of installed modules'); }
    this.definition = instance.campaign; const content = new Content(`${seed}:campaign`);
    this.committed = new CommittedWorld(instance.module);
    this.creatures = CreatureStore.fromKinds(instance.module.catalog);
    for (const c of this.definition.creatures) {
      this.creatures.insert(ModuleInstallations.creature(this.catalog, c, content)); }
    // A country made ahead has no company until its part is installed (ModuleExtension, OR-4544): none plays it yet.
    const player = this.definition.actors.find(a => a.player);
    const inhabitants = Object.fromEntries(this.definition.actors.map(a => [a.id, [...a.members]]));
    this.current = { seed, world: this.committed.begin(instance), partyIds: [...player?.members ?? []], inhabitants,
      elapsed: 0, deadline: instance.budget, outcome: 'active', ...Object.fromEntries(Object.entries(dated ?? {}).filter(([, v]) => v)) };
    // The clock reads the hour from the start: how long until dark, until first light, until the day turns.
    this.commit(this.world.apply(CampaignTick.clock(this.world, this.current)));
    CreatureFacts.initialize(this.world, this.definition.actors, this.creatures);
    this.refresh(); CampaignTick.settle(this); this.observe(); this.updateOutcome();
  }
  // Loading is deterministic in (source, path, seed, party), so later loads fork the first, with its own kinds.
  private static loads = new LoadCache<Campaign>();
  // Who for, as a list, or with what is told as each module is taken in (step: the page's progress while it waits; it
  // may throw to give the load up, a start made ready for choices since changed: EngineStarts).
  static load(...a: Parameters<typeof Campaign.loaded>) { return Costs.timed('campaign', () => this.loaded(...a)); }
  static loaded(path: string, seed: string, source: BundleSource, party?: CreatureGenerationContext[] | Assembly) {
    const at: Assembly = Array.isArray(party) ? { party } : party ?? {};
    // A start into a country its player's starts keep is that start's alone (once: see LoadCache).
    return this.loads.take(source, { key: JSON.stringify([path, seed, at.party, Installed.current().id, at.lazy,
      !!at.owes]),
      installation: Installed.current().id, once: !!at.countries }, () => CampaignAssembly.assemble({ path, seed,
        source, at: { ...at, party: at.party && structuredClone(at.party) }, vocabulary: Content.vocabulary() }),
      (l, kept) => kept ? l.within(() => l.fork()) : l);
  }
  // Compiled records and the immutable world are shared; arrays, mutable state and the campaign's context are copied.
  // The projection is forked so a copy does not rebuild every actor's unchanged facts (OR-91).
  private fork(): Campaign {
    this.keepFacts();
    const copy = Object.create(Campaign.prototype) as Campaign, arrays = CampaignCopies.arrays, world = this.world;
    const module = JoinedCheck.copied(this.module, arrays(this.module)), current = CampaignCopies.state(this.current);
    const creatures = new CreatureStore(this.catalog, this.creatures.snapshot, this.creatures.loose.snapshot);
    const committed = new CommittedWorld(module);
    const projection = this.projection.forked(world, this.creatures,
      { world: committed.share(current, world), store: creatures });
    Object.assign(copy, {
      definition: this.definition && arrays(this.definition), current, creatures,
      record: this.record.fork(copy), encounter: this.encounter, observations: structuredClone(this.observations),
      executing: false, held: OwnInstallation.hold(this.held.base), committed, grounding: new CampaignGrounding(copy),
      projection, grounds: this.grounds, vocabulary: this.vocabulary.fork(), joins: this.joins.fork(),
      owed: this.owed });
    return copy;
  }

  // checked: the joined whole checked now; everyone: every actor's creature facts projected now (by default, when the
  // whole is checked), else nobody's until the campaign next projects them. Or asked before each long part of that, by
  // whoever installs between frames and would have a press heard there (PendingPlacements.making).
  install(request: BundleRequest, source: BundleSource, checked = true, everyone: Everyone = checked): Promise<void> {
    return Installed.during(this.installation, async () => {
      this.installBoundary(); if (checked) { OwedChecks.made(this); }
      if (!this.definition?.installations) { throw new Error('Install modules into a bundle-based campaign'); }
      await CanonInstall.before(this, request, source); const startedAt = this.current.elapsed;
      const { seed, elapsed, canonless } = this.current, vocabulary = this.vocabulary.fork();
      const draft = await HeadDrafts.load(request, { seed, elapsed: request.begun ?? elapsed,
        installed: this.definition.installations, names: this.definition.names, canonless, owed: this.owed,
        kinds: this.module.catalog, vocabulary, ...request.under ? { host: this.module } : {} }, this.module, source);
      this.vocabulary = vocabulary; this.installBoundary();
      if (this.current.elapsed !== startedAt) { throw new Error('Campaign advanced while loading module; retry installation'); }
      ModuleInstallations.declared(draft, this.module.catalog, { party: request.chosen, canonless: !!canonless });
      const next = ModuleInstallations.prepare({ module: this.module, world: this.current.world, live: this.world,
        budget: this.current.deadline, campaign: this.definition }, draft, request.begun ?? elapsed, checked);
      await this.come(next, { draft, request }, { checked, everyone });
      // What it stages, after it, as a scenario's modules are (StagedSituations).
      for (const r of AwaitedStagings.now(this, draft, source)) { await this.install(r, source, checked, everyone); }
  }); }
  // A step of a country composed before any game (Composing), come into this one as it is begun: what its roles ask is
  // asked here, of the world as it is, and it is refused where they do not hold. What it stages is a step of its own.
  enter(step: Step, source: BundleSource, everyone: Everyone): Promise<void> {
    return Installed.during(this.installation, async () => {
      this.installBoundary(); this.vocabulary = step.vocabulary;
      const next = Costs.time('prepare', () => ModuleInstallations.enter(step, step.draft, { live: this.world }, false));
      await this.come(next, step, { checked: false, everyone }); AwaitedStagings.now(this, step.draft, source);
    });
  }
  private async come(next: InstalledInstance, { draft, request }: Pick<Step, 'draft' | 'request'>,
    { checked, everyone }: { checked: boolean; everyone: Everyone }) {
    const { actors, ...populated } = ModuleInstallations.populate(next, this.creatures, this.current,
      { part: !!draft.part, prior: this.definition, draft }), was = JoinOrder.joined(this);
    // Taken up after the world was assembled, set where the world installed whole holds it (JoinOrder).
    const { definition, world, store } = Costs.time('join', () => (this.joins = this.joins.taking(request.id))
      .place(request.id, was, populated, { ...next, own: draft.instance.module }));
    this.definition = definition; this.creatures = store;
    this.commit(world); this.current.deadline = next.budget;
    // What a command brought in, its result says; not what the world held back and had from its start (begun).
    if (request.begun === undefined) { this.opened?.brought(request.id); }
    for (const actor of actors) { this.current.inhabitants[actor.id] = [...actor.members]; }
    // The company come into a country made without it: who plays it from now (Campaign: a country made ahead).
    if (!this.current.partyIds.length) { this.current.partyIds = [...actors.find(a => a.player)?.members ?? []]; }
    // Everyone's facts projected, by the campaign's own projection (so that what it asks next is only what changed);
    // or, joined unchecked for a game being assembled, nobody's yet: everyone's once the last is in.
    await Campaign.heard(everyone);
    if (everyone) { Costs.time('project', () => this.refresh()); }
    await Campaign.heard(everyone);
    // Settled unless joined unchecked and for its newcomers only, as a game assembled joins all but its last (a start
    // had asked its country's every rule once for each of its 37 installs: 0.6 s; see assemble).
    if (checked || everyone) { Costs.time('rules settled', () => CampaignTick.settle(this)); } this.updateOutcome();
  }
  private static async heard(everyone: Everyone) { if (typeof everyone === 'function') { await everyone(); } }
  private installBoundary() { if (this.executing || this.creatures.hasActiveLeases) { throw new Error('Install only between commands'); } }
  // Read many times a turn (the page's observation reads both), so given as they are, for reading only.
  get installations(): readonly InstalledModule[] { return this.definition?.installations ?? []; }
  get schemas(): Operator[] { return structuredClone(this.definition?.schemas ?? []); }
  get actors(): readonly CampaignActor[] { return this.definition?.actors ?? []; }
  get playerActor(): string | undefined { return this.definition?.actors.find(a => a.player)?.id; }
  get persistent(): boolean { return !!this.definition; } get projected(): string[] { return this.projection.read; }
  // Whether everyone's facts are as this engine projects them now: a save made here may be taken up settled (Restored).
  get settled(): boolean { return !this.definition || this.projection.holds(this.world, this.live, this.creatures); }
  // What the world could not take (the canon, in a world kept from before it: see CanonInstall), said for the lint.
  get conflicts(): readonly string[] { return this.definition?.conflicts ?? []; }
  // The names its world holds, which what is drawn for it later is drawn apart from (see StoryCasts).
  get names(): readonly string[] { return this.definition?.names ?? []; }
  conflict(note: string) { this.definition = { ...this.definition!, conflicts: [...this.conflicts, note] }; }
  // Whether anyone of the company stands, from the live records: read many times a turn (`party` copies each twice);
  // and the one who plays is not dead past raising (LifeLost).
  get running(): boolean {
    const ids = this.current.partyIds, w = this.world;
    return ids.some(id => this.creatures.peek(id).state.hp > 0) && (this.persistent || this.current.outcome === 'active')
      && !Endings.reached(w, this.installations) && !LifeLost.lost(w, this.module.entities, this.creatures, ids[0]);
  }
  // A copy to play on beside this one, between commands: what a save restored would be, without writing the game out
  // and reading it back (a fork: a kept game's round trip had taken a third of a second, its module checked again).
  copy(): Campaign {
    if (this.executing || this.command || this.creatures.hasActiveLeases) { throw new Error('Copy only between campaign commands'); }
    return this.fork(); }
  // A save holds schemas (operators are grounded on demand); a copy, unless written out at once (live: not to be kept).
  save(_compact = false, live = false): CampaignSave { return Costs.time('saved', () => this.saved(live)); }
  private saved(live: boolean): CampaignSave {
    if (this.executing || this.command || this.creatures.hasActiveLeases) { throw new Error('Save only between campaign commands'); }
    this.keepFacts();
    // Written out at once (live), the creatures are given as they are: a copy of every one is what a kept copy needs.
    // Its schemas are its module's actions, written once (SavedSchemas: MT-27).
    const save: CampaignSave = { version: 1, actionFormat: 'schemas', module: (this.inputs ??= new SavedDeclarations())
      .of(this.module), ...SavedSchemas.of(this.definition, this.module), state: this.current,
      ...this.creatures.loose.size ? { looseItems: this.creatures.loose.snapshot } : {},
      creatures: live ? this.creatures.live as Creature[] : this.creatures.snapshot, events: this.record.entries,
      encounter: this.encounter, observations: this.observations, ...JoinOrder.keptOf(this) };
    return live ? save : structuredClone(save);
  }
  static restore(saved: CampaignSave, handed: Omit<Restored, 'save'> = {}): Campaign {
    KeptShape.save(saved);
    return Costs.time('restored', () => Installed.within(OwnInstallation.of(Installed.current(), saved.module.catalog),
      () => new Campaign(saved.state.seed, { module: saved.module, world: saved.state.world,
        budget: saved.state.deadline }, Content.vocabulary(), { restored: { save: saved, ...handed } })));
  }
  get state(): CampaignState {
    this.keepFacts();
    return { ...structuredClone(this.current), party: this.fighters, creatures: this.creatures.snapshot,
      ...(this.definition?.installations
        ? { modules: Progression.statuses(this.installations, this.world, this.observations) } : {}),
      ...(this.definition ? { outcomes: Progression.outcomes(this.world, this.definition),
        developments: Object.entries(this.observations).map(([id, elapsed]) => ({ id, elapsed })) } : {}) };
  }
  // Access exposes mutable state outside World; enclosing world-read computations cannot be kept.
  get readout() { WorldReads.all(); return { ...this.current, creatures: this.creatures.live }; }
  // The clock and who the company is, each read by itself (readout reads everything: OR-8596). None is a world's
  // name: a reading kept by the world's reads that asks one is kept by it too (in its key, or KeptParts' from).
  get elapsed(): number { return this.current.elapsed; } get minutes() { return this.current.minutes; }
  get following() { return this.current.following; } get waits() { return this.current.waits; }
  get setAside(): readonly string[] { return this.current.resume?.aside ?? []; }
  get partyIds(): readonly string[] { return this.current.partyIds; } get creatureStore() { return this.creatures; }
  get readWorld() { return KeptReading.memo.bind(KeptReading, this.world); }
  // The record (and, while a command is under way, the parts of it done, held by its result: CommandRecord.history),
  // the action schemas and the company as it would fight, likewise without copies. Never change them.
  get dreamLessons(): readonly string[] { return this.current.dreamLessons ?? []; }
  learnDream(foe: string) { this.current.dreamLessons = [...new Set([...this.dreamLessons, foe])]; }
  get history() { return this.record.history; } changed(by: Changing) { return EventDelta.of(by); }
  // Play sees a province once its whole joins. Assembly and saves keep every reservation in installations.
  get installed(): string[] { return this.installations.filter(m => !m.head).map(m => m.id); }
  get fighters(): Fighter[] { return this.current.partyIds.map(id => CombatProjection.fighter(this.catalog, this.creatures.get(id), 'fighters')); }
  get events() { return structuredClone(this.history); } get schemaList() { return this.definition?.schemas ?? []; }
  // The result of the command a session has open, until it closes: what comes after the act is held by it, and the
  // session closes it, all of the command in it (CommandResult.close); outside a session, closed as the act ends.
  get result(): CommandResult | undefined { return this.opened; } private opened?: CommandResult;
  private open(r: CommandResult) { if (this.command) { this.opened = r; return r.ended(); } return r.close(); }
  // The world as last committed (see CommittedWorld): its facts are written into the state only when it is read whole.
  private commit(world: World) { this.committed.commit(this.current, world); }
  private committed: CommittedWorld; private keepFacts() { this.committed.keep(this.current); }
  get world(): World { return this.committed.of(this.current); }
  // Actions are grounded on demand against the current module and controllers (see CampaignGrounding).
  private grounding = new CampaignGrounding(this);
  get operators(): Operators { return this.grounding.operators(this.module, this.definition?.actors); }
  operator(id: string): Operator | undefined { return this.operators.get(id); }
  available(): Operator[] { return structuredClone(this.offered()) as Operator[]; }
  // The actions open to the player now, worked out once for this world: to read without copying. Never change them.
  offered(): readonly Operator[] { return this.asked(o => o.offered(this.world, this.player, this.operators)) ?? []; }
  // Those of them of these schemas alone, as offered gives them, the rest not grounded (see CampaignGrounding.some):
  // none while a command is under way or the game is over, as offered gives none.
  offeredOf(schemas: ReadonlySet<string>): readonly Operator[] | undefined {
    return this.asked(o => o.some(this.world, this.player, this.operators, schemas)); }
  private get player() { return this.definition?.actors.find(a => a.player); }
  // Asked of the grounding only while the campaign runs and no command is under way.
  // Never a command that joins more to the company than it has room for (Membership.fits, OR-8095).
  private asked<T>(ask: (g: CampaignGrounding) => T): T | undefined {
    return Membership.fitted(this.running && !this.executing ? Installed.within(this.installation,
      () => ask(this.grounding)) : undefined, this.current);
  }
  plan(moduleId?: string) { return CampaignPlan.plan(this, moduleId); }
  encounterBattle(actionId: string, assault = false): Battle {
    const { seed, participants, options } = this.encounterOf(actionId, assault), you = this.partyIds[0];
    const battle = Battle.encounter(this.creatures, participants, { seed, ...options });
    battle.you = you; battle.offerTime = true; battle.rights = CompanyCommand.of(this);
    return battle;
  }
  encounterOf(actionId: string, assault = false): Encounter {
    const action = this.operator(actionId);
    if (action?.resolve?.name !== 'combat') { throw new Error('Action does not resolve a combat encounter'); }
    const attacker = action.actor && this.definition ? this.live.find(a => a.id === action.actor) : undefined;
    return Encounters.of(this, { group: action.resolve.args[0]!, members: attacker?.members ?? this.current.partyIds,
      seed: this.randomSeed(action, 'combat'), assault });
  }

  // The offered action of that id, if it may be done as it is asked (a way into another hex, only on a journey).
  private action(id: string, via: ExecutionContext): Operator {
    // Its own schema alone grounded, not every action of the world (OR-725).
    const action = structuredClone(this.asked(g => g.one(this.world, this.player, this.operators, id)));
    if (!action) { throw Crossing.withheld(this, id) ?? CommandRefused.of(this, id, 'campaign action'); }
    this.crossing.bound(this, action, via);
    return action;
  }
  execute(id: string, play: (battle: Battle) => void = Campaign.autofight, via: ExecutionContext = {}): CampaignEvent {
    return Installed.within(this.installation, () => Fought.through(this.carried(id, via), play));
  }
  executeAsync(id: string, play: (battle: Battle) => Promise<void>, via: ExecutionContext = {}) {
    return Costs.timed('act', () => Installed.during(this.installation, () => Fought.during(this.carried(id, via), play)));
  }
  // The one account of a command: its own fight, if it is one, handed out to be fought (Fought); the act carried out
  // (CommandStages); each fight that falls on the company after it, the same. One that throws, or whose fight does, is
  // undone whole.
  private *carried(id: string, via: ExecutionContext): Generator<Battle, CampaignEvent, void> {
    const action = this.action(id, via), checkpoint = this.begun = this.checkpoint();
    this.executing = true; let battle: Battle | undefined;
    try {
      if (CompanyMirror.bouts.has(action.resolve?.name ?? '')) {
        battle = CompanyMirror.bout(this, action.resolve!, this.randomSeed(action, action.resolve!.name));
      } else if (action.resolve?.name === 'combat') { battle = this.encounterBattle(id); }
      if (battle) { yield battle; }
      const result = new CommandResult(this.record, CommandStages.carried(this, action, checkpoint, battle));
      let met = 0;
      for (let a = Engagement.assault(this, result); a; a = Engagement.next(this, result, battle, ++met)) {
        const was = this.creatures.held(); yield battle = Engagement.battle(this, a, result, battle);
        const fight = CommandStages.carried(this, a, { ...this.checkpoint(), was }, battle);
        result.fought(Engagement.after(this, result, fight, a)); }
      return this.open(result);
    } catch (error) { this.rollback(battle, checkpoint); throw error; } finally { this.executing = false; }
  }
  // Made when first asked for: a campaign forked or restored is made without its fields (see fork).
  // The grounds' mode this campaign's glances are drawn in, where its start asked one (OR-8435); else the process's.
  private crossed?: Crossing; grounds?: 'production' | 'census' | 'strict'; joins = new JoinOrder();
  get crossing(): Crossing { return this.crossed ??= new Crossing(); }
  // What a command undoes to if it throws, and what its receipt is told against: the world itself and the creature
  // store's records, which are replaced when they change and never changed where they lie, so neither is copied.
  // It holds the module and definition too, so that what came of a command after it (the country beyond it drew,
  // installed) is undone with it (see undo). Its lists of who is in each group shared (Membership.kept).
  private checkpoint() {
    return { creatures: this.creatures.with(this.catalog, []), world: this.world,
      current: Membership.kept({ ...this.current, world: undefined }), definition: this.definition,
      vocabulary: this.vocabulary.fork(), observations: structuredClone(this.observations),
      events: this.record.entries.length, encounter: this.encounter, joins: this.joins.mark(),
      was: undefined as CreatureStore | undefined };
  }
  // The last command undone, with all that came of it: a session whose command failed after the campaign had carried
  // it out (drawing the country beyond) keeps nothing of it (Mission 15's independent audit, F3).
  // Or to a mark taken between commands (mark), after the command since has ended: a host whose frame of it cannot be
  // built takes it back whole (PlaySession.retract), so an act it cannot tell is no act (BRIEF §5C).
  private begun?: ReturnType<Campaign['checkpoint']>;
  undo(to = this.begun) { if (to) { this.rollback(undefined, to); this.begun = undefined; } }
  mark() { if (this.executing || this.command) { throw new Error('Mark only between campaign commands'); } return this.checkpoint(); }
  // The command's world made the campaign's for good, at the session's end, its receipt written (MT-24's third step):
  // until then it is undone whole (undo), after it never.
  closeCommand() { this.command = undefined; this.opened = undefined; this.begun = undefined; this.fighting = false; }
  // A command that throws commits nothing: combat damage taken before the error is discarded with it.
  private rollback(battle: Battle | undefined, checkpoint: ReturnType<Campaign['checkpoint']>) {
    battle?.close();
    this.vocabulary = checkpoint.vocabulary; this.joins = checkpoint.joins;
    this.definition = checkpoint.definition;
    this.creatures = checkpoint.creatures; this.current = { ...checkpoint.current, world: this.current.world };
    this.observations = checkpoint.observations; this.record.back(checkpoint.events);
    this.encounter = checkpoint.encounter; this.commit(checkpoint.world);
  }
  // What the act's stages (CommandStages) ask of the campaign, from here to its outcome: no reader's (CampaignView).
  // The act done, its fight counted, and whoever it cost the company gone from it; and its part's number in the ledger.
  concluded(action: Operator) { if (action.resolve) { this.encounter++; } this.updateOutcome(); }
  part(first: boolean) { return this.record.ledger.next(first); }
  // A fight won is worth the foes it defeated, not one that got away (the architecture review's A15); what the
  // command resolves (other than a fight or a rest) happens now.
  // A spell cast for the act (SpellActs) is cast before any of it is done, and what it lends is the company's by then.
  settle(action: Operator, battle: Battle | undefined, combat: CombatEvent[]) {
    if (CompanyMirror.bouts.has(action.resolve?.name ?? '')) {
      if (battle?.state.outcome === 'fighters') {
        FieldUse.doubled(this.creatures, this.current.partyIds, this.world, { battle, events: combat });
        this.refresh();
      }
      return;
    }
    const cast = SpellActs.casting(action, this.world); if (cast) { this.field(cast, combat); this.refresh(); }
    const won = battle?.state.outcome === 'fighters' || combat.some(e => e.type === 'end' && e.fled?.team === 'goblins');
    const taken = battle?.state.outcome === 'goblins' && Mercy.spare(this.world, this.creatures,
      { ...this.current, player: this.playerActor, combat }); if (taken) { this.commit(taken); this.refresh(); }
    const opponent = action.resolve?.args[0];
    if (won && action.resolve?.name === 'combat' && opponent) {
      this.commit(Spoils.won(this.world, this.creatures, { opponent, events: combat, party: this.current.partyIds,
        fallen: Beside.fallen(this.world, this.readout, opponent), actor: this.playerActor, seen: this.observations }));
    }
    if (action.resolve && Membership.resolves(action.resolve)) {
      this.commit(Membership.resolve({ current: this.current, company: this.playerActor, module: this.module,
        world: this.world, creatures: this.creatures }, action.resolve)); this.refresh(); return;
    }
    if (Shelter.finds(action) && !Shelter.rest(action) && !Interruption.breaks(action)) {
      const e = this.field(action, combat); PlaneLaws.carry(this.world, this.live, e, w => this.commit(w));
    }
  }

  // The actors as they stand, after anyone has joined the company (see Membership).
  private liveCache?: LiveCache; get live(): CampaignActor[] {
    const { actors, cache } = Membership.live(this.definition?.actors ?? [], this.current, this.liveCache);
    this.liveCache = cache; return actors;
  }
  // A rest recovers the company at its end, if the shelter is still safe; whether it was.
  // What an activity that can be interrupted brings (a search, its finds) comes, like a rest's recovery, when it has
  // run its course and was not interrupted, not before it is known whether it happened (see settle).
  shelter(action: Operator, combat: CombatEvent[], success: boolean): boolean {
    const safe = Shelter.safe(action, (r, s) => this.world.test(ModuleWriter.call(r, s)));
    const due = safe && (Shelter.rest(action) || (success && Interruption.breaks(action) && Shelter.finds(action)));
    if (due) { this.field(action, combat); this.refresh(); } return safe;
  }
  private randomSeed(action: Operator, domain: string): string {
    const key = RandomStreams.action(this.installations, action);
    return RandomStreams.command(this.current.luck ?? this.current.seed, domain, key, this.record.ledger);
  }
  // The dice it would throw were it done next (what it does to the company, read ahead of it: StandingAhead).
  fieldSeed(action: Operator): string { return this.randomSeed(action, 'field'); }
  // The dice of a life that is not the first in its world (CampaignState.luck).
  fortuned(luck: string): void { this.current.luck = luck; }
  // What an act's draws are keyed by, if it is one of the world as it stands (CommandRecord).
  actKey(id: string) { const op = this.operator(id); return op && RandomStreams.action(this.installations, op); }
  // What it brings, added to the command's events.
  private field(action: Operator, combat: CombatEvent[]): CombatEvent[] {
    const made = FieldResolver.resolve(action, { module: this.module, creatures: this.creatures, world: this.world,
      actors: this.live, seed: this.fieldSeed(action), forced: this.forced, minutes: this.minutes });
    for (const e of made) { combat.push(e); } return made;
  }
  get tickState() { return { definition: { ...this.definition!, actors: this.live }, creatures: this.creatures,
    current: this.current }; }
  applyAction(action: Operator, success = true) { this.apply(action, success); }
  refreshProjection() { this.refresh(); } recordObservations() { this.observe(); }
  // canonless: of a setting of its own, without the canon (CanonInstall.dated), whose people none of the canon's
  // likenesses are of (Sittings.painted).
  commitWorld(world: World) { this.commit(world); } get canonless(): boolean { return !!this.current.canonless; }
  get plainFaces(): boolean { return !!this.current.plainFaces; }
  advanceWatch(combat: CombatEvent[], asleep = false) { return Installed.within(this.installation, () => {
      const elapsed = ++this.current.elapsed;
      const scene = { world: this.world, actors: this.live, player: this.playerActor, asleep,
        seed: this.current.luck ?? this.current.seed };
      const lawful = !!this.definition && PlaneLaws.watch(this.creatures, combat, { ...scene, elapsed });
      if (FieldUse.advance(this.creatures, elapsed, combat, scene) || lawful) { this.refresh(); }
      if (this.definition) { this.commit(this.world.apply(CampaignTick.clock(this.world, this.current))); }
  }); }
  settleWatch(combat: CombatEvent[]) { return Installed.within(this.installation, () => {
      this.commit(Progression.check(this.world, this.definition!, this.current.elapsed));
      this.resolutions(combat, false); this.observe();
  }); }
  private apply(action: Operator, success: boolean) {
    const before = this.world, done = HostTransitions.apply(before, action, this.operators.schema(action), success);
    const after = Crossing.kept(this, action, before, Journey.along(before, done, this.playerActor));
    this.commitPaid(Comers.greeted(after, action, this), { act: action });
  }
  // A world committed, the gold it moved counted into and out of the purses of whoever it moved it between, and the
  // things it handed on kept as handed on (HandedOn).
  commitPaid(next: World, done: Done = {}) {
    if (this.definition) { CreatureFacts.commitMoney(this.world, next, this.live, this.creatures); }
    this.commit(HandedOn.record(this.world, next, { ...done, player: this.playerActor }));
  }
  // Experience changes what members may train; the facts must agree with the store before anything is saved.
  // What it gave, as an event may tell it.
  resolutions(events: CombatEvent[], own: boolean): CombatEvent[] {
    const from = events.length; if (!this.definition) { return []; }
    this.commit(Progression.resolutions(this.world, this.definition, this.observations, { elapsed: this.current.elapsed,
      store: this.creatures, party: this.current.partyIds, events, own }));
    this.refresh(); return events.slice(from).filter(e => e.visibility !== 'private');
  }
  // Each actor's facts are projected again only when its part of the creatures, actors and world has changed.
  private projection = new Projection();
  private refresh() { if (!this.definition) { return; }
    const world = this.world, next = this.projection.refresh(world, this.live, this.creatures);
    if (next !== world) { this.commit(next); }
  }
  private observe() { if (!this.definition) { return; }
    for (const [id, active] of Object.entries(Progression.outcomes(this.world, this.definition))) {
      if (active && this.observations[id] === undefined) { this.observations[id] = this.current.elapsed; }
    }
  }
  // Campaigns are open-ended: installed situations report outcomes; the campaign itself does not end.
  updateOutcome() {
    const { current, module, world, creatures } = this, company = this.playerActor;
    const left = Membership.depart({ current, company, module, world, creatures });
    if (left) { this.commit(left); this.refresh(); } this.current.outcome = 'active'; this.observe();
  }
  static autofight(battle: Battle) { while (battle.acting) { battle.step(battle.chosen()); } }
}
