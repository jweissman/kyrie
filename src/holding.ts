import { AbilityUse } from './ability-use';
import type { Attribute } from './creature';
import { Effects } from './effects';
import type { Fighter } from './model';
import { RuleConstants } from './ports/rule-constants';
import type { Reckoned } from './reckoned';
import { ModifierSet } from './rules/modifiers';
import { StrikeMagic } from './rules/strike-magic';
import { SavingThrows } from './rules/saving-throws';
import { Fighting } from './rules/fighting';
import { HitDicePool } from './rules/hit-dice-pool';
import type { ArenaAbility, Effect } from 'kyr-lang';

type Laid = Extract<Effect, { kind: 'apply' }>;
type Saved = Pick<NonNullable<Effect['save']>, 'stat' | 'kind' | 'difficulty'>;
// What a hold (whatever costs its bearer their turns: a daze, a stun, a fall) is worth to the tactics: the turns it
// would take from the one it is aimed at, by the chance that it takes. It had been worth eighteen, more than any plain
// harm, whatever the save against it and however short: a mage cast Daze four times a fight where Spark would have
// ended it in half the acts (OR-10500). Three turns certainly lost are worth what every hold was; one is worth no more
// than any hindrance, being bought with a turn. Turns already lost to another hold are not taken twice, and one's own
// are a loss (a monk had sat down to meditate unhurt, in the middle of a fight).
export class Holding {
  static readonly turn = 6;
  // Longer than this the fight is over, or the hold is broken.
  static readonly most = 3;
  // of: the one it is aimed at, or each foe it falls on: as many turns are taken as there are held.
  static worth(ability: ArenaAbility, effect: Laid, known: Reckoned, of: readonly Fighter[]): number {
    const lasts = Math.min(this.most, known.mean(typeof effect.duration === 'number'
      ? { kind: 'literal', value: effect.duration } : effect.duration));
    if (effect.target === 'self') { return -this.turn * lasts; }
    return HitDicePool.held(effect, [...of]).reduce((n, target) => {
      const held = target.statuses.reduce((most, s) => (Effects.skips(s.id) ? Math.max(most, s.remaining) : most), 0);
      return lasts <= held ? n : n + this.turn * (lasts - held) * this.takes(ability, effect, known, target);
    }, 0);
  }
  // The chance that it takes: the blow or the touch that carries it lands, and no save turns it.
  static takes(ability: ArenaAbility, effect: Laid, known: Reckoned, target: Fighter): number {
    const lands = ability.effects.some(e => e.kind === 'attack') ? known.lands(target)
      : AbilityUse.touchChance(effect, known.actor, target);
    const ward = StrikeMagic.saveBonus(target, { spell: !!ability.spell });
    const resisted = ability.resist && (effect.save || effect.onResist)
      ? this.fails(ability.resist, known, target, ward) : 1;
    return lands * resisted * (effect.save ? this.fails(effect.save, known, target, ward) : 1);
  }
  // The chance of failing a save, before the die (AbilityUse.save, Effects.save).
  private static fails(save: Saved, known: Reckoned, target: Fighter, ward: number): number {
    const { kind } = save;
    if (kind && Effects.immune(target, kind)) { return 0; }
    if (kind && SavingThrows.limited(target, kind)) { return 1; }
    const stat = (kind ? RuleConstants.saveKinds[kind] : save.stat) as Attribute;
    const adds = Fighting.statMod(Effects.scores(target)[stat]) + (kind ? target.level : 0)
      + Effects.saveModifier(target, kind) + ward;
    const need = known.mean(save.difficulty) - adds, modifiers = Effects.modifiers(target);
    if (kind && ModifierSet.broadSaves.includes(kind)) { return Fighting.saveFailure(need, modifiers); }
    return Math.min(1, Math.max(0, (need - (modifiers.allRolls ?? 0) - 1) / 20));
  }
}
