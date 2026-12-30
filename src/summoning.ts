import { ShakingOff } from './rules/shaking-off';
import { SpellResistance } from './rules/spell-resistance';
import { SavingThrows } from './rules/saving-throws';
import { Fighting } from './rules/fighting';
import { Lasting } from './rules/lasting';
import { Effecting } from './rules/effecting';
import { ItemCatalog } from './item-catalog';
import { ProperNames } from './rules/proper-names';
import { Bestiary } from './ports/bestiary';
import { RuleConstants } from './ports/rule-constants';
import type { ArenaAbility, Effect } from 'kyr-lang';
import type { EffectContext } from './effects';
import type { Fighter } from './model';

type Summon = Extract<Effect, { kind: 'summon' }>;

// Orsino's summoning (Ability summon and Commands.handleSummon): the creatures come at the summoner's call, fight on
// its side and belong to it; a summoner holds at most 3 + level / 3 of them, and calling more sends the oldest away.
// They are the fight's alone: none outlasts it.
export class Summoning {
  // What a call for one of the caller's own names (Kyr's own; no kind of creature): another of its kind, or of its
  // people a first-level thief, as the robbers and the goblins a chief leads are (one with no calling, of a people who
  // are no thieves). Against the robbers' captain one with no calling, of three hit points, was not worth the two turns
  // the call took, and one of his own calling was too much for a pair (scripts/fight-asks.ts, 25 December).
  static readonly kin = 'kin';
  // A foe's call, gathered as a heavy blow is (HeavyBlow; OR-11142), and answered as the next round opens.
  static calls(ability: Pick<ArenaAbility, 'windup' | 'effects'>): boolean {
    return !!ability.windup && ability.effects.some(e => e.kind === 'summon');
  }
  // Whether one may call now: a band is answered once in a fight, and one that came at a call calls nobody.
  static mayCall(actor: Fighter, fighters: readonly Fighter[]): boolean {
    return !actor.summoner && !fighters.some(f => f.team === actor.team && f.summoner);
  }
  // Whether one would: before any blow, where its side is the fewer, and at least this many of it stand, itself among
  // them. One alone gathers its blow instead: whoever called was struck, as they would have been anyway, so that its
  // call changed what there was to do on one turn in a hundred, and a blow gathered, on one in two; the call of one of
  // three, against four, on nine in ten: whether to leave a hurt foe for the one who calls (measured with
  // scripts/fight-asks.ts's reading, 25 December).
  static readonly band = 3;
  static wouldCall(actor: Fighter, fighters: readonly Fighter[]): boolean {
    const standing = fighters.filter(f => f.hp > 0), own = standing.filter(f => f.team === actor.team).length;
    return own >= this.band && own < standing.length - own;
  }
  static limit(owner: Fighter): number {
    const { base, perLevels } = RuleConstants.combat.summons;
    return base + Math.floor(owner.level / perLevels);
  }
  // The same witness disbelieves all further blows from this particular shadow.
  static harm(target: Fighter, amount: number, context: EffectContext) {
    const shadow = context.actor?.shadow;
    if (!shadow || context.reflected || context.actor === target) { return amount; }
    if (!Object.hasOwn(shadow.resistance, target.id)) {
      const actor = context.fighters.find(f => f.id === context.actor?.summoner);
      const success = SpellResistance.check(target, { ...context, actor,
        castingLevel: shadow.castingLevel, spellProfile: undefined });
      if (success !== undefined) { shadow.resistance[target.id] = success; }
    }
    if (shadow.resistance[target.id] === false) { return; }
    if (!Object.hasOwn(shadow.disbelief, target.id)) {
      shadow.disbelief[target.id] = Effecting.given.save(target, 'will', shadow.difficulty, { ...context, spell: true });
    }
    const saved = shadow.disbelief[target.id];
    return saved ? Math.floor(amount * shadow.percent / 100) : amount;
  }
  private static difficulty(owner: Fighter, context: EffectContext) {
    const values = Effecting.given.context(owner, context.castingLevel);
    return SavingThrows.difficulty(context.spellProfile!.level, values);
  }
  // One service, fighting alongside the caller. Refusal spends the spell without adding a combatant.
  private static agrees(owner: Fighter, called: Fighter, context: EffectContext) {
    if (Effecting.given.save(called, 'will', this.difficulty(owner, context), context)) { return false; }
    const dice = context.expressions!, die = dice.number('1d20');
    const modifier = Fighting.statMod(Effecting.given.scores(owner).charisma), rolled = die + modifier;
    const difficulty = dice.number('1d20') + Fighting.statMod(Effecting.given.scores(called).charisma);
    const success = die !== 1 && rolled > difficulty;
    context.events.push({ type: 'check', turn: context.turn, actor: owner.id, skill: 'bargain', stat: 'charisma',
      die, modifier, rolled, difficulty, success });
    return success;
  }
  static call(effect: Summon, owner: Fighter, context: EffectContext) {
    const expressions = context.expressions!;
    const rounds = effect.duration === undefined ? undefined : Lasting.laid(effect.duration, expressions,
      Effecting.given.context(owner, context.castingLevel));
    if (rounds === 0) { return; }
    const count = effect.amount ? Math.max(0, expressions.amount(effect.amount,
      Effecting.given.context(owner, context.castingLevel))) : 1;
    const resistance: Record<string, boolean> = Object.create(null);
    for (let i = 0; i < count; i++) {
      const pool = Summoning.pool(effect, owner);
      const drawn = pool[pool.length > 1 ? expressions.number(`1d${pool.length}`) - 1 : 0]!;
      // A companion (a call answered by the beasts of the summoner's people: Orsino's byAncestry) is the summoner's
      // own: the first to answer, from the animals of the country, comes every time after, by its name. Each call
      // had drawn a new one, so that a ranger's "Bram" with a gnawing bite was "Ada" with mandibles in the next fight
      // (cold play 2, CL-11). The die is thrown all the same, so the fight's dice fall as they did.
      // One of it at a time: called again while it stands, another answers, as any would.
      const companion = !!effect.byAncestry && count === 1;
      const standing = context.fighters.some(f => f.summoner === owner.id && f.hp > 0
        && f.name === owner.companion?.name);
      const kept = companion && !standing ? owner.companion : undefined;
      const species = kept?.raceId ?? drawn, id = Summoning.fresh(context);
      const made = Summoning.made(species, id, owner, { context, level: effect.level });
      const creature = { ...made, ...kept ? { name: kept.name } : {}, summoner: owner.id,
        ...rounds ? { summonedRounds: rounds } : {} };
      // The called creature shares the darkness of the ground, with its own senses.
      const dark = owner.statuses.find(s => s.id === 'in_the_dark' && s.source === 'encounter');
      if (dark) { creature.statuses.push({ ...dark }); }
      const spell = context.spellProfile;
      if (spell?.bargain && !this.agrees(owner, creature, context)) { continue; }
      if (spell?.shadow) {
        creature.hp = creature.maxHp = Math.max(1, Math.floor(creature.maxHp * spell.shadow / 100));
        creature.shadow = { percent: spell.shadow, disbelief: Object.create(null), resistance,
          castingLevel: Effecting.given.context(owner, context.castingLevel).castingLevel ?? owner.level,
          difficulty: this.difficulty(owner, context) };
      }
      if (companion && !owner.companion) { owner.companion = { raceId: species, name: made.name }; }
      context.fighters.push(creature);
      context.events.push({ type: 'summon', turn: context.turn, actor: owner.id, target: id, detail: creature.name });
    }
    Summoning.trim(owner, context);
  }
  // One called. What a foe calls is known by its kind as the rest of its band is, by a name of its own only where all
  // of its kind have one (ProperNames); one of a people, by what it was set to do, for whoever leads them.
  private static made(species: string, id: string, owner: Fighter,
    { context, level }: { context: EffectContext; level: number | undefined }): Fighter {
    const kind = species === Summoning.kin ? owner.raceId : species, foe = owner.team !== 'fighters';
    if (!Bestiary.isSpecies(kind)) {
      const calling = ItemCatalog.canon.ancestry(kind)?.classes.includes('thief') ? 'thief' : 'commoner';
      return { ...context.content.character(calling, id, owner.team, kind as Fighter['raceId']), name: 'the lookout' };
    }
    const made = context.content.creature(kind, id, owner.team, level);
    return foe && !ProperNames.bears(Bestiary.creature(kind)) ? { ...made, name: `the ${Bestiary.creature(kind).name.toLowerCase()}` } : made;
  }
  // What answers a call where the fight is (the owner, 6 November: a ranger calls the animals of the country): of those
  // it could call, the ones that live there; a call of animals any of the catalog's wild animals that live there (an
  // animal added by its record answers in its own country); where none does, any it could call.
  static pool(effect: Summon, owner: Fighter): string[] {
    const called = effect.byAncestry?.[owner.raceId] ?? effect.from ?? [effect.creature];
    const here = Summoning.habitat(owner.environment);
    // One creature named by itself is that creature, wherever the fight is.
    if (!here || (!effect.from && !effect.byAncestry)) { return called; }
    const animals = called.every(id => Bestiary.isSpecies(id) && Bestiary.creature(id).kind === 'animal');
    const wild = animals && !effect.duration ? Bestiary.catalogued.filter(id => Bestiary.creature(id).kind === 'animal' && Summoning.lives(id, here)
      && Bestiary.temperament(id) !== 'tame' && !Bestiary.creature(id).variantOf) : [];
    const local = [...new Set([...called.filter(id => Summoning.lives(id, here)), ...wild])];
    return local.length ? local : called;
  }
  private static lives(id: string, here: string): boolean {
    return Bestiary.isSpecies(id) && !!Bestiary.creature(id).habitats?.includes(here);
  }
  // The kind of country a fight's ground is (Orsino's environment: a town, a cave, the region's terrain).
  static habitat(environment?: string): string | undefined {
    if (!environment) { return undefined; }
    if (environment === 'urban') { return 'settlement'; }
    return Object.entries(Bestiary.habitats).find(([id, h]) => id === environment || h.terrains?.includes(environment)
      || h.sites?.includes(environment))?.[0];
  }
  // A timed summons can be sent home early. A companion or an answering band stays.
  static dismiss(f: Fighter, context: EffectContext) {
    if (!f.summoner || f.summonedRounds === undefined || !ShakingOff.depart(f, context)) { return; }
    context.events.push({ type: 'dismiss', turn: context.turn, actor: f.summoner, target: f.id, detail: f.name });
  }
  // Summons enter the next initiative roll. A one-round ally gets that round in full.
  static tick(context: EffectContext) {
    for (const f of [...context.fighters]) {
      if (f.summonedRounds === undefined || !f.summoner || f.hp <= 0 || f.summonedRounds-- > 0) { continue; }
      this.dismiss(f, context);
    }
  }
  // Past the limit the oldest go back whence they came, and leave the fight.
  static trim(owner: Fighter, context: EffectContext) {
    const owned = context.fighters.filter(f => f.summoner === owner.id && f.hp > 0);
    for (const gone of owned.slice(0, Math.max(0, owned.length - Summoning.limit(owner)))) {
      if (!ShakingOff.depart(gone, context)) { continue; }
      context.events.push({ type: 'dismiss', turn: context.turn, actor: owner.id, target: gone.id, detail: gone.name });
    }
  }
  // An id no creature in this fight has had (one called after the oldest was sent away took the id of one still
  // fighting: the architecture review's A22).
  private static fresh(context: EffectContext): string {
    const had = new Set([...context.fighters.map(f => f.id),
      ...context.events.flatMap(e => e.type === 'summon' ? [e.target] : [])]);
    let n = context.fighters.length;
    while (had.has(`summon-${n}-${context.turn}`)) { n++; }
    return `summon-${n}-${context.turn}`;
  }
}
