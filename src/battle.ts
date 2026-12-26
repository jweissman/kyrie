import { FightEnd } from './fight-end'; import { Flight } from './rules/flight';
import { FightOptions, type Standing } from './fight-options'; import { Conditions } from './ports/conditions';
import { AttackRoutine } from './attack-routine'; import { AbilityUse } from './ability-use';
import { CreatureStore, type CreatureLease } from './creature-store'; import type { Creature } from './creature';
import { CombatProjection } from './combat-projection';
import { Content } from './content'; import { Expressions } from './rules/expressions';
import { Effects, type EffectContext } from './effects';
import { Fighting } from './rules/fighting';
import { Morale } from './rules/morale'; import { ShakingOff } from './rules/shaking-off';
import { Tactics } from './tactics'; import { Parley } from './parley'; import { BattleRoll } from './battle-roll';
import { Quarry } from './quarry'; import { ReadyClock } from './ready-clock'; import { CompanyTactics } from './company-tactics';
import type { CompanyFight } from './company-fight';
import { ItemCatalog } from './item-catalog'; import type { ArenaAbility } from 'kyr-lang';
import { BattleAbilities } from './battle-abilities'; import { BattleDraws } from './battle-draws';
import { HeavyBlow } from './heavy-blow'; import { Telegraph } from './telegraph'; import { FighterBody } from './rules/fighter-body';
import type { BattleState, CombatEvent, Command, CompanyOrder, EncounterParticipant, Fighter, Moment, Outcome, Scenario, Team } from './model';

