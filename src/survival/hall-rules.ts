import type { ArenaAbility, Effect } from 'kyr-lang';
import { AbilityUse } from '../ability-use';
import { BattleAbilities } from '../battle-abilities';
import { Content } from '../content';
import type { EffectContext } from '../effect-context';
import { Effects } from '../effects';
import { ItemCatalog } from '../item-catalog';
import { KindDefenses } from '../kind-defenses';
import type { CombatEvent, Fighter } from '../model';
import { Muster } from '../muster';
import { RuleConstants } from '../ports/rule-constants';
import { Expressions } from '../rules/expressions';
import { Nonlethal } from '../rules/nonlethal';
import { Shots } from '../rules/shots';
import { ShakingOff } from '../rules/shaking-off';
import { SpellAreas } from '../spell-areas';
import { HallNames } from './hall-names';

// The rules as a hall asks them (DR-667, DR-683): every spell and blow is settled by the code of the game's own fights
// (AbilityUse), and what lasts in rounds runs down by them. Who is near enough to whom is the hall's to say.
export class HallRules {
  readonly fighters: Fighter[];
  // What the rules have said since it was last taken.
  private readonly events: CombatEvent[] = [];
  private readonly kit: BattleAbilities;
  private readonly content: Content;
  private readonly areas = new SpellAreas();
  private round = 0;
  private dice: Expressions;
  private static readonly hook = AbilityUse.hooks.bind(AbilityUse);
  private static readonly lapse = AbilityUse.lapse.bind(AbilityUse);
  // those: who is in the hall first, whose own ways of fighting are among what can be done there.
  constructor(private readonly key: string, those: readonly Fighter[]) {
    this.kit = new BattleAbilities(Muster.armed(Content.abilities, those));
    this.content = new Content(`${key}:summons`);
    this.dice = new Expressions(`${key}:0`);
    this.fighters = [...those];
  }
  // Each throw is keyed by the round, and by who does what, so that what one does never moves another's dice.
  private context(what: string, actor?: Fighter): EffectContext {
    return { ...actor && { actor }, fighters: this.fighters, turn: this.round, events: this.events,
      content: this.content,
      areas: this.areas, abilities: this.kit.ids, retreat: false, location: null, placed: true, wears: true,
      expressions: this.dice.keyed(what), hook: HallRules.hook, lapse: HallRules.lapse };
  }
  static up(f: Fighter): boolean { return f.hp > 0 && !Nonlethal.out(f); }
  // Whether somebody can do anything now: up, and held by nothing.
  static able(f: Fighter): boolean { return this.up(f) && !f.statuses.some(s => Effects.skips(s.id)); }
  // A spell cast, or a blow struck, at one who is in its reach. when: told apart from another of the same round. In a
  // slot a spell is cast again without being spent, which is the one rule that is bent (DR-683).
  does(actor: Fighter, what: string | ArenaAbility, target: string, when: number | string): void {
    const act = typeof what === 'string' ? this.act(what) : what, { id: ability } = act;
    const dice = this.dice.keyed(`${actor.id}:${ability}:${when}`);
    const context = this.context(`${actor.id}:${ability}:${when}`, actor);
    const whom = this.fighters.find(f => f.id === target), wound = whom?.statuses.find(s => s.id === HallNames.wound);
    const was = wound && { ...wound }, from = this.events.length, whole = !!whom && whom.hp >= whom.maxHp;
    AbilityUse.perform(act, target, dice, act.spell ? { ...context, free: true } : context);
    if (whole && whom.id === HallNames.you && whom.hp <= 0) { this.spares(whom, from); }
    if (whom) { this.heals(whom, from, was); }
  }
  // Whoever plays is never felled by one blow with nothing lost before it, and is left with a single point: of 37 runs
  // that a plain hand lost, 4 had ended by one ogre's club, with no time to do anything about it (DR-749).
  private spares(whom: Fighter, from: number): void {
    whom.hp = 1;
    const those = this.events.splice(from).filter(e => e.type !== 'death' || e.actor !== whom.id);
    const last = those.findLast(e => e.type === 'damage' && e.target === whom.id);
    for (const e of those) { this.events.push(e === last && e.type === 'damage' ? { ...e, amount: e.amount - 1, hp: 1 } : e); }
  }
  // By the books whoever saves against a Flaming Sphere has stepped aside of it; here it is as tall as they are and
  // comes on, and so they have half of it (DR-749).
  private static readonly halves = 'flaming_sphere';
  private act(ability: string): ArenaAbility {
    // Or what a thing does that is thrown, by the catalogue.
    const book = this.kit.get(ability) ?? ItemCatalog.canon.use(ability);
    const act = ability === HallRules.halves ? this.halved ??= HallRules.half(book) : book;
    if (!act) { throw new Error(`There is no ${ability} in the rules`); }
    return act;
  }
  private halved?: ArenaAbility;
  private static half(act?: ArenaAbility): ArenaAbility | undefined {
    return act && { ...act, effects: act.effects.map(e => e.kind === 'damage' && e.save
      ? { ...e, save: { ...e.save, success: 'half' } } : e) };
  }
  // The same with so much of its force (Cast.force), and a point of harm at the least.
  weaker(ability: string, force: number): ArenaAbility {
    const act = this.act(ability), less = Math.round(1 / force);
    if (less <= 1) { return act; }
    return this.parts[`${ability}/${less}`] ??= { ...act, effects: act.effects.map(e => Shots.part(e, less, 1)) };
  }
  private readonly parts: Record<string, ArenaAbility> = {};
  // Something drunk, or used in any other way, by whoever has it.
  drinks(actor: Fighter, what: ArenaAbility, when: number): void {
    const key = `${actor.id}:drinks:${when}`;
    AbilityUse.perform(what, actor.id, this.dice.keyed(key), { ...this.context(key, actor), free: true });
  }
  // What a spell does to one whom the hall has found in it, cast at a level: each of its effects in turn, as the rules
  // have it of whoever is in a cloud (SpellAreas).
  falls(actor: Fighter, ability: string, on: Fighter, { when, level, force = 1 }: { when: string; level: number;
    force?: number }): void {
    const act = this.weaker(ability, force);
    for (const effect of act.effects) { this.effect(actor, effect, on, { when: `${ability}:${when}`, level, of: act }); }
  }
  // What a web does to whoever is in it as it burns.
  burns(actor: Fighter, ability: string, on: Fighter, { when, level }: { when: string; level: number }): void {
    const act = this.kit.get(ability), amount = act?.spell?.ignition;
    if (!act || !amount) { throw new Error(`${ability} does not burn`); }
    this.effect(actor, { kind: 'damage', target: 'enemy', damageType: 'fire', amount, triggers: false }, on,
      { when: `${ability}:fire:${when}`, level, of: act });
  }
  // Whether what an ability does is fire.
  burning(ability: string): boolean {
    return this.act(ability).effects.some(e => e.kind === 'damage' && e.damageType === 'fire');
  }
  // What Shatter does to what is of crystal, by the books: a die of six for each level, to ten.
  cracks(actor: Fighter, on: Fighter, { when, level, force = 1 }: { when: string; level: number;
  force?: number }): void {
    const of = this.act('shatter'), effect: Effect = { kind: 'damage', target: 'enemy', damageType: 'sonic', triggers: false,
      amount: { kind: 'deem', expression: 'roll(cappedLevel(10), 6)' } };
    this.effect(actor, Shots.part(effect, Math.round(1 / force), 1), on, { when: `shatter:${when}`, level, of });
  }
  // Fire that has come to somebody from another who burns: they save, as the rules have them do who are harmed by fire,
  // or burn; and whoever fire does nothing to does not.
  kindles(actor: Fighter, on: Fighter, when: string): void {
    if (KindDefenses.told(on).immune.includes('fire')) { return; }
    const { triggerSave: difficulty, triggerTurns: duration } = RuleConstants.combat, context = this.context(`${when}:${on.id}`, actor);
    if (Effects.save(on, Effects.status('burning').saveKind!, difficulty, context)) { return; }
    Effects.condition({ kind: 'apply', status: 'burning', duration, target: 'enemy' }, on, context);
  }
  private effect(actor: Fighter, effect: Effect, on: Fighter, { when, level, of }: { when: string; level: number;
    of: ArenaAbility }): void {
    const what = `${actor.id}:${when}:${on.id}`, context = this.context(what, actor);
    if (!HallRules.up(on)) { return; }
    AbilityUse.effectOn(effect, on, { expressions: this.dice.keyed(what), ability: of.id, context: { ...context,
      spell: true, spellProfile: of.spell, castingLevel: level, spellCastId: what, areas: undefined,
      source: { id: of.id, kind: 'ability' } } });
  }
  // The hall's own rule, and not the game's: what does no more than a single point leaves no wound that bleeds, or the
  // first rat would be the end of whoever plays. One they had already stays as it was.
  private heals(whom: Fighter, from: number, was?: Fighter['statuses'][number]): void {
    const said = this.events.slice(from);
    const harm = said.reduce((n, e) => n + (e.type === 'damage' && e.target === whom.id ? e.amount : 0), 0);
    if (harm > 1 || !said.some(e => e.type === 'status' && e.target === whom.id && e.detail === HallNames.wound)) { return; }
    whom.statuses = whom.statuses.flatMap(s => s.id !== HallNames.wound ? [s] : was ? [was] : []);
    this.events.length = from;
    for (const e of said) { if (e.type !== 'status' || e.detail !== HallNames.wound) { this.events.push(e); } }
  }
  static bleeds(f: Fighter): boolean { return f.statuses.some(s => s.id === HallNames.wound); }
  // A round gone by: what lasts has one round less to last, and what tells on each in a turn has told on them.
  passes(): void {
    this.round++;
    this.dice = new Expressions(`${this.key}:${this.round}`);
    const up = this.fighters.filter(f => HallRules.up(f));
    ShakingOff.round(up, this.context('round'));
    for (const f of up) { this.turn(f); }
  }
  private turn(f: Fighter): void {
    const context = this.context(`${f.id}:turn`);
    for (const s of f.statuses) { delete s.waits; delete s.barrier; }
    KindDefenses.fastHeal(f, context);
    if (HallRules.able(f)) { Effects.turnEnd(f, context); } else { ShakingOff.tick(f, { ...context, actor: f }); }
    Effects.advance(f, 'owner-turn', context);
  }
  // One come into the hall, and one gone from it.
  enters(f: Fighter): void { this.fighters.push(f); }
  leaves(f: Fighter): void { ShakingOff.depart(f, this.context('leaves')); }
  taken(): CombatEvent[] { return this.events.splice(0); }
}
