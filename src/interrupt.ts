import { AbilityUse } from './ability-use';
import { ApparentTime } from './apparent-time';
import type { BattleAbilities } from './battle-abilities';
import { CombatProjection } from './combat-projection';
import { Effects, type EffectContext } from './effects';
import { FightOptions, type Standing } from './fight-options';
import { HeavyBlow } from './heavy-blow';
import type { Command, Fighter } from './model';
import { Parley } from './parley';
import { Quarry } from './quarry';
import { SpellModes } from './rules/spell-modes';
import { Targeting } from './rules/targeting';

// The initiative cursor stays on the striker. Only the next choice belongs to the defender.
export class Interrupt {
  private paid = false;
  passes(c: Command) { return !this.paid && c.ability === 'wait'; }
  private constructor(readonly blow: Command, readonly caster: Fighter, readonly kit: BattleAbilities,
    readonly options: FightOptions) {}
  static open(blow: Command | undefined, at: Standing, options: FightOptions, kit: BattleAbilities) {
    if (!blow) { return; }
    const f = at.fighters.find(x => x.id === blow.target);
    if (!f || f.team !== 'fighters' || !FightOptions.control(f) || !Targeting.standing(f)
      || !options.immediate(f, at.fighters) || Effects.modifiers(f).randomActions
      || f.statuses.some(s => Effects.skips(s.id) || Effects.status(s.id).compel)) { return; }
    return new Interrupt(blow, f, kit, options);
  }
  offered(at: Standing): Command[] {
    const actor = this.caster.id, wait = { actor, target: actor, ability: 'wait' };
    if (!this.paid) { return [wait, { ...wait, ability: 'celerity' }]; }
    const acts = this.options.commands(this.caster, at).filter(c => {
      const a = this.kit.get(c.ability)!;
      return !a.windup && !SpellModes.change(a.id) && !ApparentTime.gives(a) && a.id !== Parley.id && a.id !== 'wait'
        && !a.effects.some(e => e.kind === 'travel' || e.kind === 'flee' || e.during);
    });
    return [wait, ...acts];
  }
  // A standard attack takes one swing, even with a natural routine.
  answer(command: Command, context: EffectContext): 'more' | 'resume' | 'lost' {
    const actor = this.caster, start = context.events.length, { fighters } = context;
    const ability = this.kit.take(command.ability)!;
    context.source = actor.abilitySources?.[ability.id];
    // The spell pays now. Its daze follows the borrowed action, even on a miss.
    const cast = this.paid ? ability : { ...ability, effects: [] };
    const result = AbilityUse.perform(cast, command.target, context.expressions!, context);
    CombatProjection.spend(actor, ability.id);
    if (this.paid) {
      const spell = this.kit.get('celerity')!, debt = spell.effects[0]!;
      if (debt.kind === 'apply') {
        Effects.condition(debt, actor, { ...context, source: undefined, spellProfile: spell.spell });
      }
    }
    const events = context.events.slice(start);
    Quarry.record(fighters, events);
    for (const f of HeavyBlow.broken(fighters, events)) { HeavyBlow.lose(f, this.kit, context); }
    for (const { foe, by } of HeavyBlow.goaded(fighters)) { HeavyBlow.lose(foe, this.kit, context, by); }
    if (!this.paid && result.outcome === 'success' && Targeting.standing(actor)
      && !actor.statuses.some(s => Effects.skips(s.id))) { this.paid = true; return 'more'; }
    const striker = fighters.find(f => f.id === this.blow.actor);
    return striker && HeavyBlow.lands(striker, this.blow) && Targeting.standing(striker)
      && !FightOptions.control(striker) && !striker.statuses.some(s => Effects.skips(s.id)) ? 'resume' : 'lost';
  }
}
