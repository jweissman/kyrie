import type { Effect } from 'kyr-lang';
import { Lasting } from './lasting';

// What a success at a save does to what an effect would do: negates it (the default); halves it, for harm only; or,
// marked `lesser`, leaves what it lays for so many rounds, fewer than its own (the SRD's partial: Cause Fear's round
// shaken for whoever saves). The lesser hold is laid by AbilityUse.effectOn, never on whoever is proof against it.
export class SaveOutcome {
  static validate(effect: Effect) {
    for (const amount of [...('amount' in effect ? [effect.amount] : []),
      ...('survive' in effect ? [effect.survive] : []), ...(effect.save ? [effect.save.difficulty] : [])]) {
      if (!amount || (amount.kind !== 'literal' && amount.kind !== 'deem')
        || (amount.kind === 'literal' && (!Number.isSafeInteger(amount.value) || amount.value < 0))
        || (amount.kind === 'deem' && (typeof amount.expression !== 'string' || !amount.expression.trim()))) {
        throw new Error('Invalid typed effect amount');
      }
    }
    const harms = effect.kind === 'damage' || effect.kind === 'drain';
    if (effect.onResist && !harms
      && !((effect.kind === 'apply' || effect.kind === 'remove' || effect.kind === 'kill') && effect.onResist === 'negate')) {
      throw new Error('Only damage halves on a resisted spell');
    }
    const save = effect.save;
    if (save?.success && (!['negate', 'half'].includes(save.success)
      || (save.success === 'half' && !harms))) {
      throw new Error('Half saves require a damage effect');
    }
    if (save?.lesser !== undefined && (effect.kind !== 'apply' || !Number.isSafeInteger(save.lesser)
      || save.lesser < 1 || save.lesser >= Lasting.at(effect.duration, 1))) {
      throw new Error('A lesser save shortens an applied status');
    }
  }
}
