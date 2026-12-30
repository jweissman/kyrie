import { Volley } from './rules/volley';
import { Metamagic } from './rules/metamagic';
import { AbilityShape } from './rules/ability-shape';
import { ApparentTime } from './apparent-time';
import type { ArenaAbility } from 'kyr-lang';
import type { ItemCatalog } from './item-catalog';
import type { Command, Fighter } from './model';
import type { BattleAbilities } from './battle-abilities';
import { Effects, type EffectContext } from './effects';
import { Parley } from './parley';
import { Summoning } from './summoning';
import { HitDicePool } from './rules/hit-dice-pool';
import { Positions } from './rules/positions';
import { Reach } from './rules/reach';
import { Spellcasting } from './rules/spellcasting';
import { Targeting } from './rules/targeting';

// A fight as it stands, to read what anyone in it could do: who stands in it, how many have left it, whether it is a
// bout, and the kinds of thing it is fought with.
export interface Standing { fighters: Fighter[]; catalog: ItemCatalog; departed: number; bout: boolean }
// What a creature could do in a fight as it stands, and whether one thing in particular is among it. A fight asks the
// second far more often than the first (whether each blow meant still can be struck, after every act), and had worked
// out all a creature could do each time to answer it: a quarter of a forecast's fights (OR-10391).
export class FightOptions {
  // A creature acting at random (Orsino's randomActions) falls on one of the things it could do: never on getting away,
  // which a mind gone astray does not happen into (a confused pike had fled the company that was killing it).
  static impulse(actor: Fighter, commands: () => readonly Command[],
    plain: (list: readonly Command[]) => readonly Command[], context: EffectContext) {
    if (!Effects.modifiers(actor).randomActions) { return; }
    const legal = commands().filter((c, _, all) => c.ability !== 'flee' || all.every(x => x.ability === 'flee'));
    if (!legal.length) { return; }
    const own = plain(legal);
    const chosen = own[context.expressions!.number(`1d${own.length}`) - 1]!;
    context.events.push({ type: 'random', turn: context.turn, actor: actor.id });
    return chosen;
  }
  constructor(private readonly kit: BattleAbilities, private readonly areas?: { contains(id: string): boolean }) {}
  static control(f?: Fighter): boolean {
    if (!f) { return false; }
    const m = Effects.modifiers(f);
    return m.controlledActions ? f.team !== 'fighters' : f.team === 'fighters' && !m.changeAllegiance;
  }
  // What a creature may do: the abilities it knows plus melee or ranged from its weapon (Orsino's validActions),
  // except a spell or levelled skill above ⌈level / 2⌉, a spell without a slot or under noSpellcasting, an ability on
  // cooldown, one whose condition (a status, an intercepting weapon) is unmet, or a power whose doing is the world's
  // (Empathy: Ability.world), which does nothing in a fight. A compelled creature must use its
  // compelled ability; a taunted one must target its taunter.
  usable(actor: Fighter, at: Standing): ArenaAbility[] {
    // Orsino's pcTurn also offers every player-side combatant Wait and Flee.
    const forms = Metamagic.choices(actor);
    if (actor.channel?.holding) { forms.push(Spellcasting.maintain); }
    if (Targeting.ethereal(actor)) { forms.push('return_to_matter'); }
    if (ApparentTime.held(actor)) {
      return this.kit.listed(actor.id, [...actor.abilities, ...forms, 'wait']).filter(a =>
        this.ready(actor, a, at.fighters) && ApparentTime.allows(a, actor, actor));
    }
    const known = [...actor.abilities, ...forms, FightOptions.armed(actor),
      ...actor.team === 'fighters' ? ['wait', 'flee', ...Parley.heard(at.catalog, at.fighters, at.departed, at.bout)
        ? [Parley.id] : []] : []];
    // A summons that cannot be cast now can call none of its sixty kinds: asked once of the spell, which stands before
    // them.
    const listed = this.kit.listed(actor.id, known), shut = forms.length ? new Set<string>() : undefined;
    const usable: ArenaAbility[] = [];
    for (const a of listed) {
      const { of } = AbilityShape.of(a);
      if (of && shut?.has(of)) { continue; }
      if (this.ready(actor, a, at.fighters)) { usable.push(a); } else { shut?.add(a.id); }
    }
    for (const s of actor.statuses) {
      const { compel } = Effects.status(s.id), only = compel ? usable.filter(a => a.id === compel) : [];
      if (only.length) { return only; }
    }
    return usable;
  }
  // Its plain blow, by the weapon in hand.
  private static armed(actor: Fighter): string { return actor.equipment?.weapon?.missile ? 'ranged' : 'melee'; }
  immediate(actor: Fighter, fighters: Fighter[]): boolean {
    const a = this.kit.get('celerity');
    return !!a && actor.abilities.includes(a.id) && this.ready(actor, a, fighters, true);
  }
  private ready(actor: Fighter, a: ArenaAbility, fighters: Fighter[], immediate = false): boolean {
    const id = Metamagic.original(a.id);
    if (actor.stowed && actor.abilitySources?.[id]) { return false; }
    if (!immediate && id === 'celerity') { return false; }
    if (a.id === Spellcasting.maintain && !Spellcasting.holding(actor, fighters)
      && !(actor.channel?.holding && this.areas?.contains(actor.channel.holding))) { return false; }
    return !a.world && !(actor.cooldowns[id] ?? 0) && Spellcasting.affordable(actor, a)
      && !(actor.summoner && AbilityShape.of(a).brings)
      // One of a band gathers a heavy blow at a time (HeavyBlow), so that there is one thing coming to answer.
      && !(a.windup && !actor.windup && fighters.some(f => f.windup && f.hp > 0 && f.team === actor.team))
      && (!AbilityShape.of(a).calls || Summoning.mayCall(actor, fighters))
      && Spellcasting.withinLevel(actor, a)
      && !(a.spell && Effects.modifiers(actor).noSpellcasting)
      && (FightOptions.placed(actor, a)
        || fighters.some(f => f.hp > 0 && f.team !== actor.team && FightOptions.open(f, a)))
      && (!a.requires?.notStatus || !actor.statuses.some(s => s.id === a.requires!.notStatus))
      && (!a.requires?.interceptWeapon || actor.equipment?.weapon?.intercept === true)
      && (!actor.stock?.[a.id] || actor.stock[a.id]!.length > 0);
  }
  // Whether its user holds the status it needs, if any; and whether one it is aimed at is under a condition that serves
  // instead (requires.orEnemy).
  static placed(actor: Fighter, a: ArenaAbility): boolean {
    return !a.requires?.status || actor.statuses.some(s => s.id === a.requires!.status);
  }
  static open(target: Fighter, a: ArenaAbility): boolean {
    return target.statuses.some(s => !!a.requires?.orEnemy?.includes(s.id));
  }
  commands(actor: Fighter, at: Standing): Command[] {
    const taunters = actor.statuses.filter(s => s.by && Effects.status(s.id).forceTarget)
      .map(s => s.by!).filter(id => at.fighters.some(f => f.id === id && f.hp > 0));
    const reach = new Reach(actor, at.fighters), commands: Command[] = [];
    for (const ability of this.usable(actor, at)) {
      for (const target of FightOptions.held(ability, actor, at.fighters,
        Targeting.aimed(FightOptions.aiming(ability), reach))) {
        commands.push({ actor: actor.id, ability: ability.id, target: target.id });
      }
    }
    const forced = taunters.length ? commands.filter(c => taunters.includes(c.target)) : [];
    // One who can do nothing it would (charmed by the only foe there is, and set to charge at it) lets its turn go.
    return forced.length ? forced : commands.length ? commands : [{ actor: actor.id, ability: 'wait', target: actor.id }];
  }
  // The effects that say whom an ability can be aimed at. In a burst the first harm may reach more creatures than what
  // rides on it: it is aimed at a place, and who stands there is asked below (HitDicePool.aims).
  private static aiming(ability: ArenaAbility): ArenaAbility['effects'] { return AbilityShape.of(ability).aiming; }
  // Where an ability can be aimed, of those its effects reach (Targeting.aimed). An area is aimed at a place a foe
  // stands in, by the first foe there (see Positions).
  private static held(ability: ArenaAbility, actor: Fighter, fighters: Fighter[],
    aimed: readonly Fighter[] = Positions.aims(actor, fighters, ability)): readonly Fighter[] {
    const shot = ability.effects[0];
    if (shot?.splitVolley && !Volley.canSplit(shot, actor, fighters)) { return []; }
    if (AbilityShape.of(ability).lays.some(id => Effects.status(id).confined)
      && !fighters.some(f => f !== actor && f.team === actor.team && f.hp > 0 && !Targeting.confined(f))) { return []; }
    if (ApparentTime.held(actor)) { return aimed.filter(t => ApparentTime.allows(ability, actor, t)); }
    const { channel } = actor;
    if (channel?.spell === ability.id && !channel.holding) {
      return aimed.filter(t => !channel.targets.includes(t.id));
    }
    return HitDicePool.aims(ability, actor, FightOptions.placed(actor, ability) ? aimed
      : aimed.filter(t => FightOptions.open(t, ability)), fighters);
  }
  // Whether a command is among those its actor could give now, read of that command alone where nothing the actor is
  // under turns what it could do on the rest (compelled to one act, or taunted onto one foe): true says it is one of
  // commands, always; undefined, that only the whole list can say.
  stands(command: Command, actor: Fighter, at: Standing): true | undefined {
    const a = this.kit.get(command.ability);
    if (!a || !(actor.abilities.includes(a.id) || a.id === FightOptions.armed(actor))
      || actor.statuses.some(s => { const held = Effects.status(s.id); return !!held.compel || !!held.forceTarget; })) {
      return undefined;
    }
    const target = at.fighters.find(f => f.id === command.target);
    if (!target || !this.ready(actor, a, at.fighters)) { return undefined; }
    if (Positions.area(a) && !Targeting.reaches(actor, target)) { return undefined; }
    const aimable = Targeting.aimable(FightOptions.aiming(a), actor, target, at.fighters);
    return aimable !== false && FightOptions.held(a, actor, at.fighters, aimable && [target]).includes(target)
      ? true : undefined;
  }
}
