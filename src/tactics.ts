import { SpellTargets } from './rules/spell-targets';
import { ReadyClock } from './ready-clock';
import { CompanyOrders } from './company-orders';
import { RuleConstants } from './ports/rule-constants';
import { AbilityUse } from './ability-use';
import { Bodies } from './ports/bodies';
import { Effects } from './effects';
import { ItemCatalog } from './item-catalog';
import { KindDefenses } from './kind-defenses';
import type { BattleState, CombatEvent, Command, Fighter } from './model';
import { FightTurn } from './fight-turn';
import { HeavyBlow } from './heavy-blow';
import { Holding } from './holding';
import { Leanings } from './leanings';
import { Quarry } from './quarry';
import { Reckoned } from './reckoned';
import { Summoning } from './summoning';
import type { ArenaAbility } from 'kyr-lang';
import { Positions } from './rules/positions';
import { Targeting } from './rules/targeting';
import { FightOptions } from './fight-options';

// The automatic controller's choice: score each legal command, take the best. Ties are broken explicitly, never by
// catalog order: first by the position of the ability in the actor's own ability list (its weapon attack last), then by
// the target's identifier.
export class Tactics {
  // A kind of harm is weighed as the defense meets it (KindDefenses.met: electric is lightning, OR-11410).
  private static resistance(target: Fighter, harm: string): number {
    const r = Effects.modifiers(target).resistances ?? {}, type = KindDefenses.met(harm);
    return (r.all ?? 0) + (r[type] ?? (RuleConstants.physicalDamage.includes(type) ? r.physical ?? 0 : 0));
  }
  // A foe that turns all of a kind of harm is not worth striking with it; one that turns some of it still falls to it,
  // only more slowly, and a blow at it weighs more than a stance, a boast or a guard not needed (two warriors had dug
  // in, taunted and steeled themselves at three glass men half proof against their axes, and never swung at them).
  private static blunted(resistance: number): number { return resistance >= 1 ? 10 * resistance : 5 * resistance; }
  // And a fight whose blows have stopped telling, by the third round, in words (see FightTurn): the company's own
  // reading of its blows, which the page's model reads here as pressing on does, through the runtime's door it already
  // has (the folders' cycles held: test/small/cycles).
  static turned(events: readonly CombatEvent[], fighters: readonly Fighter[], danger?: string): string | undefined {
    return FightTurn.grind(events, fighters, danger);
  }
  // An area catches whoever stands where it is aimed (see Positions). Each friend it catches weighs against it more
  // than a foe for it; one it could fell, at the worst its dice can do, rules it out: a cleric had let a burst of
  // radiance loose in the press at three glass men and burned the warrior beside them to death. But a burst that
  // holds three glass men still while it scorches two hale warriors is a trade a company makes.
  private static friendly(ability: ArenaAbility, known: Reckoned, ours: Fighter[]): number {
    if (!ours.length || ability.spell?.willingAllies || ability.effects.every(e => e.target === 'ally')) { return 0; }
    const worst = Tactics.worst(ability, known.actor, known);
    return ours.reduce((n, f) => n - (f.hp <= worst ? 100 : 15), 0);
  }
  // The most an ability's harm comes to on one it falls on: its dice at their highest (3d6 is eighteen).
  static worst(ability: ArenaAbility, actor: Fighter, known = new Reckoned(actor)): number {
    return ability.effects.reduce((n, e) => n + (e.kind !== 'damage' && e.kind !== 'drain' || !e.amount ? 0
      : e.kind === 'damage' && e.against ? Math.max(known.highest(e.amount), known.highest(e.against.amount))
        : known.highest(e.amount)), 0);
  }
  // The most one blow of the actor's weapon comes to (a kind's routine, each of its weapons in turn): its dice at
  // their highest, a critical's addition and the strength or dexterity behind it (Fighting.weaponDamage), before the
  // defences of whoever it falls on.
  static heaviest(actor: Fighter): number {
    const routine = actor.equipment?.routine?.length ? actor.equipment.routine : [undefined];
    const known = new Reckoned(actor);
    return routine.reduce((n, weapon) => {
      const armed = weapon ? { ...actor, equipment: { ...actor.equipment, weapon } } : actor;
      const rolled = known.highest({ kind: 'deem', expression: Effects.combatant(armed).weapon.damage });
      return n + AbilityUse.heaviest(armed, rolled);
    }, 0);
  }
  // known: what the actor's amounts come to, for one who weighs many of its commands together (choose).
  static score(state: BattleState, command: Command, known?: Reckoned): number {
    const actor = known?.actor ?? state.combatants.find(f => f.id === command.actor)!;
    known ??= new Reckoned(actor);
    const aimed = state.combatants.find(f => f.id === command.target)!;
    // A thing carried to use up is scored as what using it does, as it was carried in (see ItemCatalog.fought).
    // Words (Parley) are no blow, and score nothing.
    const ability = known.ability(command.ability) ?? ItemCatalog.fought(actor, command.ability);
    if (!ability) { return 0; }
    if (ability.spell?.willingAllies && aimed.team !== actor.team) { return -1000; }
    const { group, caught } = Tactics.caught(ability, actor, command.target, state.combatants);
    const target = group ? caught?.find(f => f.team !== actor.team) ?? aimed : aimed;
    const ours = caught?.filter(f => f.team === actor.team) ?? [], friends = ours.length;
    let score = Tactics.friendly(ability, known, ours), kept = false;
    for (const effect of ability.effects) {
      // What could not touch them counts for nothing (Color Spray's three effects, one for each band of Hit Dice, had
      // been counted all three at a rat).
      if (effect.target !== 'self' && !Targeting.eligible(effect, target, actor)) { continue; }
      switch (effect.kind) {
        case 'attack': case 'damage': case 'drain': {
          const all = effect.target === 'enemies' || effect.target === 'random enemies';
          const foes = caught && Positions.spread(effect) ? caught.length - friends
            : all ? state.combatants.filter(f => f.team !== actor.team && f.hp > 0).length : 0;
          score += 10 + foes * 5;
          // The company finishes whoever is nearest falling; a foe goes for whom its kind would (see Quarry), and a
          // blow at all of them (a turret's volley) falls on that one too.
          score += actor.team === 'fighters' ? Math.max(0, 8 - target.hp)
            : all || known.quarry(state) === target.id ? 8 : 0;
          const type = effect.kind === 'attack' ? actor.equipment?.weapon?.type ?? 'bludgeoning'
            : effect.kind === 'damage' ? effect.damageType : effect.damageType ?? 'necrotic';
          score -= Tactics.blunted(Tactics.resistance(target, type));
          break;
        }
        // A call for one more (Summoning.calls), before any blow where its side is the fewer.
        case 'summon': score += Summoning.calls(ability) && Summoning.wouldCall(actor, state.combatants) ? 60 : 0; break;
        case 'kill':
          if (effect.group && caught) { score += 15 * (caught.length - friends) - 85 * friends; }
          break;
        case 'enervate': score += target.team !== actor.team ? 15 : 0; break;
        case 'heal': score += Tactics.healing(target, known.mean(effect.amount)); break;
        case 'dismiss': score += 30 * (caught?.length ?? 1); break;
        case 'revive': score += 40; break;
        case 'remove': score += target.statuses.some(s => s.id === effect.status) ? 20 : 0; break;
        case 'apply':
          // Standing in front of a frail companion something means to strike comes before a blow of one's own.
          if (Effects.status(effect.status).guard) { score += Quarry.cover(state, actor, target); break; }
          // What one lays on oneself is one turn's readiness, worth the same however many conditions it names (a
          // cleric had blessed and cloaked herself, two apiece, rather than smite the glass men).
          if (Effects.skips(effect.status)) {
            score += Holding.worth(ability, effect, known, Targeting.selected(effect.target) && !caught ? [target]
              : (caught ?? state.combatants).filter(f => f.team !== actor.team && f.hp > 0));
          }
          else if (!target.statuses.some(s => s.id === effect.status) && !(effect.target === 'self' && kept)) {
            score += 6 + Tactics.opens(known, effect.status, target);
            kept ||= effect.target === 'self' || effect.target === 'party';
          }
          // A foe's own power (a ghoul's touch) falls on whom its kind goes for, as its blows do.
          if (actor.team !== 'fighters' && target.team !== actor.team && known.quarry(state) === target.id) { score += 8; }
          break;
        default: break;
      }
    }
    return score + Tactics.surer(ability, known, target) + HeavyBlow.answers(state, command, ability, known)
      - (ability.cost ?? 0);
  }
  // Keep the urgency of the first ten points. Break ties by the actual wound the spell can close.
  private static healing(target: Fighter, amount: number) {
    const healed = Math.min(target.maxHp - target.hp, amount);
    return Math.min(healed, 10) * 3 + healed / target.maxHp;
  }
  private static caught(ability: ArenaAbility, actor: Fighter, target: string, fighters: Fighter[]) {
    const area = Positions.area(ability), group = ability.effects.find(e => e.group);
    const caught = group ? SpellTargets.pick(group, actor, target, { fighters, area,
      level: actor.innateSpells?.[ability.id]?.castingLevel })
      : area ? Positions.caught(actor, target, area, fighters) : undefined;
    return { group, caught };
  }
  // A condition that one of the actor's own techniques waits for is taken before a blow: a thief had hidden and struck
  // from hiding in none of its fights, since hiding alone does no harm (OR-10499). So is one laid on the enemy that
  // serves instead (the thief's Dirty Trick, which blinds: OR-10606), where the technique cannot be used already.
  private static opens({ actor, techniques }: Reckoned, status: string, target: Fighter): number {
    return techniques.some(a => target === actor ? a.requires!.status === status
      : !!a.requires!.orEnemy?.includes(status) && !FightOptions.placed(actor, a)) ? 14 : 0;
  }
  // How much surer a power's harm is to fell the one it is aimed at than the actor's own blow would be, in the
  // score's tens: the chance that it lands (a blow's d20 against what the SRD's to-hit needs; a touch's own odds; a
  // power with no attack roll lands, its save for half halving its harm half the time) by how much of what they have
  // left its mean harm takes. A blow is the measure, so it scores nothing over itself and nothing changes for one who
  // only strikes; a power that kills where a blow might miss outscores it by more than its slot (the World agent's
  // ladder under Porthalen: a mage of four hit points, given Siphon Life, swung her staff at two rats of one and died
  // to them, the blow and the spell scoring alike before the slot's cost, so that the spell lost by one). Only whole
  // tenths surer count, and never less than nothing: a raiser's 1d4 cantrip at a warrior of 33 had come out a tenth
  // surer than its knife by rounding, tied its slot, and was cast every turn its scald was not (test/interior-walk).
  private static surer(ability: ArenaAbility, known: Reckoned, target: Fighter): number {
    const actor = known.actor;
    if (actor.team === target.team || target.hp <= 0) { return 0; }
    const harm = ability.effects.filter(e => e.kind === 'damage' || e.kind === 'drain');
    if (!harm.length || ability.effects.some(e => e.kind === 'attack')) { return 0; }
    const power = Math.min(1, harm.reduce((n, e) => n + Tactics.fells(ability, e, known, target.hp)
      * AbilityUse.touchChance(e, actor, target), 0));
    // A cure burns the undead at a touch (the SRD's), and is laid on them only where it does more than the blow: a cleric
    // under the first town had touched two ghouls for one point apiece, turn after turn, with her mace in her hand.
    if (power <= known.blow(target) && harm.every(e => e.targetTrait === 'undead')
      && ability.effects.some(e => e.kind === 'heal')) { return -20; }
    return Math.max(0, Math.floor(10 * (power - known.blow(target))));
  }
  // How much of what one has left a power's harm takes on the average, its save weighed in.
  private static fells(ability: ArenaAbility, e: ArenaAbility['effects'][number], known: Reckoned, hp: number): number {
    const mean = 'amount' in e && e.amount ? known.mean(e.amount) : 0;
    const of = Math.min(1, mean / hp), half = Math.min(1, mean / 2 / hp), saved = !!ability.resist;
    if (e.save) { return e.save.success === 'half' ? (of + half) / 2 : of / 2; }
    return e.onResist === 'half' && saved ? (of + half) / 2 : e.onResist === 'negate' && saved ? of / 2 : of;
  }
  // An act's place among the actor's own, as it holds them; then its weapon. Running is the last of what it might do,
  // never a blow's equal (a pike with no bite of its own beside its jaws had fled the company it was holding level
  // with, its flee written before them).
  private static rank({ abilities }: Fighter, { ability }: Command): number {
    const i = ability === 'flee' ? -1 : abilities.indexOf(ability), last = ['melee', 'ranged', 'flee'].indexOf(ability);
    return i >= 0 ? i : abilities.length + (last < 0 ? 3 : last);
  }
  // Which of two that score alike comes first: below nothing, the first given.
  private static first(actor: Fighter, a: Command, b: Command): number {
    return Tactics.rank(actor, a) - Tactics.rank(actor, b) || Tactics.order(a.target, b.target);
  }
  // Ties broken by the targets' ids as written, not as the host's language sorts them (a reader in Tallinn saw another
  // enemy struck: the architecture review's H6).
  static order(a: string, b: string): number { return a < b ? -1 : a > b ? 1 : 0; }
  // A creature's own power is used before a plain blow when it hurts or holds (a drain, a paralysing touch), not one
  // that only hinders (a curse, a fear), which would have the barrow-dead cursing instead of striking.
  private static own(known: Reckoned, c: Command): number {
    const power = known.actor.innate?.includes(c.ability) ? known.ability(c.ability) : undefined;
    // A hold of its nature, no spell, is its own as well (the mummy's despair, once a day).
    return power?.effects.some(e => (power.spell && ['damage', 'drain'].includes(e.kind))
      || (e.kind === 'apply' && e.target !== 'self' && Effects.skips(e.status))) ? 12 : 0;
  }
  static choose(state: BattleState, all: readonly Command[]): Command {
    if (all.at(-1)?.ability === ReadyClock.engage.id) { all = all.slice(0, -1); }
    if (CompanyOrders.read(all[0])) { return all[0]!; }
    const actor = state.combatants.find(f => f.id === state.actor)!;
    // A device does what it was made to do whenever it can (a bomb's fuse, a ward's silence), as Orsino's do; it has
    // no judgement to weigh a blow against it.
    const powers = Bodies.isDevice(actor.raceId) ? all.filter(c => !['melee', 'ranged', 'wait'].includes(c.ability)) : [];
    // Words are the player's to try, never the tactics' (see Parley): a turn left to them is fought. And the high
    // ground is the player's to take (OR-2630): a fight the tactics fight is fought as it was.
    const fought = all.filter(c => c.ability !== 'demand' && c.ability !== 'take_high_ground');
    const legal = powers.length ? powers : fought.length ? fought : all;
    // A creature's own powers (a ghoul's paralysing touch, a vampire's charm) are what makes it what it is: used when
    // they are ready, before a plain blow; their rest keeps them from every turn (see AbilityUse).
    const known = new Reckoned(actor), leans = Leanings.of(actor);
    let best: Command | undefined, most = 0;
    for (const command of legal) {
      const score = Tactics.score(state, command, known) + Tactics.own(known, command)
        + (leans.length ? Leanings.weigh(leans, state, command, known) : 0);
      if (!best || (score - most || Tactics.first(actor, best, command)) > 0) { best = command; most = score; }
    }
    if (!best) { throw new Error('No legal tactical command'); }
    return best;
  }
}
