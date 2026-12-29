import { Nonlethal } from './rules/nonlethal'; import { Targeting } from './rules/targeting';
import { Guarding } from './guarding'; import { SpellAreas } from './spell-areas';
import { ApparentTime } from './apparent-time'; import { Summoning } from './summoning';
import { FightEnd } from './fight-end'; import { FightLease } from './fight-lease'; import { Flight } from './rules/flight';
import { FightOptions, type Standing } from './fight-options'; import { AttackRoutine } from './attack-routine'; import { AbilityUse } from './ability-use';
import type { CreatureStore, CreatureLease } from './creature-store'; import type { Creature } from './creature';
import { CombatProjection } from './combat-projection'; import { KindDefenses } from './kind-defenses';
import { Content } from './content'; import { Muster, type Mustered } from './muster'; import { Expressions } from './rules/expressions';
import { Effects, type EffectContext } from './effects'; import { Fighting } from './rules/fighting';
import { Morale } from './rules/morale'; import { ShakingOff } from './rules/shaking-off';
import { Tactics } from './tactics'; import { Parley } from './parley'; import { BattleRoll } from './battle-roll';
import { Quarry } from './quarry'; import { ReadyClock } from './ready-clock'; import { CompanyTactics } from './company-tactics';
import type { CompanyFight } from './company-fight'; import type { ItemCatalog } from './item-catalog'; import type { ArenaAbility } from 'kyr-lang';
import { BattleAbilities } from './battle-abilities'; import { BattleDraws } from './battle-draws';
import { HeavyBlow } from './heavy-blow'; import { Intents } from './intents'; import { Telegraph } from './telegraph'; import { FighterBody } from './rules/fighter-body';
import type { BattleState, CombatEvent, Command, CompanyOrder, EncounterParticipant, Fighter, Moment, Outcome, Scenario, Team } from './model';

