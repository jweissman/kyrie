import { Battle } from './battle';
import { Effects } from './effects';
import { Expressions } from './rules/expressions';
import { AbilityUse } from './ability-use';
import { HeavyBlow } from './heavy-blow';
import { Tactics } from './tactics';
import type { Fighter } from './model';
import { Spreads, type Spread } from './rules/spread';

type ArenaAbility = Battle['repertoire'][number];

// How likely the other side's declared blows are to bring one of the company down before the company's turn comes
// round again: each blow's chance to land (AbilityUse.odds, as the game's own tactics judge a blow), its weapon's dice
// spread evenly from their least to their most, and a critical at the most a critical can do. The worst its dice can
// do (PressOn.worst) is what pressing on halts for, as a safety rule; this is what a fight says in words. Five rats
// whose bites at their worst came to fifteen had been told "Together they could bring Odile down" beside an offer that
// read "Easily won: Odile reckons they are no match for you" (cold round A1, OR-1851): of rats that land one bite in
// three, for two or three, the chance was well under one in a hundred.
export class Peril {
  // What a fight calls a chance worth saying: one in ten (a blow a company should weigh, not every blow at its worst).
  static readonly worth = 0.1;
  private static readonly reckoner = new Expressions('peril');
  // The chance the blows declared still to land this round on the target, by those striking them, bring it down.
  static chance(battle: Battle, target: Readonly<Fighter>, foes: readonly Readonly<Fighter>[]): number {
    let spread: Spread = [1];
    for (const foe of foes) {
      const meant = Peril.meant(battle, foe);
      const ability = meant && battle.repertoire.find(a => a.id === meant.ability);
      if (!ability || Peril.answered(battle, foe, ability, target)) { continue; }
      const blows = Peril.turn(foe, ability, target);
      const up = Peril.standing(battle, foe);
      spread = Spreads.add(spread, blows.map((p, harm) => p * up + (harm ? 0 : 1 - up)));
    }
    return Spreads.atLeast(spread, target.hp);
  }
  // Whether one turn of a foe's, spent on an ability of its, brings the target down at a chance to say (worth), whoever
  // it means it for and whenever it comes: what stands against the company before the fight is engaged
  // (FightThreshold).
  static fells(foe: Readonly<Fighter>, ability: ArenaAbility, target: Readonly<Fighter>): boolean {
    return Spreads.atLeast(Peril.turn(foe, ability, target), target.hp) >= Peril.worth;
  }
  private static turn(foe: Readonly<Fighter>, ability: ArenaAbility, target: Readonly<Fighter>): Spread {
    return Peril.blows(foe, ability, target).reduce((a, b) => Spreads.add(a, b), Spreads.at(0));
  }
  // How likely a foe is still up to strike at its turn, by the turns of the company's before it: each fells one of
  // those who stand against them, whichever as likely, by their weapon's chance (four bats of one hit point each,
  // waiting behind two of the company, were "no match for you" and "you could fall to the blows coming" in one breath:
  // impatient-presser-v3-8, P87; OR-12806). Not of a blow it winds up, whose warning is for those very turns; nor
  // while the company is told to hold, and strikes no one.
  private static standing(battle: Battle, foe: Readonly<Fighter>): number {
    if (foe.windup || battle.company?.order === 'hold') { return 1; }
    const all = battle.view.combatants.filter(f => f.hp > 0), order = battle.view.order ?? [];
    const against = all.filter(f => f.team === foe.team).length;
    return order.slice(0, Math.max(0, order.indexOf(foe.id))).reduce((up, id) => {
      const ours = all.find(f => f.id === id && f.team !== foe.team);
      return up * (1 - (ours ? Spreads.atLeast(Peril.blow(ours as Fighter, foe as Fighter), foe.hp) / against : 0));
    }, 1);
  }
  // Whether a blow meant for the target no longer finds it: a heavy one it is braced for, or any, with another in front
  // of it ("That could bring Dain down" had stood under a swing Dain was already on guard against).
  private static answered(battle: Battle, foe: Readonly<Fighter>, ability: ArenaAbility, target: Readonly<Fighter>):
    boolean {
    return (!!foe.windup && HeavyBlow.braced(target as Fighter))
      || !!AbilityUse.guard(ability, foe as Fighter, target.id, battle.view.combatants as Fighter[]);
  }
  // Whether the chance is one to say: at least one in ten.
  static material(battle: Battle, target: Readonly<Fighter>, foes: readonly Readonly<Fighter>[]): boolean {
    return Peril.chance(battle, target, foes) >= Peril.worth;
  }
  // Those of the other side whose declared blow reaches the target: aimed at it, or falling on every one of the
  // company.
  static aimed(battle: Battle, target: Readonly<Fighter>): Readonly<Fighter>[] {
    return battle.view.combatants.filter(f => f.team !== target.team && f.hp > 0).filter(foe => {
      const meant = Peril.meant(battle, foe), ability = meant && battle.repertoire.find(a => a.id === meant.ability);
      return !!ability && (meant.target === target.id || ability.effects.some(e => ['enemies', 'all', 'random enemies',
        'random enemy'].includes(e.target)));
    });
  }
  // Of those, the one whose own blow is likeliest to bring it down, whom a warning names: none where none of them could
  // alone.
  static likeliest(battle: Battle, target: Readonly<Fighter>): Readonly<Fighter> | undefined {
    return Peril.aimed(battle, target).map(foe => ({ foe, chance: Peril.chance(battle, target, [foe]) }))
      .filter(x => x.chance > 0).sort((a, b) => b.chance - a.chance)[0]?.foe;
  }
  // What a foe means to do before the company's turn comes round: a blow wound up, or one declared and still to come.
  private static meant(battle: Battle, foe: Readonly<Fighter>) {
    const state = battle.view;
    return foe.windup ?? (new Set(state.order ?? []).has(foe.id) ? state.intents?.[foe.id] : undefined);
  }
  // Each blow of an ability on the target: its weapon's, for each strike and each action, at their chances; and the
  // harm of its other effects (a spell's), at their worst, as sure (no roll is reckoned for them).
  private static blows(foe: Readonly<Fighter>, ability: ArenaAbility, target: Readonly<Fighter>): Spread[] {
    const f = foe as Fighter, strikes = ability.effects.filter(e => e.kind === 'attack').length;
    const actions = Battle.actionsOf(f);
    const sure = Tactics.worst(ability, f), out: Spread[] = sure ? [Spreads.at(sure)] : [];
    const routine = f.equipment?.routine?.length ? f.equipment.routine : [undefined];
    for (let n = 0; n < strikes * actions; n++) {
      for (const weapon of routine) {
        const armed = weapon ? { ...f, equipment: { ...f.equipment, weapon } } : f;
        out.push(Peril.blow(armed, target as Fighter));
      }
    }
    return out;
  }
  // One weapon's blow: a miss, or its dice's harm, each as likely, or a critical's.
  private static blow(armed: Fighter, target: Fighter): Spread {
    const dice = Effects.combatant(armed).weapon.damage, hits = AbilityUse.odds(armed, target, 0).lands;
    const least = Peril.roll(armed, dice, n => n), most = Peril.roll(armed, dice, (n, d) => n * d);
    const crits = Math.min(hits, (1 + (Effects.combatant(armed).modifiers.criticalRangeIncrease ?? 0)) / 20);
    const spread: Spread = [1 - hits], plain = (hits - crits) / Math.max(1, most - least + 1);
    for (let r = least; r <= most; r++) { Spreads.put(spread, AbilityUse.odds(armed, target, r).harm, plain); }
    Spreads.put(spread, AbilityUse.heaviest(armed, most), crits);
    return spread;
  }
  // A weapon's dice, each die at what each says (its least, its most), at the striker's values.
  private static roll(armed: Fighter, dice: string, each: (n: number, d: number) => number): number {
    return Peril.reckoner.harm({ kind: 'deem', expression: dice.replace(/(\d*)d(\d+)/g,
      (_, n: string, d: string) => `(${each(Number(n || 1), Number(d))})`) }, Effects.context(armed));
  }
}
