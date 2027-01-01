import type { ArenaAbility } from 'kyr-lang';
import { AbilityUse } from './ability-use';
import { Content } from './content';
import { Effects } from './effects';
import { Holding } from './holding';
import type { ItemCatalog } from './item-catalog';
import type { EffectContext } from './effect-context';
import type { BattleState, CombatEvent, Command, Fighter, Team } from './model';
import { Parley } from './parley';
import { Reckoned, type Threat } from './reckoned';
import { Spreads, type Spread } from './rules/spread';
import { Summoning } from './summoning';

interface Kit { get(id: string): ArenaAbility | undefined }
// A heavy blow (an ability with a windup), and what answers it (OR-3304; DR-383's "Fights are dull"). A foe gathers one
// as a round opens, one of a band at a time, and it lands as the next opens, so that each of the company has one turn
// between to answer it:
// - whoever it is aimed at guards (a condition that braces), or another who is braced stands in front of them: it is
//   turned, and leaves the striker open;
// - harm that comes to a quarter of the striker's strength before it lands, by one act or by several, or an act that
//   costs it its turn, breaks it (by one act alone, until 25 December: of the robbers' captain, with thirty hit points,
//   none of a first-level company could do it, so that there was nothing to choose);
// - someone else goads the striker (a condition that forces its target): it turns on them, and the blow is lost;
// - left alone, it lands whole.
// A foe gathers a call the same way (an ability with a windup that summons: OR-11142): nothing is aimed at the company,
// so that no guard answers it. It is broken as a blow is, or another joins the fight.
// Another of the band that can guard a companion stands in front of whoever gathers either (OR-11143): until the
// guard's next turn, what is aimed at the one gathering finds the guard, unless it falls on more than one of them, or
// the guard is down or cannot act.
// Kyr's own rule: the SRD's nearest are total defense and the concentration a blow breaks.
export class HeavyBlow {
  // The harm that breaks a blow is this share of the striker's whole strength, less what it has taken since it began,
  // or all it has left.
  static readonly share = 4;
  static need(foe: Pick<Fighter, 'hp' | 'maxHp' | 'windup'>): number {
    return Math.min(foe.hp, Math.max(1, Math.ceil(foe.maxHp / HeavyBlow.share) - (foe.windup?.taken ?? 0)));
  }
  // A new target means a new windup, even when the attack has the same name.
  static lands(actor: Fighter, command: Command): boolean {
    const held = actor.windup;
    return !!held && actor.id === command.actor && held.actor === command.actor
      && held.ability === command.ability && held.target === command.target;
  }
  static braced(f: Fighter): boolean { return f.statuses.some(s => Effects.status(s.id).braces); }
  // Those of the other side with a blow gathered.
  static gathering(fighters: readonly Fighter[], against: Team): Fighter[] {
    return fighters.filter(f => f.windup && f.hp > 0 && f.team !== against);
  }
  // Whose turn it is of a band to gather one this round: nobody's while one is gathered.
  static next(band: readonly Fighter[], kit: Kit, round: number): Fighter | undefined {
    if (band.some(f => f.windup)) { return undefined; }
    const able = band.filter(f => f.abilities.some(id => kit.get(id)?.windup && !f.cooldowns[id]));
    return able[round % (able.length || 1)];
  }
  // What one whose turn it is to gather could do: a beast, no blow gathered at prey so small that two of its own bites,
  // landing, would bring it down from its whole strength (a wolf at a thief of seven hit points). The gathered blow
  // takes as long as those two and may be broken or guarded besides, so that a thief alone beat packs that gather the
  // oftener for it (test/lone-thief-bands). A chief or the dead gather at anyone: it is their manner, and something for
  // the smallest to answer.
  static worthwhile(legal: readonly Command[], striker: Fighter, fighters: readonly Fighter[], catalog: ItemCatalog):
    readonly Command[] {
    if (!Parley.beast(catalog, striker)) { return legal; }
    const known = new Reckoned(striker);
    return legal.filter(c => {
      const ability = Content.ability(c.ability), target = fighters.find(f => f.id === c.target);
      return !ability?.windup || !target || Summoning.calls(ability) || target.maxHp > 2 * known.harm(target);
    });
  }
  // Who of a band stands in front of the one that means to gather a blow or a call, and how: the stoutest that can, if
  // any can. legal: what each could do.
  static screen(gatherer: Fighter | undefined, band: readonly Fighter[], legal: (f: Fighter) => readonly Command[]):
    Command[] {
    return !gatherer ? [] : band.filter(f => f !== gatherer).sort((a, b) => b.hp - a.hp).flatMap(f => legal(f)
      .find(c => c.target === gatherer.id && HeavyBlow.screens(Content.ability(c.ability))) ?? []).slice(0, 1);
  }
  static screens(ability: ArenaAbility | undefined): boolean {
    return !!ability?.effects.some(e => e.kind === 'apply' && e.target === 'ally' && Effects.status(e.status).guard);
  }
  // The harm an act's events did one fighter, by anyone but itself.
  static harm(events: readonly CombatEvent[], foe: string): number {
    return events.reduce((n, e) => n + (e.type === 'damage' && e.target === foe && e.actor !== foe ? e.amount : 0), 0);
  }
  private static thrown(f: Fighter, fighters: readonly Fighter[], events: readonly CombatEvent[]): boolean {
    return events.some(e => e.type === 'shift' && e.target === f.id && e.detail === 'rear'
      && fighters.some(x => x.id === e.actor && x.team !== f.team));
  }
  // The harm of one act's events told against each blow gathered, and whose it broke: what a turn lost breaks is broken
  // as the turn is lost (Battle.startTurn).
  // One thrown back out of the press by the other side has lost it, however little the harm.
  static broken(fighters: readonly Fighter[], events: readonly CombatEvent[]): Fighter[] {
    return fighters.filter(f => {
      if (f.windup && f.hp > 0 && HeavyBlow.thrown(f, fighters, events)) { return true; }
      const harm = f.windup && f.hp > 0 ? HeavyBlow.harm(events, f.id) : 0;
      if (harm) { f.windup!.taken = (f.windup!.taken ?? 0) + harm; }
      return harm > 0 && f.windup!.taken! >= Math.ceil(f.maxHp / HeavyBlow.share);
    });
  }
  // Whose gathered blow is aimed at one it can no longer strike, goaded by another; and by whom.
  static goaded(fighters: readonly Fighter[]): { foe: Fighter; by: string }[] {
    return fighters.filter(f => f.windup && f.hp > 0).flatMap(foe => {
      const by = foe.statuses.filter(s => s.by && Effects.status(s.id).forceTarget
        && fighters.some(x => x.id === s.by && x.hp > 0)).map(s => s.by!);
      return by.length && !by.includes(foe.windup!.target) ? [{ foe, by: by.at(-1)! }] : [];
    });
  }
  // A blow being gathered is lost, and is as long in coming again as one landed. by: who goaded it away, if anyone did.
  static lose(f: Fighter, kit: Kit, context: EffectContext, by?: string): void {
    const { ability: id, target } = f.windup!, ability = kit.get(id);
    context.events.push({ type: 'interrupt', turn: context.turn, actor: f.id, target, detail: ability?.name ?? id,
      ...by ? { by } : {} });
    f.cooldowns[id] = (ability?.cooldown ?? 0) + 1;
    delete f.windup;
  }
  // One that met a guard, whether it landed or not, leaves its striker open until the round ends. start: where the
  // blow's events began.
  static overreached(striker: Fighter, start: number, context: EffectContext): void {
    const met = context.events.slice(start).some(e => e.type === 'attack' && e.actor === striker.id
      && context.fighters.some(f => f.id === e.target && HeavyBlow.braced(f)));
    if (met && striker.hp > 0) {
      Effects.condition({ kind: 'apply', status: 'overreached', duration: 1, target: 'self' }, striker, context);
    }
  }
  // What a foe could do, less the heavy blows it has not gathered.
  static without(legal: readonly Command[], actor: Fighter | undefined, kit: Kit): readonly Command[] {
    const rest = !actor || actor.team === 'fighters' ? legal
      : legal.filter(c => !kit.get(c.ability)?.windup || this.lands(actor, c));
    return rest.length ? rest : legal;
  }
  // The harm an act of the actor's would do one foe, as its dice fall.
  private static harms(ability: ArenaAbility, known: Reckoned, foe: Fighter): Spread {
    return ability.effects.reduce<Spread>((s, e) => {
      if (e.kind === 'attack') { return Spreads.add(s, HeavyBlow.blow(known, foe)); }
      if (e.kind !== 'damage' && e.kind !== 'drain') { return s; }
      const most = known.highest(e.amount), least = Math.max(0, Math.round(2 * known.mean(e.amount) - most));
      return Spreads.add(s, Spreads.even(ability.effects.some(x => x.kind === 'attack') ? known.lands(foe)
        : AbilityUse.touchChance(e, known.actor, foe), least, most));
    }, [1]);
  }
  // How much of a blow an act undoes, as its actor may count on: the chance that it breaks it; or, where others of its
  // side are still to act before it lands, half of that and half of how far it goes toward it on the average.
  private static undoes(state: BattleState, ability: ArenaAbility, known: Reckoned, foe: Fighter): number {
    const { actor } = known, breaks = HeavyBlow.breaks(ability, known, foe), need = HeavyBlow.need(foe);
    if (!state.combatants.some(f => f.team === actor.team && f !== actor && f.hp > 0 && state.order?.includes(f.id))) {
      return breaks;
    }
    const toward = HeavyBlow.harms(ability, known, foe).reduce((n, p, harm) => n + p * Math.min(1, harm / need), 0);
    return Math.max(breaks, (breaks + toward) / 2);
  }
  // The chance an act of the actor's breaks the blow a foe has gathered.
  static breaks(ability: ArenaAbility, known: Reckoned, foe: Fighter): number {
    return HeavyBlow.undone(ability, known, foe, HeavyBlow.need(foe));
  }
  // And the chance it stops whatever blow a foe means: a gathered one broken, any other by felling its striker, or by
  // costing them their turn.
  static stops(ability: ArenaAbility, known: Reckoned, foe: Fighter): number {
    return foe.windup ? HeavyBlow.breaks(ability, known, foe) : HeavyBlow.undone(ability, known, foe, foe.hp);
  }
  // need: the harm that undoes it. One goaded loses only what it has gathered: another blow goes for whoever goads it.
  private static undone(ability: ArenaAbility, known: Reckoned, foe: Fighter, need: number): number {
    const spread = HeavyBlow.harms(ability, known, foe);
    const held = ability.effects.reduce((p, e) => e.kind === 'apply' && e.target !== 'self' && (Effects.skips(e.status)
      || (!!foe.windup && Effects.status(e.status).forceTarget && foe.windup.target !== known.actor.id))
      ? Math.max(p, Holding.takes(ability, e, known, foe)) : p, 0);
    return 1 - (1 - Spreads.atLeast(spread, need)) * (1 - held);
  }
  private static blow(known: Reckoned, foe: Fighter): Spread {
    const { actor } = known, dice = { kind: 'deem' as const, expression: Effects.combatant(actor).weapon.damage };
    const most = known.highest(dice), least = Math.max(1, Math.round(2 * known.mean(dice) - most));
    const { lands, harm } = AbilityUse.odds(actor, foe, least);
    return Spreads.even(lands, harm, AbilityUse.odds(actor, foe, most).harm);
  }
  // What a gathered blow would take from the one it is aimed at, as a share of what they have left, by the chance that
  // it lands: one that would fell them weighs half as much again.
  static toll(ability: ArenaAbility, known: Reckoned, target: Fighter): number {
    const { lands } = AbilityUse.odds(known.actor, target, 0);
    const harm = ability.effects.reduce((n, e) => n + (e.kind === 'attack' ? AbilityUse.odds(known.actor, target,
      known.mean({ kind: 'deem', expression: Effects.combatant(known.actor).weapon.damage })).harm
      : e.kind === 'damage' || e.kind === 'drain' ? known.mean(e.amount) : 0), 0);
    return lands * (harm >= target.hp ? 1.5 : harm / target.hp);
  }
  // What one more foe would take, reckoned as two blows of whoever calls it at whichever of the company they would
  // cost the most, as a share of what that one has left.
  static another(by: Reckoned, state: BattleState): number {
    return state.combatants.filter(f => f.hp > 0 && f.team !== by.actor.team)
      .reduce((n, f) => Math.max(n, Math.min(1, 2 * by.blow(f))), 0);
  }
  // What a tenth of the tactics' score stands for is one blow of the actor's own: the share of the foes' strength it
  // would take. A share of its own strength kept is worth three times the same share of theirs taken, within bounds:
  // a guard is paid back besides, by the opening it leaves (measured by scripts/fight-study.ts, 28 December).
  private static worth(state: BattleState, known: Reckoned): number {
    const foes = state.combatants.filter(f => f.team !== known.actor.team && f.hp > 0);
    const left = foes.reduce((n, f) => n + f.hp, 0);
    const blow = foes.reduce((n, f) => Math.max(n, known.blow(f) * f.hp), 0);
    return Math.min(270, Math.max(60, 30 * left / (blow || 1)));
  }
  // What is gathered against the actor's side, each worth what it would cost them: a call answered, or a blow at one
  // of them who is not braced for it.
  private static threats(state: BattleState, known: Reckoned): Threat[] {
    const { team } = known.actor, gathered = HeavyBlow.gathering(state.combatants, team);
    if (!gathered.length) { return []; }
    const worth = HeavyBlow.worth(state, known);
    return gathered.flatMap(foe => {
      const { ability: id, target } = foe.windup!, heavy = Content.ability(id), by = new Reckoned(foe);
      if (heavy && Summoning.calls(heavy)) { return [{ foe, worth: worth * HeavyBlow.another(by, state) }]; }
      const at = state.combatants.find(f => f.id === target);
      return !heavy || !at || at.team !== team || HeavyBlow.braced(at) ? []
        : [{ foe, at, worth: worth * HeavyBlow.toll(heavy, by, at) }];
    });
  }
  static answers(state: BattleState, command: Command, ability: ArenaAbility, known: Reckoned): number {
    const { actor } = known, threats = known.against(() => HeavyBlow.threats(state, known));
    return !threats.length ? 0 : Math.round(threats.reduce((n, { foe, at, worth }) => {
      const over = !!at && (at === actor || (command.target === at.id && HeavyBlow.covers(ability)));
      if (over && HeavyBlow.guards(ability)) { return n + worth; }
      const met = HeavyBlow.falls(ability, command, foe) && !AbilityUse.guard(ability, actor, foe.id, state.combatants);
      return n + worth * (met ? HeavyBlow.undoes(state, ability, known, foe) : 0);
    }, 0));
  }
  static guards(ability: ArenaAbility): boolean {
    return ability.effects.some(e => e.kind === 'apply' && e.target === 'self' && Effects.status(e.status).braces);
  }
  // A guard that stands over a companion too: a blow gathered at them falls on whoever is braced for it.
  static covers(ability: ArenaAbility): boolean {
    return HeavyBlow.guards(ability) && HeavyBlow.screens(ability);
  }
  static falls(ability: ArenaAbility, command: Pick<Command, 'target'>, foe: Fighter): boolean {
    return command.target === foe.id || ability.effects.some(e => ['enemies', 'all'].includes(e.target));
  }
}