// Orsino's combat loop (Combat.round and Combat.turn): each round everyone rolls initiative (d20 + DEX modifier +
// initiative bonus) and every untimed condition ticks down; on its turn a creature's cooldowns tick, a creature with
// noActions loses the turn, and after acting its conditions' turn-end effects happen.
export class Battle {
  private fighters: Fighter[]; private readonly catalogContext: ItemCatalog;
  // Foes that fled the fight: gone from it, but still themselves when it is over.
  private departed: Fighter[] = [];
  private abilities: ArenaAbility[]; private expressions: Expressions; private kit: BattleAbilities;
  private readonly options: FightOptions; private readonly areas = new SpellAreas();
  private active?: { clock: ReadyClock; tactics: CompanyTactics };
  private content: Content; private order: string[] = []; private draws: BattleDraws;
  private cursor = 0; private turn = 1;
  private outcome: Outcome | null = null; private history: CombatEvent[] = [];
  // What each creature on the other side means to do this round, decided as the round begins.
  private intents = new Intents();
  // Actions left in the current turn (Orsino's attacksPerTurn with extraAttacksPerTurn), and the one thing a creature
  // acting at random has fallen on doing.
  private actions = 1; private impulse?: Command;
  // A fight that came at the company, seen as it began: the company acts first in the first round, and can get back
  // the way it came for certain (PT-10). Rounds begun, and how often the company has tried to run and been held.
  // A fight played out only to be reckoned (DangerSense's trials) keeps nothing of itself until it ends: the battle
  // never reads back what it keeps, and keeping every step had been a sixth of a forecast's time (OR-114).
  private readonly moment?: Moment; readonly rehearsed: boolean; private readonly muster?: Scenario['muster'];
  private rounds = 0; private held = 0; private refused = 0; private readonly made: boolean;
  // What the fight is for when it is not lives (see Morale), who stood as it began, and whether the band broke.
  // The terms it is fought on (a bout, a band that breaks), read by its reckoning (DangerSense.joining).
  readonly terms: NonNullable<Scenario['terms']>;
  readonly upright: ReadonlySet<string>;
  // And what was said in the fights before this one, so that it is not said again in it (see Barks).
  private broke = false; private readonly tested = new Set<string>(); private barked: string[] = [];
  // How often the company has called on the other side to yield, and been refused (see Parley).
  constructor(scenario: Scenario, seed: string, private maxTurns = 500, private lease?: CreatureLease) {
    if (!Number.isSafeInteger(maxTurns) || maxTurns < 1) { throw new Error('Invalid turn limit'); }
    if (scenario.activeTime && !scenario.rehearsed) { throw new Error('Active time requires a rehearsal'); }
    this.moment = scenario.moment; this.rehearsed = !!scenario.rehearsed; this.made = !!scenario.made;
    // A rehearsal's are made for it alone (Battle.encounter), and need no copy.
    const own = scenario.rehearsed && (!scenario.activeTime || lease);
    this.fighters = own ? [...scenario.combatants] : structuredClone(scenario.combatants);
    this.terms = scenario.terms ?? {}; this.upright = new Set(this.fighters.filter(f => f.hp > 0).map(f => f.id));
    this.muster = scenario.muster;
    this.abilities = this.muster?.abilities ?? Muster.armed(scenario.abilities, this.fighters);
    this.kit = new BattleAbilities(this.abilities);
    if (scenario.activeTime) { this.active = CompanyTactics.timed(this.kit); }
    this.options = new FightOptions(this.kit, this.areas);
    try { if (!this.muster) { BattleRoll.validate(this.fighters, this.abilities); } }
    catch (error) { this.lease?.release(); throw error; }
    this.lease ??= FightLease.arena(this.fighters);
    this.catalogContext = this.lease.catalog;
    this.expressions = new Expressions(`${seed}:combat`); this.draws = new BattleDraws(this.fighters.map(f => f.id));
    this.content = new Content(`${seed}:summons`);
    this.finishIfEliminated();
    // Combat.setUp: whatever the fighters carry into the fight that acts as it begins (Orsino's onCombatStart).
    if (!this.muster?.quiet) { for (const f of [...this.fighters]) { AbilityUse.hooks(f, 'onCombatStart', f, this.context(f)); } }
    if (!this.outcome) { this.round(); this.startTurn(); }
    this.commit();
  }
  // A live encounter offers the tempo at its opening. A kept ordinary move still begins an ordinary fight.
  // doubles: whose double each of the other side is, in a fight with the company's own (CompanyMirror).
  offerTime = false; rights?: ReadonlySet<string>; doubles?: ReadonlyMap<string, string>;
  get activeTime(): boolean { return !!this.active; }
  private beginTime(): CombatEvent[] {
    this.active = CompanyTactics.timed(this.kit);
    this.order = this.active.clock.engage(this.fighters, this.record, this.order, this.acting);
    this.cursor = 0; this.kit.forget(); return [];
  }
  // muster: those who fight, made ready already (a reckoning's, for all its fights); made here for one fight.
  static encounter(store: CreatureStore, participants: Pick<EncounterParticipant, 'creatureId' | 'team'>[],
    options: Mustered & { seed: string; abilities?: ArenaAbility[]; maxTurns?: number; moment?: Moment;
      terms?: Scenario['terms']; rehearsed?: boolean; made?: boolean; muster?: Muster; activeTime?: boolean }): Battle {
    const lease = store.acquire(participants.map(p => p.creatureId), !!options.rehearsed);
    try {
      const muster = options.muster ?? new Muster(store.catalog, lease.creatures, participants, options);
      return new Battle({ id: 'encounter', combatants: options.rehearsed ? muster.fresh() : [...muster.fighters],
        abilities: options.abilities ?? Content.abilities, muster,
        ...options.moment ? { moment: options.moment } : {}, ...options.terms ? { terms: options.terms } : {},
        rehearsed: options.rehearsed, made: options.made, activeTime: options.activeTime },
      options.seed, options.maxTurns ?? 500, lease);
    } catch (error) { lease.release(); throw error; }
  }
  // One in the fight as they came into it, with their pack and arms: what a reckoning from where everyone stands
  // builds them back from (see DangerSense.of).
  original(id: string): Creature | undefined { return this.lease?.creatures.find(c => c.id === id); }
  get catalog(): ItemCatalog { return this.catalogContext; }
  get participants(): EncounterParticipant[] {
    return [...this.fighters, ...this.departed].map(f => CombatProjection.participant(f,
      f.statuses.filter(s => Effects.status(s.id).lifetime === 'encounter')));
  }
  private commit() {
    // A rehearsal writes nothing back, let go of as it ends: its store serves the next (DangerSense.fought).
    if (!this.lease || this.rehearsed) { if (this.outcome) { this.lease?.release(); this.lease = undefined; } return; }
    FightLease.commit(this.lease, [...this.fighters, ...this.departed]);
    if (this.outcome) { this.lease.release(); this.lease = undefined; }
  }
  close() {
    if (!this.outcome) { this.finish('escaped', 'retreat'); this.commit(); }
  }
  get state(): BattleState { return structuredClone(this.view); }
  // The fight as it stands, uncopied, to be read only (tactics choosing, here and in DangerSense's rehearsals): a copy
  // for every choice had been a fifth of a reckoning (OR-145 (b): a1's "Ask Eamon about the king-barrow", 1.2 s).
  get view(): Readonly<BattleState> { return this.seen(this.acting); }
  // Whose turn it is, by id; none once the fight has ended.
  get acting(): string { return this.outcome ? '' : this.order[this.cursor]!; }
  // The same as it stands for one whose turn it is, or were it theirs.
  private seen(actor: string): BattleState {
    const { departed, barked } = this, intents = this.intents.record;
    const state = { combatants: this.fighters, turn: this.turn, actor, outcome: this.outcome } as BattleState;
    if (this.terms.yields) { state.bout = true; } if (this.you) { state.you = this.you; }
    if (this.active) { state.clock = this.active.clock.read(this.cursor, this.fighters, !!this.outcome); }
    const order = this.order.slice(this.cursor);
    state.order = this.active?.clock.coming(order, this.fighters, f => this.heavy(f.id)) ?? order;
    if (this.areas.any && !this.outcome) { state.areas = this.areas.read(); }
    if (intents) { state.intents = intents; } if (barked.length) { state.barked = barked; }
    if (departed.length) { state.departed = departed.map(f => ({ id: f.id, name: f.name })); }
    return state;
  }
  // The lines said in the fights before, as the campaign's record has them (see Barks.before).
  heard(lines: readonly string[]) { this.barked = [...lines]; }
  // The fight met before this one in the same command (a band come at the company as that fight ended:
  // Engagement.next), whose telling this one's goes on from, its rounds counted on (OR-10210: a slump's fight gave onto
  // a blasting charge's, the round going back from two to one, the slump's last blow never shown: impatient-presser).
  previous?: { battle: Battle; onset: readonly string[] };
  // The one who plays, where one does (BattleState.you).
  you?: string;
  company?: CompanyFight;
  get events(): CombatEvent[] { return structuredClone(this.history); }
  // What happened, uncopied, to be read only (three copies of a rehearsal's events had been a tenth of its cost).
  get record(): readonly CombatEvent[] { return this.history; }
  private actor(): Fighter { const id = this.order[this.cursor]; return this.fighters.find(f => f.id === id)!; }
  // What a creature may do as the fight stands (see FightOptions).
  usable(actor: Fighter): ArenaAbility[] { return this.options.usable(actor, this.standing()); }
  private standing(): Standing {
    return { fighters: this.fighters, catalog: this.catalog, departed: this.departed.length,
      bout: !!this.terms.yields };
  }
  // The chance a call to yield is made by whoever acts now.
  parley(): number { return Parley.odds(this.actor(), this.fighters, this.refused); }
  legalCommands(): Command[] { return this.offered.map(c => ({ ...c })); }
  // The same uncopied, to be read only, as view is.
  get offered(): readonly Command[] {
    if (this.outcome) { return []; }
    const actor = this.acting, own = this.personal(), hand = this.company?.hand(own) ?? own;
    return this.offerTime && this.playerControls(actor) ? [...hand, ReadyClock.engaging(actor)] : hand;
  }
  // What whoever acts now could do of itself, whatever the company is asked for them.
  private personal(): readonly Command[] {
    return this.impulse?.actor === this.acting ? [this.impulse] : this.commandsFor(this.actor());
  }
  // Orsino's control: the company commands its own unless they are turned (charmed); domination hands control to the
  // other side, so a dominated foe is the company's to command and a dominated companion is not.
  playerControls(id: string): boolean { return FightOptions.control(this.fighters.find(x => x.id === id)); }
  // A creature acting at random (Orsino's randomActions) falls on one of the things it could do: never on getting away,
  // which a mind gone astray does not happen into (a confused pike had fled the company that was killing it).
  private impulsive(actor: Fighter) {
    delete this.impulse;
    if (!Effects.modifiers(actor).randomActions) { return; }
    const legal = this.commandsFor(actor).filter((c, _, all) => c.ability !== 'flee' || all.every(x => x.ability === 'flee'));
    if (!legal.length) { return; }
    const own = this.plain(legal);
    this.impulse = own[this.expressions.number(`1d${own.length}`) - 1]!;
    this.history.push({ type: 'random', turn: this.turn, actor: actor.id });
  }
  // The automatic choice for whoever acts now: a creature carries out the intent it declared when the round began
  // if it still can (its target may have fallen, or it may be compelled), and otherwise does the best it can.
  chosen(order?: CompanyOrder): Command {
    const actor = this.actor(), automatic = this.company?.automatic;
    if (automatic && !order) { return automatic; }
    const tactics = this.active?.tactics ?? this.company?.using(order);
    if (tactics && actor.team === 'fighters' && this.playerControls(actor.id)) {
      return { ...tactics.choose(this.view, this.ungathered(this.plain(this.personal())),
        order ?? this.company?.standing ?? 'strike') };
    }
    const intent = this.intents.get(actor.id);
    return intent && this.could(intent) ? { ...intent }
      : { ...Tactics.choose(this.view, this.ungathered(this.plain(this.offered))) };
  }
  // Less the heavy blows it could begin: one is gathered only as a round opens (declare), so that each of the company
  // has a turn before it lands.
  private ungathered(legal: readonly Command[]): readonly Command[] {
    return HeavyBlow.without(legal, this.fighters.find(f => f.id === legal[0]?.actor), this.kit);
  }
  // The commands that use up nothing carried. What is chosen for anyone rather than by the company itself (a turn
  // left to the game's tactics, "auto", the laboratory's players) leaves what it carries to the company's own call.
  plain(legal: readonly Command[]): readonly Command[] {
    const actor = this.fighters.find(f => f.id === legal[0]?.actor);
    const own = legal.filter(c => !actor?.stock?.[c.ability]);
    return own.length ? own : legal;
  }
  // Each creature on the other side decides what it means to do as the round begins, on what it can see then; the
  // company sees those intents and can answer them before they land. One winding up a blow means to land it.
  private declare() {
    // The first round's, before anything has happened, are the same in every fight of a muster.
    const first = this.muster?.quiet && this.rounds === 1 && this.history.length === 1 ? this.muster : undefined;
    this.intents = new Intents(first?.meant);
    if (first?.meant) { return; }
    const theirs = this.fighters.filter(x => x.hp > 0 && x.team !== 'fighters');
    // One of a band gathers a heavy blow at a time, each of those who could in turn; and none where the company, having
    // seen them first, acts before anyone: it would land with no turn between.
    const begins = this.opening === 'seen' ? undefined : HeavyBlow.next(theirs, this.kit, this.rounds);
    for (const f of theirs) {
      const legal = this.commandsFor(f);
      const wound = f.windup && legal.find(c => c.ability === f.windup!.ability && c.target === f.windup!.target);
      if (f.windup && !wound) { delete f.windup; }
      const free = f === begins ? HeavyBlow.worthwhile(legal, f, this.fighters, this.catalog) : this.ungathered(legal);
      if (legal.length) { this.intents.set(f.id, wound ?? Tactics.choose(this.seen(f.id), free)); }
    }
    const gathers = begins && this.heavy(begins.id) ? begins : undefined;
    for (const c of HeavyBlow.screen(gathers, theirs, f => this.commandsFor(f))) { this.intents.set(c.actor, c); }
    if (first) { first.meant = new Map(this.intents); }
  }
  // Whether one means a heavy blow this round, to gather or to land.
  private heavy(id: string): boolean { return !!this.kit.get(this.intents.get(id)?.ability ?? '')?.windup; }
  // A player response can be considered here, before done keys the dice or consumes a turn.
  get pendingBlow(): Command | undefined {
    if (this.outcome || !this.actor().windup || this.playerControls(this.acting)) { return undefined; }
    const command = this.chosen();
    return HeavyBlow.lands(this.actor(), command) ? command : undefined;
  }
  private commandsFor(actor: Fighter): readonly Command[] {
    return this.kit.commands(actor.id, this.as(actor), () => this.options.commands(actor, this.standing()));
  }
  // How far the fight has come, and how one in it stands, for what it could do to be kept by.
  private as({ hp, mana }: Fighter): string {
    return `${this.history.length}:${this.cursor}:${this.rounds}:${this.actions}:${hp}:${mana}`;
  }
  // Whether an act is one whoever acts now could do: read of it alone where that can say so (FightOptions.stands), else
  // of all they could do.
  private could(command: Command): boolean {
    if (!this.outcome && command.actor === this.acting && this.impulse?.actor !== command.actor) {
      const f = this.actor();
      if (this.kit.holds(command, this.as(f)) || this.options.stands(command, f, this.standing())) { return true; }
    }
    return this.offered.some(c =>
      c.actor === command.actor && c.ability === command.ability && c.target === command.target);
  }
  step(command: Command): CombatEvent[] {
    if (!this.could(command)) { throw new Error('Illegal combat command'); }
    return this.done(command);
  }
  // Whoever acts now does what it would (chosen), found open to it as it was chosen.
  act(): CombatEvent[] { return this.done(this.chosen()); }
  private done(command: Command): CombatEvent[] {
    const actor = this.actor();
    if (this.offerTime && this.playerControls(actor.id)) {
      this.offerTime = false;
      if (command.ability === ReadyClock.engage.id) { return this.beginTime(); }
    }
    const ability = this.kit.take(command.ability)!; this.expressions.keyed(`${this.rounds}:${this.draws.of(actor.id)}`);
    const start = this.history.length;
    // A creature on the other side winds up a big blow before it lands: this turn it gathers itself.
    const landing = !!ability.windup && HeavyBlow.lands(actor, command);
    if (ability.windup && actor.team !== 'fighters' && !landing) {
      delete actor.channel; actor.windup = { ...command }; this.active?.clock.gathered(actor, this.fighters);
      this.history.push({ type: 'windup', turn: this.turn, actor: actor.id, target: command.target,
        detail: Telegraph.gesture(actor, ability) });
      this.endTurn(actor);
      if (!this.outcome) { this.advance(); }
      return this.settled(start);
    }
    delete actor.windup;
    if (ability.id === Parley.id) { delete actor.channel; this.demand(actor, command); return this.settled(start); }
    const context = this.context(actor);
    if (landing) { context.gathered = true; }
    if (actor.abilitySources?.[ability.id]) { context.source = actor.abilitySources[ability.id]; }
    AttackRoutine.strike(actor, ability.id, context, () => { AbilityUse.perform(ability, command.target,
      this.expressions, context); return (this.fighters.find(f => f.id === command.target)?.hp ?? 0) <= 0; });
    CombatProjection.spend(actor, ability.id);
    for (const { foe, by } of HeavyBlow.goaded(this.fighters)) { HeavyBlow.lose(foe, this.kit, this.context(), by); }
    if (landing) { HeavyBlow.overreached(actor, start, this.context(actor)); }
    if (actor.team === 'fighters' && ability.effects.some(e => e.kind === 'flee') && !context.retreat) { this.held++; }
    // One foe of several getting away leaves the fight alone, and the rest fight on; the last, or the company, ends
    // it (one wolf of three fleeing ended the fight, and counted as a win over all three: the review's A15).
    if (context.retreat && !context.location && actor.team !== 'fighters' && this.others(actor)) {
      this.depart(actor); this.finishIfEliminated();
    } else if (context.retreat || context.location) { this.finish('escaped', 'retreat', { actor: actor.id, team: actor.team }); }
    else { this.finishIfEliminated(); }
    // Draw a fresh impulse on each extra action. Private time leaves the actor's ordinary actions untouched.
    if (!this.outcome && !Nonlethal.out(actor) && (ApparentTime.continues(ability, actor, context)
      || (actor.hp > 0 && --this.actions > 0 && !actor.statuses.some(s => Effects.skips(s.id))
        && this.commandsFor(actor).length))) {
      this.impulsive(actor); return this.settled(start);
    }
    if (!this.outcome) { this.endTurn(actor); }
    if (!this.outcome) { this.advance(); }
    return this.settled(start);
  }
  // A call to yield: the one acting makes it, and if it is made the other side throws down its arms (see Parley).
  private demand(actor: Fighter, command: Command) {
    const check = Parley.made(actor, this.fighters, { refused: this.refused, turn: this.turn,
      die: Fighting.d20(() => this.expressions.number('1d20'), Effects.modifiers(actor)) });
    this.history.push({ type: 'action', turn: this.turn, command: { ...command } }, check);
    if (check.success) { this.finish('fighters', 'yielded'); return; }
    this.refused++; this.endTurn(actor);
    if (!this.outcome) { this.advance(); }
  }
  // A step done: who it hurt and by whom (see Quarry), what it made of the intents declared, the fight kept, and what
  // happened in it.
  private settled(start: number): CombatEvent[] {
    const happened = this.history.slice(start);
    Quarry.record(this.fighters, happened);
    for (const f of HeavyBlow.broken(this.fighters, happened)) { HeavyBlow.lose(f, this.kit, this.context()); }
    this.redeclare();
    this.commit();
    // A rehearsal's events are read, never kept: not copied (yard-1201).
    const all = this.history.length > start + happened.length ? this.history.slice(start) : happened;
    return this.rehearsed ? all : structuredClone(all);
  }
  // An intent made impossible since the round began (its creature taunted onto another, its target fallen) is
  // declared again, as its turn would choose, so that what the company sees coming is what comes (play 8: a revenant
  // taunted by a drover still "meant to use claws on Maren").
  private redeclare() {
    for (const [id, intent] of this.intents) {
      const f = this.fighters.find(x => x.id === id);
      if (f && f.hp > 0 && this.options.stands(intent, f, this.standing())) { continue; }
      const legal = f && f.hp > 0 ? this.commandsFor(f) : [];
      if (legal.some(c => c.ability === intent.ability && c.target === intent.target)) { continue; }
      if (!legal.length) { this.intents.delete(id); continue; }
      this.intents.set(id, Tactics.choose(this.seen(id), this.ungathered(this.plain(legal))));
    }
  }
  // What can be done in this fight: the catalog's abilities, and the things the company carries to use up.
  get repertoire(): ArenaAbility[] { return this.abilities; }
  // The moment before a fight that came at the company closes, its first round: seen, or sprung on it.
  get opening(): Moment | undefined { return this.rounds === 1 ? this.moment : undefined; }
  // The company's chance of getting away if it runs now: sure in the moment, an even chance, then surer each time.
  flight(): number { return this.opening ? 1 : Flight.odds(this.tries(this.fighters.find(f => f.id === this.acting))); }
  private tries(actor?: Fighter) {
    return this.held + Number(!!actor?.statuses.some(s => s.id === 'quick_stride'));
  }
  private context(actor?: Fighter): EffectContext {
    const context: EffectContext = { fighters: this.fighters, turn: this.turn, events: this.history,
      content: this.content, areas: this.areas, abilities: this.kit.ids, retreat: false, location: null,
      expressions: this.expressions, hook: Battle.hook, lapse: Battle.lapse };
    if (actor) { context.actor = actor; }
    if (actor?.team === 'fighters') { context.sure = !!this.opening; context.tries = this.tries(actor); }
    if (this.terms.yields) { context.bout = true; }
    return context;
  }
  private static readonly hook = AbilityUse.hooks.bind(AbilityUse);
  private static readonly lapse = AbilityUse.lapse.bind(AbilityUse);
  // Combat.turn's onTurnEnd hooks: the turn-end effects of the conditions the actor holds, and of what it is.
  private endTurn(actor: Fighter, skipped = false) {
    if (!skipped) { Effects.turnEnd(actor, this.context()); }
    // A daze owed on the next turn must run down even when it costs the whole turn.
    if (actor.statuses.some(s => s.clock === 'owner-turn')) { Effects.advance(actor, 'owner-turn', this.context()); }
    this.finishIfEliminated();
  }
  // Combat.round: initiative for every living creature, then every untimed condition ticks down and expires at zero.
  private round() {
    if (this.fighters.some(f => f.summonedRounds !== undefined)) { Summoning.tick(this.context()); }
    this.expressions.keyed(`${this.rounds + 1}:morale`); this.rout();
    this.rounds++;
    const living = this.fighters.filter(f => f.hp > 0);
    const rolls = BattleRoll.initiative(living, this.expressions, this.draws,
      { round: this.rounds, opening: this.opening, made: this.made || !!this.active });
    this.order = rolls.map(r => r.id);
    this.cursor = 0;
    this.history.push({ type: 'initiative', turn: this.turn, order: rolls }); this.expressions.keyed(`${this.rounds}:round`);
    if (this.areas.any) { this.areas.renew(living); }
    ShakingOff.round(living, this.context());
    if (this.areas.any) {
      this.areas.advance(this.context(), this.rounds, this.draws, AbilityUse.effectOn);
      this.finishIfEliminated(); if (this.outcome) { return; }
    }
    this.declare();
    // A heavy blow is gathered, and lands, before anyone else acts in the round (HeavyBlow).
    const active = this.active;
    this.order = active ? active.clock.round(living, rolls, this.opening)
      : rolls.sort((a, b) => Number(this.heavy(b.id)) - Number(this.heavy(a.id))).map(r => r.id);
  }
  // Combat.round: a foe that has turned to flight leaves before anyone rolls, and what it summoned goes with it; and
  // a band that breaks, broken (see Morale).
  private rout() {
    const broken = this.terms.breaks ? Morale.broken(this.fighters, this.departed)
      : Parley.shaken(this.fighters, this.departed, { terms: this.terms, tested: this.tested, catalog: this.catalog,
        turn: this.turn, events: this.history, dice: this.expressions });
    if (broken.length) { this.broke = true; }
    for (const f of new Set([...this.fighters.filter(x => x.hp > 0 && x.team !== 'fighters' && Effects.modifiers(x).flee),
      ...broken])) {
      this.depart(f);
      this.history.push({ type: 'flee', turn: this.turn, actor: f.id, success: true });
    }
  }
  private depart(f: Fighter) {
    for (const g of [f, ...this.fighters.filter(s => s.summoner === f.id)]) {
      if (!ShakingOff.depart(g, this.context())) { continue; }
      if (!g.summoner) { this.departed.push(g); }
    }
  }
  // Whether others of its side are still in the fight and standing, not counting what it summoned.
  private others(f: Fighter): boolean {
    return this.fighters.some(x => x !== f && x.team === f.team && x.hp > 0 && x.summoner !== f.id);
  }
  // Whether whoever is next cannot act yet: down, or holding a blow gathered until each it was gathered before has
  // had a turn (ReadyClock).
  private waits(): boolean {
    const f = this.actor(); return !f || f.hp === 0 || !!this.active?.clock.holds(f, this.fighters);
  }
  private nextActor() {
    do {
      if (this.turn >= this.maxTurns) { this.finish('draw', 'turn-limit'); return; }
      this.cursor++;
      if (this.cursor >= this.order.length) {
        this.round(); if (this.outcome) { return; }
      }
      this.turn++;
    } while (this.waits());
  }
  private advance() { this.nextActor(); this.startTurn(); }
  // Combat.turn's start: cooldowns tick; a creature with noActions loses the turn.
  // A kind's own actions a turn (Orsino's monsterAttacksPerTurn: an owlbear's two, a dragon's three); one for people.
  static actionsOf(f: Fighter): number {
    if (AttackRoutine.limited(f)) { return 1; }
    return Math.max(1, (FighterBody.of(f)?.actions ?? 1) + (Effects.modifiers(f).extraAttacksPerTurn ?? 0));
  }
  private startTurn() {
    while (!this.outcome) {
      // Whatever is drawn in a turn is drawn from its drawer's own stream for the round (OR-6302).
      const actor = this.actor(); this.expressions.keyed(`${this.rounds}:${this.draws.of(actor.id)}`);
      for (const id of Object.keys(actor.cooldowns)) { actor.cooldowns[id] = Math.max(0, actor.cooldowns[id]! - 1); }
      // Its turn has come: what others laid on it tells on it now, and runs down from here.
      // And a barrier it put up is down (see Pools).
      for (const s of actor.statuses) { delete s.waits; delete s.barrier; }
      this.active?.clock.called(actor.id); const context = this.context();
      KindDefenses.fastHeal(actor, context); Guarding.standDown(actor, context);
      this.finishIfEliminated();
      if (this.outcome) { return; }
      if (actor.hp > 0 && !Nonlethal.out(actor) && !actor.statuses.some(s => Effects.skips(s.id))) {
        this.actions = Battle.actionsOf(actor); this.impulsive(actor);
        return;
      }
      // A creature that loses its turn loses the blow it was winding up.
      if (actor.windup) { HeavyBlow.lose(actor, this.kit, this.context()); }
      delete actor.channel; const lost = ShakingOff.tick(actor, this.context(actor));
      this.history.push({ type: 'skip', turn: this.turn, actor: actor.id, ...lost });
      this.endTurn(actor, true); if (!this.outcome) { this.nextActor(); }
    }
  }
  private finishIfEliminated() {
    if (this.outcome) { return; }
    const yielded = this.terms.yields
      && Morale.yielded(this.fighters, this.upright, { events: this.history, turn: this.turn });
    if (yielded) { this.finish(yielded, 'yielded'); return; }
    const up = this.fighters.find(f => Targeting.standing(f));
    if (up && this.fighters.some(f => f.team !== up.team && Targeting.standing(f))) { return; }
    this.finish(up?.team ?? 'draw', this.broke ? 'routed' : 'elimination');
  }
  private finish(outcome: Outcome, reason: Extract<CombatEvent, { type: 'end' }>['reason'], fled?: { actor: string; team: Team }) {
    this.outcome = outcome; const end = { turn: this.turn, outcome, reason, ...fled ? { fled } : {} };
    this.history.push(FightEnd.ended(this.fighters, end, this.history));
  }
}
