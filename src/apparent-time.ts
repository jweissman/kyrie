import type { ArenaAbility } from 'kyr-lang';
import { Conditions } from './ports/conditions';
import { Effects, type EffectContext } from './effects';
import type { Fighter } from './model';
import { SpellModes } from './rules/spell-modes';
import { Positions } from './rules/positions';

// Apparent time grants personal actions. The rest of the initiative order and its clocks stand still.
export class ApparentTime {
  static held(actor: Fighter) {
    return actor.statuses.find(s => Conditions.of(s.id)?.privateTime);
  }
  static gives(a: ArenaAbility): boolean {
    return a.effects.some(e => e.kind === 'apply' && Conditions.of(e.status)?.privateTime);
  }
  static allows(a: ArenaAbility, actor: Fighter, target: Fighter): boolean {
    return actor === target && !a.windup && !Positions.area(a) && !this.gives(a)
      && (a.id === 'wait' || (a.effects.length > 0 && a.effects.every(e =>
        !e.group && (e.target === 'self' || e.target === 'ally' || e.target === 'creature' && a.spell?.willingAllies)
        && ['apply', 'heal', 'remove', 'defend', 'flee'].includes(e.kind))));
  }
  static continues(a: ArenaAbility, actor: Fighter, context: EffectContext): boolean {
    if (SpellModes.change(a.id)) { return true; }
    const held = this.held(actor);
    if (!held || actor.hp <= 0) { return false; }
    if (!this.gives(a) && --held.remaining <= 0) {
      Effects.expire(actor, s => s === held, context);
      return false;
    }
    return true;
  }
}
