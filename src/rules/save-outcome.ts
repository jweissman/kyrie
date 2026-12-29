import { RuleConstants } from '../ports/rule-constants';
import { Conditions } from '../ports/conditions';
import type { Fighter } from '../model';
import type { Effect } from 'kyr-lang';
import { Lasting } from './lasting';

// A save can negate an effect, halve damage or leave a shorter hold (Cause Fear).
// A shared save can also halve a rolled duration, as for Greater Shout's deafness.
export class SaveOutcome {
  static independent(effect: Effect, next?: Effect): boolean {
    return !!(effect.targetHitDice || effect.targetHp || effect.targetWithoutStatus
      || (next?.kind === 'attack' && next.with));
  }
  static reduced(effect: Extract<Effect, { kind: 'apply' }>, target: Fighter): Effect {
    const lesser = effect.save?.lesserStatus;
    if (lesser && Conditions.of(effect.status)?.supersedes === lesser
      && target.statuses.some(s => s.id === lesser)) { return effect; }
    return { ...effect, duration: effect.save?.lesser ?? effect.duration, status: lesser ?? effect.status };
  }
  static validate(effect: Effect) {
    const harm = effect.save?.harm;
    if (harm && (effect.kind !== 'apply' || effect.save?.success || effect.save?.lesser || effect.save?.lesserStatus
      || !RuleConstants.damageTypes.includes(harm.damageType))) {
      throw new Error('Invalid damage on a successful save');
    }
    for (const amount of [...harm ? [harm.amount] : [], ...('amount' in effect ? [effect.amount] : []),
      ...(effect.kind === 'damage' && effect.against ? [effect.against.amount] : []),
      ...('survive' in effect ? [effect.survive] : []), ...(effect.save ? [effect.save.difficulty] : [])]) {
      if (!amount || (amount.kind !== 'literal' && amount.kind !== 'deem')
        || (amount.kind === 'literal' && (!Number.isSafeInteger(amount.value) || amount.value < 0))
        || (amount.kind === 'deem' && (typeof amount.expression !== 'string' || !amount.expression.trim()))) {
        throw new Error('Invalid typed effect amount');
      }
    }
    if (effect.kind === 'damage' && effect.against && (!effect.against.kinds?.length
      || effect.against.kinds.some(k => typeof k !== 'string' || !k.trim()))) {
      throw new Error('Alternate damage needs a target kind');
    }
    if (effect.kind === 'remove' && effect.dispel !== undefined && effect.dispel !== true
      && !['greater', 'all'].includes(effect.dispel)) { throw new Error('Invalid dispel check'); }
    const harms = effect.kind === 'damage' || effect.kind === 'drain';
    if (effect.save?.lesserStatus !== undefined && (effect.kind !== 'apply'
      || effect.save.success || !Conditions.of(effect.save.lesserStatus))) {
      throw new Error('Invalid lesser condition');
    }
    if (effect.onResist && !harms
      && effect.kind !== 'apply' && !(['remove', 'heal', 'kill', 'shift'].includes(effect.kind) && effect.onResist === 'negate')) {
      throw new Error('Only damage or duration halves on a resisted spell');
    }
    const save = effect.save;
    if (save?.leaveOne !== undefined && (save.leaveOne !== true || effect.kind !== 'damage'
      || save.success !== 'half' || effect.onResist)) {
      throw new Error('Protecting the last hit point requires a dedicated half damage save');
    }
    if (effect.kind === 'damage' && effect.survive && (!save || save.success || effect.onResist)) {
      throw new Error('Alternate damage needs one dedicated save');
    }
    if (save?.success && (!['negate', 'half'].includes(save.success)
      || (save.success === 'half' && !harms))) {
      throw new Error('Half saves require a damage effect');
    }
    if (save?.lesser !== undefined && (effect.kind !== 'apply' || !Number.isSafeInteger(save.lesser)
      || save.lesser < 1 || save.lesser > Lasting.at(effect.duration, 1)
      || save.lesser >= Lasting.at(effect.duration, 20))) {
      throw new Error('A lesser save shortens an applied status');
    }
  }
}