// Orsino's combat loop (Combat.round and Combat.turn): each round everyone rolls initiative (d20 + DEX modifier +
// initiative bonus) and every untimed condition ticks down; on its turn a creature's cooldowns tick, a creature with
// noActions loses the turn, and after acting its conditions' turn-end effects happen.
export class Battle {
  private fighters: Fighter[]; private readonly catalogContext: ItemCatalog;
  // Foes that fled the fight: gone from it, but still themselves when it is over.
  private departed: Fighter[] = [];
  private abilities: ArenaAbility[]; private expressions: Expressions; private kit: BattleAbilities;
  private readonly options: FightOptions;
  private readonly active?: { clock: ReadyClock; tactics: CompanyTactics };
  private content: Content; private order: string[] = []; private draws: BattleDraws;
  private cursor = 0; private turn = 1;
  private outcome: Outcome | null = null; private history: CombatEvent[] = [];
  // What each creature on the other side means to do this round, decided as the round begins.
  private intents = new Map<string, Command>();
  // Actions left in the current turn (Orsino's attacksPerTurn with extraAttacksPerTurn), and the one thing a creature
  // acting at random has fallen on doing.
  private actions = 1; private impulse?: Command;
  // A fight that came at the company, seen as it began: the company acts first in the first round, and can get back
  // the way it came for certain (PT-10). Rounds begun, and how often the company has tried to run and been held.
  // A fight played out only to be reckoned (DangerSense's trials) keeps nothing of itself until it ends: the battle
  // never reads back what it keeps, and keeping every step had been a sixth of a forecast's time (OR-114).
  private readonly moment?: Moment; private readonly rehearsed: boolean;
  private rounds = 0; private held = 0;
  // What the fight is for when it is not lives (see Morale), who stood as it began, and whether the band broke.
  // The terms it is fought on (a bout, a band that breaks), read by its reckoning (DangerSense.joining).
  readonly terms: NonNullable<Scenario['terms']>;
  readonly upright: ReadonlySet<string>;
  // And what was said in the fights before this one, so that it is not said again in it (see Barks).
  private broke = false; private readonly tested = new Set<string>(); private barked: string[] = [];
  // How often the company has called on the other side to yield, and been refused (see Parley).
  private refused = 0;
  constructor(scenario: Scenario, seed: string, private maxTurns = 500, private lease?: CreatureLease) {
    if (!Number.isSafeInteger(maxTurns) || maxTurns < 1) { throw new Error('Invalid turn limit'); }
    if (scenario.activeTime && !scenario.rehearsed) { throw new Error('Active time requires a rehearsal'); }
    this.moment = scenario.moment; this.rehearsed = !!scenario.rehearsed;
    // A rehearsal's are made for it alone (Battle.encounter), and need no copy.
    this.fighters = scenario.rehearsed && (!scenario.activeTime || lease)
      ? [...scenario.combatants] : structuredClone(scenario.combatants);
    this.terms = scenario.terms ?? {}; this.upright = new Set(this.fighters.filter(f => f.hp > 0).map(f => f.id));
    // The catalog's abilities are never changed, so a fight over them reads them as they are; others are copied. What
    // the company carries to use up is fought with as abilities of this fight's own (see ItemCatalog.stock).
    // And words, which every fight has, as it has waiting (see Parley).
    const base = Parley.worded(scenario.abilities === Content.abilities ? Content.abilities
      : structuredClone(scenario.abilities));
    const carried = [...new Map(this.fighters.flatMap(f => Object.keys(f.stock ?? {})
      .map(id => [id, f] as const)))].filter(([id]) => !base.some(a => a.id === id))
      .map(([id, f]) => structuredClone(ItemCatalog.fought(f, id)!));
    this.abilities = carried.length ? [...base, ...carried] : base; this.kit = new BattleAbilities(this.abilities);
    if (scenario.activeTime) {
      const tactics = new CompanyTactics(this.kit);
      this.active = { tactics, clock: new ReadyClock(f => tactics.role(f)) };
    }
    this.options = new FightOptions(this.kit);
    try { BattleRoll.validate(this.fighters, this.abilities); } catch (error) { this.lease?.release(); throw error; }
    // One of no campaign's (an arena's) is of the catalog's kinds alone; a campaign's is leased from its store.
    if (!this.lease) {
      const store = new CreatureStore(ItemCatalog.canon, this.fighters.map(f => CombatProjection.creature(f))
        .map(c => ({ ...c, state: { ...c.state, conditions: c.state.conditions.filter(s => Battle.kept(s)) } })));
      this.lease = store.acquire(this.fighters.map(f => f.id));
    }
    this.catalogContext = this.lease.catalog;
    this.expressions = new Expressions(`${seed}:combat`); this.draws = new BattleDraws(this.fighters.map(f => f.id));
    this.content = new Content(`${seed}:summons`);
    this.finishIfEliminated();
    // Combat.setUp: whatever the fighters carry into the fight that acts as it begins (Orsino's onCombatStart).
    for (const f of [...this.fighters]) { AbilityUse.hooks(f, 'onCombatStart', f, this.context(f)); }
    if (!this.outcome) { this.round(); this.startTurn(); }
    this.commit();
  }
  // What a fight is fought under that is not the fighters' own (the place's laws, a company's weariness, its
  // readiness for what it waited for) is held by the fight, and goes with it: it is never written back onto a
  // creature. Written back, it stayed for good (weary after a night's sleep), and the next fight added it again, so a
  // weary company's second fight failed with "Invalid creature conditions": the owner's, attacking a raiding party
  // and in a cave gallery, and What Tessary Owes's author's, set upon by the ebb-runners (its friction E3).
  static readonly held = 'encounter';
  static kept(c: { id: string; clock?: string; source?: string }): boolean {
    return Effects.lasting(c) && c.source !== Battle.held;
  }
  private static holding(id: string) { return { id, remaining: 1, clock: 'until-removed' as const, source: Battle.held }; }
  static encounter(store: CreatureStore, participants: Pick<EncounterParticipant, 'creatureId' | 'team'>[],
    options: { seed: string; abilities?: ArenaAbility[]; maxTurns?: number; environment?: string; laws?: string[];
      weary?: string[]; ready?: string[]; dark?: string[]; moment?: Moment; terms?: Scenario['terms']; ground?: string;
      rehearsed?: boolean; activeTime?: boolean }): Battle {
    const lease = store.acquire(participants.map(p => p.creatureId), !!options.rehearsed);
    try {
      // The laws of the place hold for everyone in the fight, for as long as it lasts.
      const laws = (options.laws ?? []).filter(id => Conditions.exact(id)).map(id => Battle.holding(id));
      const combatants = participants.map((p, i) => {
        const f = CombatProjection.fighter(store.catalog, lease.creatures[i]!, p.team);
        // Those too long without sleep fight weary; those who drew it out and waited for it meet it ready.
        // And those with no light fight in the dark.
        const held = ([['weary', options.weary], ['ready', options.ready], ['in_the_dark', options.dark]] as const)
          .filter(([id, who]) => who?.includes(p.creatureId) && Conditions.exact(id)).map(([id]) => Battle.holding(id));
        // Each once: one carrying it already (a fighter set upon after a fight of its own) does not carry it twice.
        // Where the place has a height, everyone in the fight may take it (the SRD's higher ground: OR-2630).
        const on = ShakingOff.borne(f, p.team), fresh = [...laws, ...held].filter(l => !on.some(s => s.id === l.id));
        return { ...f, statuses: [...on, ...fresh], abilities: CombatProjection.at(f.abilities, options.ground),
          ...options.environment ? { environment: options.environment } : {} };
      });
      return new Battle({ id: 'encounter', combatants, abilities: options.abilities ?? Content.abilities,
        ...options.moment ? { moment: options.moment } : {}, ...options.terms ? { terms: options.terms } : {},
        rehearsed: options.rehearsed, activeTime: options.activeTime },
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
    const creatures = this.lease.creatures.map(original => {
      const fighter = [...this.fighters, ...this.departed].find(f => f.id === original.id)!;
      const creature = CombatProjection.creature(fighter, original);
      creature.state.conditions = creature.state.conditions.filter(c => Battle.kept(c));
      return creature;
    });
    this.lease.commit(creatures);
    if (this.outcome) { this.lease.release(); this.lease = undefined; }
  }
  close() {
    if (!this.outcome) { this.finish('escaped', 'retreat'); this.commit(); }
  }
  get state(): BattleState { return this.read(structuredClone(this.fighters)); }
  // The fight as it stands, uncopied, to be read only (tactics choosing, here and in DangerSense's rehearsals): a copy
  // for every choice had been a fifth of a reckoning (OR-145 (b): a1's "Ask Eamon about the king-barrow", 1.2 s).
  get view(): Readonly<BattleState> { return this.read(this.fighters); }
  // Whose turn it is, by id; none once the fight has ended.
  get acting(): string { return this.outcome ? '' : this.order[this.cursor]!; }
  private read(combatants: Fighter[]): BattleState {
    return { combatants, turn: this.turn, ...this.terms.yields ? { bout: true as const } : {},
      ...this.you ? { you: this.you } : {},
      actor: this.acting, outcome: this.outcome,
      ...this.active ? { clock: this.active.clock.read(this.cursor, combatants, !!this.outcome) } : {},
      ...(this.intents.size ? { intents: Object.fromEntries([...this.intents].map(([id, c]) => [id, { ...c }])) } : {}),
      order: this.order.slice(this.cursor), ...this.barked.length ? { barked: [...this.barked] } : {},
      ...this.departed.length ? { departed: this.departed.map(f => ({ id: f.id, name: f.name })) } : {} }; }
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
  private actor(): Fighter { return this.fighters.find(f => f.id === this.order[this.cursor])!; }
  // What a creature may do as the fight stands (see FightOptions).
  usable(actor: Fighter): ArenaAbility[] { return this.options.usable(actor, this.standing()); }
  private standing(): Standing {
    return { fighters: this.fighters, catalog: this.catalog, departed: this.departed.length,
      bout: !!this.terms.yields };
  }
  // The chance a call to yield is made by whoever acts now.
  parley(): number { return Parley.odds(this.actor(), this.fighters, this.refused); }
  legalCommands(): Command[] {
    if (this.outcome) { return []; }
    const own = this.impulse?.actor === this.acting ? [{ ...this.impulse }] : this.commandsFor(this.actor());
    return this.company?.hand(own) ?? own;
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
    if (automatic) { return automatic; }
    const tactics = this.active?.tactics ?? this.company?.using(order);
    if (tactics && actor.team === 'fighters' && this.playerControls(actor.id)) {
      const legal = this.ungathered(this.plain(this.legalCommands()));
      return tactics.choose(this.view, legal, order ?? this.company?.order ?? 'strike');
    }
    const intent = this.intents.get(actor.id);
    return intent && this.could(intent) ? { ...intent }
      : Tactics.choose(this.view, this.ungathered(this.plain(this.legalCommands())));
  }
  // Less the heavy blows it could begin: one is gathered only as a round opens (declare), so that each of the company
  // has a turn before it lands.
  private ungathered(legal: Command[]): Command[] {
    return HeavyBlow.without(legal, this.fighters.find(f => f.id === legal[0]?.actor), this.kit);
  }
  // The commands that use up nothing carried. What is chosen for anyone rather than by the company itself (a turn
  // left to the game's tactics, "auto", the laboratory's players) leaves what it carries to the company's own call.
  plain(legal: Command[]): Command[] {
    const actor = this.fighters.find(f => f.id === legal[0]?.actor);
    const own = legal.filter(c => !actor?.stock?.[c.ability]);
    return own.length ? own : legal;
  }
  // A thing used up in the fight is gone from what its carrier has to use; the next of its kind is what is used after.
  private spend(actor: Fighter, ability: string) {
    const [used, ...rest] = actor.stock?.[ability] ?? [];
    if (!used) { return; }
    // A wand used is a charge gone from it, and only the last charge spends it.
    (actor.spent ??= []).push(used); if (CombatProjection.discharge(actor, used)) { return; }
    actor.stock![ability] = rest;
    if (rest[0]) { actor.abilitySources![ability] = { ...actor.abilitySources![ability]!, id: rest[0] }; }
  }
  // Each creature on the other side decides what it means to do as the round begins, on what it can see then; the
  // company sees those intents and can answer them before they land. One winding up a blow means to land it.
  private declare() {
    this.intents.clear();
    const theirs = this.fighters.filter(x => x.hp > 0 && x.team !== 'fighters');
    // One of a band gathers a heavy blow at a time, each of those who could in turn; and none where the company, having
    // seen them first, acts before anyone: it would land with no turn between.
    const begins = this.opening === 'seen' ? undefined : HeavyBlow.next(theirs, this.kit, this.rounds);
    for (const f of theirs) {
      const legal = this.commandsFor(f);
      const wound = f.windup && legal.find(c => c.ability === f.windup!.ability && c.target === f.windup!.target);
      if (f.windup && !wound) { delete f.windup; }
      const free = f === begins ? HeavyBlow.worthwhile(legal, f, this.fighters, this.catalog) : this.ungathered(legal);
      if (legal.length) { this.intents.set(f.id, wound ?? Tactics.choose({ ...this.view, actor: f.id }, free)); }
    }
    const gathers = begins && this.heavy(begins.id) ? begins : undefined;
    for (const c of HeavyBlow.screen(gathers, theirs, f => this.commandsFor(f))) { this.intents.set(c.actor, c); }
  }
  // Whether one means a heavy blow this round, to gather or to land.
  private heavy(id: string): boolean { return !!this.kit.get(this.intents.get(id)?.ability ?? '')?.windup; }
  private winding(actor: Fighter, command: Command): boolean {
    return !!actor.windup && actor.windup.ability === command.ability && actor.windup.target === command.target;
  }
  private commandsFor(actor: Fighter): Command[] {
    return this.kit.commands(actor.id, `${this.history.length}:${this.cursor}:${this.rounds}:${this.actions}:`
      + `${actor.hp}:${actor.mana}`, () => this.options.commands(actor, this.standing()));
  }
  // Whether an act is one whoever acts now could do: read of it alone where that can say so (FightOptions.stands), else
  // of all they could do.
  private could(command: Command): boolean {
    if (!this.outcome && command.actor === this.acting && this.impulse?.actor !== command.actor
      && this.options.stands(command, this.actor(), this.standing())) { return true; }
    return this.legalCommands().some(c =>
      c.actor === command.actor && c.ability === command.ability && c.target === command.target);
  }
  step(command: Command): CombatEvent[] {
    if (!this.could(command)) { throw new Error('Illegal combat command'); }
    const actor = this.actor();
    const ability = this.kit.take(command.ability)!; this.expressions.keyed(`${this.rounds}:${this.draws.of(actor.id)}`);
    const start = this.history.length;
    // A creature on the other side winds up a big blow before it lands: this turn it gathers itself.
    if (ability.windup && actor.team !== 'fighters' && !this.winding(actor, command)) {
      actor.windup = { ...command };
      this.history.push({ type: 'windup', turn: this.turn, actor: actor.id, target: command.target,
        detail: Telegraph.gesture(actor, ability) });
      this.endTurn(actor);
      if (!this.outcome) { this.advance(); }
      return this.settled(start);
    }
    const landing = !!ability.windup && !!actor.windup;
    delete actor.windup;
    if (ability.id === Parley.id) { this.demand(actor, command); return this.settled(start); }
    const context = this.context(actor);
    if (landing) { context.gathered = true; }
    if (actor.abilitySources?.[ability.id]) { context.source = actor.abilitySources[ability.id]; }
    AttackRoutine.strike(actor, ability.id, this.history, () => { AbilityUse.perform(ability, command.target,
      this.expressions, context); return (this.fighters.find(f => f.id === command.target)?.hp ?? 0) <= 0; });
    this.spend(actor, ability.id);
    for (const { foe, by } of HeavyBlow.goaded(this.fighters)) { HeavyBlow.lose(foe, this.kit, this.context(), by); }
    if (landing) { HeavyBlow.overreached(actor, start, this.context(actor)); }
    if (actor.team === 'fighters' && ability.effects.some(e => e.kind === 'flee') && !context.retreat) { this.held++; }
    // One foe of several getting away leaves the fight alone, and the rest fight on; the last, or the company, ends
    // it (one wolf of three fleeing ended the fight, and counted as a win over all three: the review's A15).
    if (context.retreat && !context.location && actor.team !== 'fighters' && this.others(actor)) {
      this.depart(actor); this.finishIfEliminated();
    } else if (context.retreat || context.location) { this.finish('escaped', 'retreat', { actor: actor.id, team: actor.team }); }
    else { this.finishIfEliminated(); }
    // A creature with actions left this turn (hasted) acts again before its turn ends, if it has anything to do.
    if (!this.outcome && actor.hp > 0 && --this.actions > 0 && !actor.statuses.some(s => Effects.skips(s.id))
      && this.commandsFor(actor).length) {
      this.impulsive(actor);
      return this.settled(start);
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
    return this.rehearsed ? this.history.slice(start) : structuredClone(this.history.slice(start));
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
      this.intents.set(id, Tactics.choose({ ...this.view, actor: id }, this.ungathered(this.plain(legal))));
    }
  }
  // What can be done in this fight: the catalog's abilities, and the things the company carries to use up.
  get repertoire(): ArenaAbility[] { return this.abilities; }
  // The moment before a fight that came at the company closes, its first round: seen, or sprung on it.
  get opening(): Moment | undefined { return this.rounds === 1 ? this.moment : undefined; }
  // The company's chance of getting away if it runs now: sure in the moment, an even chance, then surer each time.
  flight(): number { return this.opening ? 1 : Flight.odds(this.held); }
  private context(actor?: Fighter): EffectContext {
    return { ...actor ? { actor } : {}, ...actor?.team === 'fighters' ? { sure: !!this.opening, tries: this.held } : {},
      fighters: this.fighters, turn: this.turn, events: this.history, ...this.terms.yields ? { bout: true } : {},
      content: this.content, abilities: this.kit.ids, retreat: false, location: null,
      expressions: this.expressions, hook: AbilityUse.hooks.bind(AbilityUse),
      lapse: AbilityUse.lapse.bind(AbilityUse) };
  }
  // Combat.turn's onTurnEnd hooks: the turn-end effects of the conditions the actor holds, and of what it is.
  private endTurn(actor: Fighter) {
    Effects.turnEnd(actor, this.context());
    this.finishIfEliminated();
  }
  // Combat.round: initiative for every living creature, then every untimed condition ticks down and expires at zero.
  private round() {
    this.expressions.keyed(`${this.rounds + 1}:morale`); this.rout();
    this.rounds++;
    const living = this.fighters.filter(f => f.hp > 0);
    const rolls = this.draws.initiative(living, this.expressions, this.rounds, this.opening);
    this.order = rolls.map(r => r.id);
    this.cursor = 0;
    this.history.push({ type: 'initiative', turn: this.turn, order: rolls }); this.expressions.keyed(`${this.rounds}:round`);
    for (const f of living) {
      // One who guards themselves guards until their own next turn (standDown).
      for (const s of f.statuses.filter(c => !c.clock && !c.waits && !Effects.status(c.id).braces)) { s.remaining--; }
      Effects.expire(f, s => !s.clock, this.context());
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
    const broken = this.terms.breaks ? Morale.broken(this.fighters, this.departed) : this.shaken();
    if (broken.length) { this.broke = true; }
    for (const f of new Set([...this.fighters.filter(x => x.hp > 0 && x.team !== 'fighters' && Effects.modifiers(x).flee),
      ...broken])) {
      this.depart(f);
      this.history.push({ type: 'flee', turn: this.turn, actor: f.id, success: true });
    }
  }
  // A band no author waits on the fall of, as its heart is tried (Morale.due): a thinking band once half of it is down;
  // a band of beasts at the first of it fallen, and again at half. Each of it standing makes its morale save.
  private shaken(): Fighter[] {
    const foes = this.terms.morale ? this.fighters.filter(f => f.team !== 'fighters' && f.hp > 0 && !f.summoner) : [];
    // A band of beasts loses heart only where it is skittish (wary); a pack set on to guard holds (Bowle's mastiffs).
    const heart = Parley.heart(this.catalog, foes, !!this.terms.skittish);
    const band = heart ? Morale.due(this.fighters, this.departed, { tested: this.tested, beasts: heart === 'beasts' }) : [];
    return !band.length ? [] : Morale.shaken(band.map(f => ({ f, wisdom: Effects.scores(f).wisdom })),
      { turn: this.turn, events: this.history, dice: this.expressions,
        difficulty: heart === 'beasts' ? Morale.wary : Morale.courage });
  }
  private depart(f: Fighter) {
    for (const g of [f, ...this.fighters.filter(s => s.summoner === f.id)]) {
      this.fighters.splice(this.fighters.indexOf(g), 1);
      if (!g.summoner) { this.departed.push(g); }
    }
  }
  // Whether others of its side are still in the fight and standing, not counting what it summoned.
  private others(f: Fighter): boolean {
    return this.fighters.some(x => x !== f && x.team === f.team && x.hp > 0 && x.summoner !== f.id);
  }
  private advance() {
    do {
      if (this.turn >= this.maxTurns) { this.finish('draw', 'turn-limit'); return; }
      this.cursor++;
      if (this.cursor >= this.order.length) { this.round(); }
      this.turn++;
    } while (!this.actor() || this.actor().hp === 0);
    this.startTurn();
  }
  // Combat.turn's start: cooldowns tick; a creature with noActions loses the turn.
  // A kind's own actions a turn (Orsino's monsterAttacksPerTurn: an owlbear's two, a dragon's three); one for people.
  static actionsOf(f: Fighter): number { return FighterBody.of(f)?.actions ?? 1; }
  private startTurn() {
    while (!this.outcome) {
      // Whatever is drawn in a turn is drawn from its drawer's own stream for the round (OR-6302).
      const actor = this.actor(); this.expressions.keyed(`${this.rounds}:${this.draws.of(actor.id)}`);
      for (const id of Object.keys(actor.cooldowns)) { actor.cooldowns[id] = Math.max(0, actor.cooldowns[id]! - 1); }
      // Its turn has come: what others laid on it tells on it now, and runs down from here.
      // And a barrier it put up is down (see Pools).
      for (const s of actor.statuses) { delete s.waits; delete s.barrier; }
      this.standDown(actor);
      this.finishIfEliminated();
      if (this.outcome) { return; }
      if (actor.hp > 0 && !actor.statuses.some(s => Effects.skips(s.id))) {
        this.actions = Math.max(1, Battle.actionsOf(actor) + (Effects.modifiers(actor).extraAttacksPerTurn ?? 0));
        this.impulsive(actor);
        return;
      }
      // A creature that loses its turn loses the blow it was winding up.
      if (actor.windup) { HeavyBlow.lose(actor, this.kit, this.context()); }
      this.history.push({ type: 'skip', turn: this.turn, actor: actor.id, ...ShakingOff.tick(actor, this.context(actor)) });
      if (this.turn >= this.maxTurns) { this.finish('draw', 'turn-limit'); return; }
      do {
        this.cursor++;
        if (this.cursor >= this.order.length) { this.round(); }
        this.turn++;
      } while (!this.actor() || this.actor().hp === 0);
    }
  }
  // A guard stands, over a companion or for oneself, until the guard's own next turn.
  private standDown(guard: Fighter) {
    for (const f of this.fighters) {
      if (!f.statuses.some(s => HeavyBlow.guarding(s, guard))) { continue; }
      f.statuses.filter(s => HeavyBlow.guarding(s, guard)).forEach(s => { s.remaining = 0; });
      Effects.expire(f, s => HeavyBlow.guarding(s, guard), this.context());
    }
  }
  private finishIfEliminated() {
    if (this.outcome) { return; }
    const yielded = this.terms.yields
      && Morale.yielded(this.fighters, this.upright, { events: this.history, turn: this.turn });
    if (yielded) { this.finish(yielded, 'yielded'); return; }
    const teams = new Set(this.fighters.filter(f => f.hp > 0).map(f => f.team));
    if (teams.size < 2) { this.finish(teams.values().next().value ?? 'draw', this.broke ? 'routed' : 'elimination'); }
  }
  private finish(outcome: Outcome, reason: Extract<CombatEvent, { type: 'end' }>['reason'], fled?: { actor: string; team: Team }) {
    this.outcome = outcome; const end = { turn: this.turn, outcome, reason, ...fled ? { fled } : {} };
    this.history.push(FightEnd.ended(this.fighters, end, this.history));
  }
}
