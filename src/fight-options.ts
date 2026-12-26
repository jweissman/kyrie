import { Metamagic } from './rules/metamagic';
import { ApparentTime } from './apparent-time';
import type { ArenaAbility } from 'kyr-lang';
import type { ItemCatalog } from './item-catalog';
import type { Command, Fighter } from './model';
import type { BattleAbilities } from './battle-abilities';
import { Effects } from './effects';
import { Parley } from './parley';
import { Summoning } from './summoning';
import { Fighting } from './rules/fighting';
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
  constructor(private readonly kit: BattleAbilities) {}
  // What a creature may do: the abilities it knows plus melee or ranged from its weapon (Orsino's validActions),
  // except a spell or levelled skill above ⌈level / 2⌉, a spell without a slot or under noSpellcasting, an ability on
  // cooldown, one whose condition (a status, an intercepting weapon) is unmet, or a power whose doing is the world's
  // (Empathy: Ability.world), which does nothing in a fight. A compelled creature must use its
  // compelled ability; a taunted one must target its taunter.
  usable(actor: Fighter, at: Standing): ArenaAbility[] {
    // Orsino's pcTurn also offers every player-side combatant Wait and Flee.
    const forms = Metamagic.choices(actor);
    if (ApparentTime.held(actor)) {
      return this.kit.listed([...new Set([...actor.abilities, ...forms, 'wait'])]).filter(a =>
        FightOptions.ready(actor, a, at.fighters) && ApparentTime.allows(a, actor, actor));
    }
    const known = [...actor.abilities, ...forms, FightOptions.armed(actor),
      ...actor.team === 'fighters' ? ['wait', 'flee', ...Parley.heard(at.catalog, at.fighters, at.departed, at.bout)
        ? [Parley.id] : []] : []];
    const usable = this.kit.listed(actor.id, known).filter(a => FightOptions.ready(actor, a, at.fighters));
    for (const s of actor.statuses) {
      const { compel } = Effects.status(s.id), only = compel ? usable.filter(a => a.id === compel) : [];
      if (only.length) { return only; }
    }
    return usable;
  }
  // Its plain blow, by the weapon in hand.
  private static armed(actor: Fighter): string { return actor.equipment?.weapon?.missile ? 'ranged' : 'melee'; }
  private static ready(actor: Fighter, a: ArenaAbility, fighters: Fighter[]): boolean {
    return !a.world && Spellcasting.affordable(actor, a)
      && !(actor.summoner && a.effects.some(e => e.kind === 'summon' || e.kind === 'travel'))
      // One of a band gathers a heavy blow at a time (HeavyBlow), so that there is one thing coming to answer.
      && !(a.windup && !actor.windup && fighters.some(f => f.windup && f.hp > 0 && f.team === actor.team))
      && (!Summoning.calls(a) || Summoning.mayCall(actor, fighters))
      && !(actor.cooldowns[Metamagic.original(a.id)] ?? 0)
      && (a.spell ? Metamagic.slot(a) : a.level ?? 0) <= Fighting.maxSpellLevel(actor.level)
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
      for (const target of FightOptions.held(ability, actor, at.fighters, Targeting.aimed(ability.effects, reach))) {
        commands.push({ actor: actor.id, ability: ability.id, target: target.id });
      }
    }
    const forced = taunters.length ? commands.filter(c => taunters.includes(c.target)) : [];
    // One who can do nothing it would (charmed by the only foe there is, and set to charge at it) lets its turn go.
    return forced.length ? forced : commands.length ? commands : [{ actor: actor.id, ability: 'wait', target: actor.id }];
  }
  // Where an ability can be aimed. reached: whom each kind of target comes to for this actor as the fight stands,
  // worked out once for all it could do (none, for one ability alone).
  private static aimed(ability: ArenaAbility, actor: Fighter, fighters: Fighter[], reached?: Reached): Fighter[] {
    const selected = ability.effects.filter(effect => Targeting.selected(effect.target));
    // Whom each effect reaches, of the kind it needs (see Targeting.reach).
    // In a burst the primary damage may reach more creatures than a rider. Check the zone below.
    const spread = Positions.area(ability) && ability.effects.every(e => Positions.spread(e));
    const reach = Targeting.reach(spread ? [] : ability.effects, actor, fighters, reached);
    if (!reach) { return []; }
    // An area is aimed at a place a foe stands in, by the first foe there (see Positions).
    const targets = selected.length ? fighters.filter(t => selected.every(e => reach.get(e)!.has(t.id)))
      : Positions.aims(actor, fighters, ability);
    if (ApparentTime.held(actor)) { return targets.filter(t => ApparentTime.allows(ability, actor, t)); }
    const channel = actor.channel;
    if (channel?.spell === ability.id) { return targets.filter(t => !channel.targets.includes(t.id)); }
    return HitDicePool.aims(ability, actor, FightOptions.placed(actor, ability) ? targets
      : targets.filter(t => FightOptions.open(t, ability)), fighters);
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
    if (!target || !FightOptions.ready(actor, a, at.fighters)) { return undefined; }
    const aimable = Targeting.aimable(a.effects, actor, target, at.fighters);
    return aimable !== false && FightOptions.held(a, actor, at.fighters, aimable && [target]).includes(target)
      ? true : undefined;
  }
}
